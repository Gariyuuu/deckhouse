/**
 * Shared matrix for the two imperative-spring suites.
 *
 * The OS half of the matrix is fixed per FILE, not per test: motion-dom latches
 * `prefers-reduced-motion` into a module-level singleton the first time it is
 * read, and node_modules are externalised so vi.resetModules() cannot clear it.
 * Vitest isolates modules per test file, so one file per OS preference gives
 * each its own fresh singleton.
 */
import { describe, it, expect, afterEach } from "vitest";
import { render, act, cleanup, screen } from "@testing-library/react";
import { MotionSettingsProvider } from "@/components/providers/motion-settings-provider";
import { CoinBadge } from "@/components/layout/coin-badge";
import { ThemeWheel } from "@/app/themes/theme-wheel";
import { TABLE_THEMES } from "@/lib/themes/table-themes";

const SEGMENT_ANGLE = 360 / TABLE_THEMES.length;

/** Answer `prefers-reduced-motion` a given way. Must run before the first render. */
export function stubMatchMedia(osReduce: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: /prefers-reduced-motion/.test(query) ? osReduce : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

/** Advance real rAF time, so framer-motion's frameloop actually runs. */
async function frames(ms: number) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

/** Poll until `read` stops changing, so a resting spring costs only what it needs. */
async function settle(read: () => number, timeoutMs = 8000): Promise<number> {
  let previous = read();
  let stableFor = 0;
  for (let waited = 0; waited < timeoutMs; waited += 50) {
    await frames(50);
    const current = read();
    stableFor = current === previous ? stableFor + 50 : 0;
    previous = current;
    if (stableFor >= 150) return current;
  }
  throw new Error(`value never came to rest within ${timeoutMs}ms (last: ${previous})`);
}

export function springMatrix(osReduce: boolean) {
  const label = (setting: boolean) =>
    `OS ${osReduce ? "ON " : "off"} + setting ${setting ? "ON " : "off"} -> ${
      osReduce || setting ? "REDUCED" : "animates"
    }`;

  afterEach(cleanup);

  describe("CoinBadge count-up (imperative animate())", () => {
    for (const setting of [false, true]) {
      const reduced = osReduce || setting;

      it(label(setting), async () => {
        const ui = (tokens: number) => (
          <MotionSettingsProvider reducedMotionSetting={setting}>
            <CoinBadge tokens={tokens} />
          </MotionSettingsProvider>
        );
        const value = () =>
          Number((screen.getByTitle(/Tokens/).textContent ?? "").replace(/[^0-9]/g, ""));

        const { rerender } = render(ui(0));
        expect(value()).toBe(0);

        await act(async () => {
          rerender(ui(5000));
        });
        await frames(40); // ~2 frames

        if (reduced) {
          expect(value(), "reduced motion must snap straight to the final value").toBe(5000);
        } else {
          expect(value(), "full motion must still be mid count-up").toBeLessThan(5000);
          expect(value(), "full motion must have started counting").toBeGreaterThan(0);
        }

        expect(await settle(value), "both paths must end at the true value").toBe(5000);
      });
    }
  });

  describe("ThemeWheel random spin (imperative animate() on a motion value)", () => {
    for (const setting of [false, true]) {
      const reduced = osReduce || setting;

      it(label(setting), async () => {
        const { container } = render(
          <MotionSettingsProvider reducedMotionSetting={setting}>
            <ThemeWheel
              equippedThemeId={TABLE_THEMES[0].id}
              favoriteThemeIds={new Set<string>()}
              onApply={() => {}}
              onToggleFavorite={() => {}}
            />
          </MotionSettingsProvider>
        );

        const layer = [...container.querySelectorAll<HTMLElement>("div")].find(
          (d) => d.className === "absolute inset-0"
        );
        if (!layer) throw new Error("wheel motion layer not found in rendered DOM");

        const rotation = () => {
          const m = /rotate\((-?[\d.]+)deg\)/.exec(layer.style.transform ?? "");
          return m ? Number(m[1]) : 0;
        };
        /** Degrees away from the nearest segment centre. */
        const offSegment = (deg: number) => {
          const r = Math.abs(deg % SEGMENT_ANGLE);
          return Math.min(r, Math.abs(r - SEGMENT_ANGLE));
        };

        const before = rotation();
        await act(async () => {
          screen.getByRole("button", { name: /Random/i }).click();
        });
        await frames(40); // ~2 frames

        if (reduced) {
          const immediate = rotation();
          expect(
            Math.abs(immediate - before),
            "reduced motion must not travel through the flourish turns"
          ).toBeLessThan(360);
          expect(
            offSegment(immediate),
            `reduced motion must settle on a segment immediately; got ${immediate}deg`
          ).toBeLessThan(0.01);
        } else {
          await frames(400);
          expect(
            Math.abs(rotation() - before),
            "full motion must actually spin through multiple segments"
          ).toBeGreaterThan(SEGMENT_ANGLE);
        }

        const final = await settle(rotation);
        expect(
          offSegment(final),
          `both paths must come to rest on a segment; got ${final}deg`
        ).toBeLessThan(1);
      });
    }
  });
}
