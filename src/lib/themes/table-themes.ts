export interface TableTheme {
  id: string;
  name: string;
  feltGradient: string; // tailwind gradient classes for the table surface
  backgroundGradient: string; // tailwind gradient classes for the page/table backdrop (fallback while the image loads)
  backgroundImageUrl: string; // procedurally generated PNG backdrop, see scripts/generate-backgrounds.mjs
  accentText: string;
}

function themeBackgroundImageUrl(themeId: string): string {
  return `/backgrounds/${themeId}.png`;
}

type ThemeDef = Omit<TableTheme, "backgroundImageUrl">;

const THEME_DEFS: ThemeDef[] = [
  {
    id: "classic-green",
    name: "Classic Green",
    feltGradient: "from-emerald-800 to-emerald-950",
    backgroundGradient: "from-emerald-950 via-neutral-950 to-neutral-950",
    accentText: "text-emerald-300",
  },
  {
    id: "midnight",
    name: "Midnight",
    feltGradient: "from-slate-800 to-slate-950",
    backgroundGradient: "from-slate-950 via-neutral-950 to-black",
    accentText: "text-slate-300",
  },
  {
    id: "neon-tokyo",
    name: "Neon Tokyo",
    feltGradient: "from-fuchsia-700 to-indigo-950",
    backgroundGradient: "from-fuchsia-950 via-indigo-950 to-black",
    accentText: "text-fuchsia-300",
  },
  {
    id: "sakura-night",
    name: "Sakura Night",
    feltGradient: "from-pink-700 to-rose-950",
    backgroundGradient: "from-rose-950 via-neutral-950 to-black",
    accentText: "text-pink-300",
  },
  {
    id: "cyber-blue",
    name: "Cyber Blue",
    feltGradient: "from-cyan-700 to-blue-950",
    backgroundGradient: "from-blue-950 via-neutral-950 to-black",
    accentText: "text-cyan-300",
  },
  {
    id: "royal-purple",
    name: "Royal Purple",
    feltGradient: "from-violet-700 to-purple-950",
    backgroundGradient: "from-purple-950 via-neutral-950 to-black",
    accentText: "text-violet-300",
  },
  {
    id: "cozy-cafe",
    name: "Cozy Café",
    feltGradient: "from-amber-800 to-yellow-950",
    backgroundGradient: "from-amber-950 via-neutral-950 to-black",
    accentText: "text-amber-300",
  },
  {
    id: "ocean",
    name: "Ocean",
    feltGradient: "from-sky-700 to-teal-950",
    backgroundGradient: "from-teal-950 via-neutral-950 to-black",
    accentText: "text-sky-300",
  },
  {
    id: "minimal-white",
    name: "Minimal White",
    feltGradient: "from-neutral-200 to-neutral-400",
    backgroundGradient: "from-neutral-100 via-neutral-200 to-neutral-300",
    accentText: "text-neutral-700",
  },
  {
    id: "retro-arcade",
    name: "Retro Arcade",
    feltGradient: "from-orange-600 to-red-900",
    backgroundGradient: "from-red-950 via-neutral-950 to-black",
    accentText: "text-orange-300",
  },
  {
    id: "galaxy",
    name: "Galaxy",
    feltGradient: "from-indigo-800 to-black",
    backgroundGradient: "from-indigo-950 via-black to-black",
    accentText: "text-indigo-300",
  },
  {
    id: "anime-night",
    name: "Anime Night",
    feltGradient: "from-purple-700 to-blue-950",
    backgroundGradient: "from-purple-950 via-blue-950 to-black",
    accentText: "text-purple-300",
  },
];

export const TABLE_THEMES: TableTheme[] = THEME_DEFS.map((def) => ({
  ...def,
  backgroundImageUrl: themeBackgroundImageUrl(def.id),
}));

export function getTableTheme(id: string): TableTheme {
  return TABLE_THEMES.find((t) => t.id === id) ?? TABLE_THEMES[0];
}
