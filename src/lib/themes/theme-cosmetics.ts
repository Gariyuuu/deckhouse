/** Maps a table theme id to its corresponding row in the `cosmetics` table (seeded in src/lib/db/seed.ts). */
export function tableThemeCosmeticId(themeId: string): string {
  return `table-theme-${themeId}`;
}

export function themeIdFromCosmeticId(cosmeticId: string): string | null {
  return cosmeticId.startsWith("table-theme-") ? cosmeticId.slice("table-theme-".length) : null;
}
