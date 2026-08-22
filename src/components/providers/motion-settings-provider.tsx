"use client";

import { createContext, useContext } from "react";
import { MotionConfig, useReducedMotion } from "framer-motion";

/**
 * The in-app "Reduced motion" setting, published so imperative animations can
 * apply the same layering `MotionConfig` does for declarative ones.
 */
const ReducedMotionSettingContext = createContext(false);

/**
 * Layers the in-app "Reduced motion" setting on top of the OS preference --
 * never replaces it. `reducedMotion="user"` makes framer-motion track
 * `prefers-reduced-motion` live via matchMedia, so OS-on + setting-off still
 * reduces. The setting can only escalate to `"always"`, never downgrade to
 * `"never"`.
 */
export function MotionSettingsProvider({
  reducedMotionSetting,
  children,
}: {
  reducedMotionSetting: boolean;
  children: React.ReactNode;
}) {
  return (
    <ReducedMotionSettingContext.Provider value={reducedMotionSetting}>
      <MotionConfig reducedMotion={reducedMotionSetting ? "always" : "user"}>
        {children}
      </MotionConfig>
    </ReducedMotionSettingContext.Provider>
  );
}

/**
 * Reduced-motion state for *imperative* springs (`animate()`, `useMotionValue`).
 *
 * `MotionConfig` only governs declarative `motion.*` components -- an `animate()`
 * call reads nothing from it, so those springs would otherwise run at full
 * throw with the setting on. This reproduces the provider's layering: OS
 * preference OR the in-app setting, so the setting can only ever add
 * suppression, never override the OS.
 */
export function useAppReducedMotion(): boolean {
  const setting = useContext(ReducedMotionSettingContext);
  const osPrefersReduced = useReducedMotion();
  return setting || osPrefersReduced === true;
}
