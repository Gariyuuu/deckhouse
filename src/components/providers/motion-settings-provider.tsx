"use client";

import { MotionConfig } from "framer-motion";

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
    <MotionConfig reducedMotion={reducedMotionSetting ? "always" : "user"}>
      {children}
    </MotionConfig>
  );
}
