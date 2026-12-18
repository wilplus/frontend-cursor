import { fileURLToPath } from "node:url";

/* THE SERVICE WORKER'S CACHE NAME, DERIVED (founder 2026-09-18).
 *
 * `public/sw.js` is a static file, so nothing in the build can interpolate
 * into it — which is why its cache name was a hand-bumped `-v6` constant, and
 * why a deploy that forgot to bump it left phones on the previous shell with
 * no visible cause. `activate` deletes every cache whose name is not the
 * current one, so the NAME is the only flush there is.
 *
 * The commit sha where a deploy provides one, else the build's own wall clock.
 * The fallback is not a nicety: a local `next build` has no sha, and a build
 * id that resolves to the literal string "undefined" is a constant again — the
 * exact failure this removes.
 */
const BUILD_ID =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || `local-${Date.now()}`;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    NEXT_PUBLIC_BUILD_ID: BUILD_ID,
    // The N830 draft. Inlined only for a local `PANEL_PREVIEW=1` dev server.
    NEXT_PUBLIC_PANEL_PREVIEW:
      process.env.PANEL_PREVIEW === "1" &&
      process.env.NODE_ENV !== "production" &&
      !process.env.VERCEL
        ? "1"
        : "",
  },
  // Allow font optimization to fail gracefully
  optimizeFonts: true,
  webpack: (config, { isServer }) => {
    // pdfjs-dist (slide-deck rendering) optionally requires Node's `canvas`;
    // the browser build never uses it, so stub it so webpack doesn't try to
    // bundle a native module. Standard pdfjs-in-Next guard.
    config.resolve.alias = { ...config.resolve.alias, canvas: false };
    // Supabase Storage, which supabase-js builds in its constructor, is never
    // called from the browser: the browser bundles get a stand-in and every
    // page's first load about 13 kB less (src/lib/supabase/noBrowserStorage.ts).
    // Server and edge bundles keep the real one.
    if (!isServer) {
      config.resolve.alias["@supabase/storage-js$"] = fileURLToPath(
        new URL("./src/lib/supabase/noBrowserStorage.ts", import.meta.url),
      );
    }
    config.module.rules.push({
      test: /\.yaml$/,
      resourceQuery: /raw/,
      type: "asset/source",
    });
    return config;
  },
  async headers() {
    return [
      // The pdf.js worker is always requested as /pdf.worker.min.mjs?v=<pdfjs
      // version> (pdfSlides.tsx, presentationVisuals.ts), so a pdfjs upgrade
      // is a new URL. Without this Vercel serves it max-age=0 and every /chat
      // load asks the server again before the slides can draw.
      {
        source: "/pdf.worker.min.mjs",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // The lessons (Love Learning) moved to willonski.com (founder,
      // 17 December 2026). Not permanent, in case they come back.
      { source: "/learn", destination: "https://www.willonski.com/love-learning", permanent: false },
      { source: "/learn/leak", destination: "https://www.willonski.com/love-learning/leak", permanent: false },
      { source: "/learn/leak.html", destination: "https://www.willonski.com/love-learning/leak", permanent: false },
      { source: "/learn/:path*", destination: "https://www.willonski.com/love-learning", permanent: false },
      // Browsers request /favicon.ico directly; redirect to the dynamic icon route.
      {
        source: "/favicon.ico",
        destination: "/icon",
        permanent: false,
      },
      // A short address for the demo, which also stays at /example-drill
      // and is the landing "/" (founder, 2026-12-17).
      {
        source: "/example",
        destination: "/example-drill",
        permanent: false,
      },
      // The Journal moved to /blog. Permanent so anything already shared (and
      // anything already indexed) keeps working and passes its ranking on.
      {
        source: "/journal",
        destination: "/blog",
        permanent: true,
      },
      {
        source: "/journal/:slug",
        destination: "/blog/:slug",
        permanent: true,
      },
      // /science is consolidated into the blog (founder 2026-07-30): the two
      // papers are now Journal posts in the "Science" category. Permanent so
      // indexed/shared links keep working and pass their ranking on.
      {
        source: "/science",
        destination: "/blog",
        permanent: true,
      },
      // The CMS moved off /admin. Kept out of nav either way.
      {
        source: "/admin/journal",
        destination: "/cms",
        permanent: false,
      },
      // The exercise library and the speaking errors page left the coach's
      // app for the founder's admin area, next to pace (founder 2026-10-06,
      // CP3 A; decisions log N56.3). Here rather than a redirect() page: the
      // coach segment has a loading boundary, so a page-level redirect streams
      // as a 200 with a meta refresh instead of a real redirect.
      {
        source: "/coach/exercises",
        destination: "/admin/library",
        permanent: false,
      },
      {
        source: "/coach/errors",
        destination: "/admin/errors",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
