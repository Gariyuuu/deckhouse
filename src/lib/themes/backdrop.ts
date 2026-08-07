import { getTableTheme } from "./table-themes";

export interface BackdropProfile {
  equippedTableTheme: string;
  customBackgroundUrl: string | null;
  useCustomBackground: boolean;
}

/** The page/table backdrop image a viewer should see — their custom upload if enabled, else their equipped theme's art. */
export function resolvePersonalBackdropUrl(profile: BackdropProfile): string {
  if (profile.useCustomBackground && profile.customBackgroundUrl) {
    return profile.customBackgroundUrl;
  }
  return getTableTheme(profile.equippedTableTheme).backgroundImageUrl;
}
