import type { MetadataRoute } from "next";

const SITE_URL = "https://www.willpowerlab.com";

/** Public pages. Signed-in routes stay out of the sitemap. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes: Array<{ path: string; priority: number }> = [
    { path: "/", priority: 1 },
    { path: "/example-drill", priority: 0.8 },
    { path: "/accent", priority: 0.8 },
    { path: "/terms", priority: 0.3 },
    { path: "/privacy", priority: 0.3 },
  ];
  return routes.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "monthly",
    priority,
  }));
}
