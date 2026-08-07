// Generates the 12 built-in table-theme backdrop PNGs into public/backgrounds/.
// Pure-JS (pngjs) on purpose — no native canvas/cairo dependency, so this runs
// anywhere without a native build step. Re-run with `node scripts/generate-backgrounds.mjs`
// if a theme's palette or pattern changes.
import { PNG } from "pngjs";
import { createWriteStream, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "public", "backgrounds");
mkdirSync(OUT_DIR, { recursive: true });

// Kept modest on purpose: these render as a blurred/darkened CSS `cover`
// backdrop behind UI, not a hero image, so extra resolution is wasted bytes.
const WIDTH = 960;
const HEIGHT = 540;

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

// Simple deterministic PRNG so every run produces the same art (stable diffs).
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {object} opts
 * @param {string} opts.id
 * @param {[string,string,string]} opts.stops - hex colors, diagonal top-left -> bottom-right
 * @param {"plain"|"stars-sparse"|"stars-dense"|"waves"|"glow"} opts.pattern
 * @param {number} [opts.vignette] - 0..1 strength
 * @param {number} [opts.grain] - 0..1 strength
 */
function renderTheme({ id, stops, pattern, vignette = 0.55, grain = 0.005 }) {
  const [c1, c2, c3] = stops.map(hexToRgb);
  const png = new PNG({
    width: WIDTH,
    height: HEIGHT,
    deflateLevel: 9,
    filterType: 4, // Paeth — best general filter for smooth gradients
  });
  const rand = mulberry32(hashString(id));

  // Pre-place stars/glow-orb positions for patterns that need them.
  const stars =
    pattern === "stars-sparse" || pattern === "stars-dense"
      ? Array.from({ length: pattern === "stars-dense" ? 260 : 90 }, () => ({
          x: rand() * WIDTH,
          y: rand() * HEIGHT * 0.85,
          r: rand() * 1.6 + 0.4,
          b: rand() * 0.6 + 0.4,
        }))
      : [];

  const orbs =
    pattern === "glow"
      ? Array.from({ length: 4 }, () => ({
          x: rand() * WIDTH,
          y: rand() * HEIGHT,
          r: rand() * 260 + 180,
        }))
      : [];

  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const diag = (x / WIDTH + y / HEIGHT) / 2; // 0..1 diagonal position
      let [r, g, b] =
        diag < 0.5 ? lerpColor(c1, c2, diag * 2) : lerpColor(c2, c3, (diag - 0.5) * 2);

      if (pattern === "waves") {
        const wave = Math.sin((y / HEIGHT) * Math.PI * 6 + (x / WIDTH) * 2) * 0.06;
        r *= 1 + wave;
        g *= 1 + wave;
        b *= 1 + wave * 1.2;
      }

      if (pattern === "glow") {
        for (const orb of orbs) {
          const d = Math.hypot(x - orb.x, y - orb.y);
          const falloff = Math.max(0, 1 - d / orb.r);
          const glowAmt = falloff * falloff * 0.35;
          r += (c3[0] - r) * glowAmt;
          g += (c3[1] - g) * glowAmt;
          b += (c3[2] - b) * glowAmt;
        }
      }

      // Vignette: darken toward the edges (soft radial falloff from center).
      const nx = x / WIDTH - 0.5;
      const ny = y / HEIGHT - 0.5;
      const distFromCenter = Math.sqrt(nx * nx + ny * ny) / 0.7071;
      const vig = 1 - vignette * Math.min(1, distFromCenter * distFromCenter);
      r *= vig;
      g *= vig;
      b *= vig;

      // Fine grain to avoid banding on smooth gradients.
      const noise = (rand() - 0.5) * 255 * grain;
      r += noise;
      g += noise;
      b += noise;

      const idx = (WIDTH * y + x) << 2;
      png.data[idx] = clamp(r);
      png.data[idx + 1] = clamp(g);
      png.data[idx + 2] = clamp(b);
      png.data[idx + 3] = 255;
    }
  }

  for (const star of stars) {
    plotStar(png, star.x, star.y, star.r, star.b);
  }

  const outPath = path.join(OUT_DIR, `${id}.png`);
  png.pack().pipe(createWriteStream(outPath));
  console.log(`  ${id}.png`);
}

function plotStar(png, cx, cy, radius, brightness) {
  const r = Math.ceil(radius * 2);
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = Math.round(cx + dx);
      const y = Math.round(cy + dy);
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) continue;
      const d = Math.hypot(dx, dy);
      const falloff = Math.max(0, 1 - d / (radius * 2));
      if (falloff <= 0) continue;
      const idx = (WIDTH * y + x) << 2;
      const amt = falloff * falloff * brightness * 255;
      png.data[idx] = clamp(png.data[idx] + amt);
      png.data[idx + 1] = clamp(png.data[idx + 1] + amt);
      png.data[idx + 2] = clamp(png.data[idx + 2] + amt * 1.05);
    }
  }
}

function clamp(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function hashString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
}

const THEMES = [
  { id: "classic-green", stops: ["#065f46", "#022c22", "#0a0a0a"], pattern: "plain" },
  { id: "midnight", stops: ["#1e293b", "#0f172a", "#000000"], pattern: "stars-sparse" },
  { id: "neon-tokyo", stops: ["#a21caf", "#312e81", "#000000"], pattern: "stars-dense", vignette: 0.5 },
  { id: "sakura-night", stops: ["#be185d", "#4c0519", "#000000"], pattern: "glow" },
  { id: "cyber-blue", stops: ["#0e7490", "#172554", "#000000"], pattern: "waves" },
  { id: "royal-purple", stops: ["#6d28d9", "#3b0764", "#000000"], pattern: "glow" },
  { id: "cozy-cafe", stops: ["#92400e", "#422006", "#1c0a00"], pattern: "glow", vignette: 0.6 },
  { id: "ocean", stops: ["#0369a1", "#0f766e", "#042f2e"], pattern: "waves" },
  { id: "minimal-white", stops: ["#f5f5f5", "#e5e5e5", "#d4d4d4"], pattern: "plain", vignette: 0.15, grain: 0.006 },
  { id: "retro-arcade", stops: ["#ea580c", "#7f1d1d", "#1a0505"], pattern: "stars-sparse", vignette: 0.6 },
  { id: "galaxy", stops: ["#3730a3", "#1e1b4b", "#000000"], pattern: "stars-dense", vignette: 0.45 },
  { id: "anime-night", stops: ["#7e22ce", "#172554", "#000000"], pattern: "stars-sparse" },
];

console.log(`Generating ${THEMES.length} background PNGs -> ${OUT_DIR}`);
for (const theme of THEMES) renderTheme(theme);
