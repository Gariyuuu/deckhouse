import type { MetadataRoute } from "next";
import { TUTORIALS } from "@content/tutorials";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://deckhouse-three.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = ["", "/play", "/leaderboards", "/tutorials", "/patch-notes"];
  const tutorialRoutes = Object.keys(TUTORIALS).map((game) => `/tutorials/${game}`);

  return [...staticRoutes, ...tutorialRoutes].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
  }));
}
