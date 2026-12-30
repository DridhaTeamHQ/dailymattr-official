import type { NextConfig } from "next";
import storyRedirects from "./lib/story-redirects.json";

const nextConfig: NextConfig = {
  // Let other devices on the local network (e.g. http://192.168.70.220:3000) load dev assets.
  allowedDevOrigins: ["192.168.*.*"],
  // Dummy photos (lib/dummy-media.ts) - remove with them.
  images: {
    remotePatterns: [
      { hostname: "picsum.photos" },
      { hostname: "fastly.picsum.photos" },
      // Story photos in the dailymattr media bucket (News IQ, components/quizz/content.ts).
      {
        protocol: "https",
        hostname: "coggfnbqqyiqfsxvtaym.supabase.co",
        pathname: "/storage/v1/object/public/pix-media/**",
        search: "",
      },
      // Qix covers and Trax artwork uploaded in the CMS (its "cms-media" bucket, lib/formats.ts).
      {
        protocol: "https",
        hostname: "simstmysvbvdfqyouamm.supabase.co",
        pathname: "/storage/v1/object/public/cms-media/**",
        search: "",
      },
    ],
  },
  experimental: {
    agentFeedback: true,
    // Each static-generation worker opens separate CMS and Pix connection pools.
    cpus: 3,
  },
  // No page ends in a slash (/about, /news/india). Next's own slash redirects are off:
  // proxy.ts does them (the old site's /about/ -> /about), so client-side fetches aren't
  // redirected and the old /news/page/2/ can go to /news?page=2 in one step.
  skipTrailingSlashRedirect: true,
  // The old site's redirects (its vercel.json), plus old new-site paths (PAGE-SLUGS.md).
  redirects() {
    return [
      // The bare domain goes to www, the canonical host, keeping the path. App-link files under
      // .well-known are served on both hosts.
      {
        source: "/:path((?!\\.well-known/).*)",
        has: [{ type: "host", value: "dailymattr.com" }],
        destination: "https://www.dailymattr.com/:path",
        permanent: true,
      },
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/privacy", destination: "/privacypolicy", permanent: true },
      // Only exact legacy paths with known successors. Never redirect missing
      // stories by title alone or send unrelated removals to a listing page.
      ...Object.entries({
        "/nia/ask": "/nia",
        "/author/dailymattr-editorial-team": "/benchmark#behind-the-headlines",
        "/editorialguidelines": "/benchmark#editorial-principles",
        "/explainers": "/formats/qix",
        "/opengraph-image": "/assets/og-default.jpg",
        ...storyRedirects,
      }).flatMap(([path, destination]) =>
        [path, path + "/"].map((source) => ({ source, destination, permanent: true }))
      ),
      // A LinkedIn campaign link (temporary on the old site too).
      {
        source: "/tamada-media",
        destination:
          "https://play.google.com/store/apps/details?id=com.dailymattr&utm_source=linkedin&utm_medium=social&utm_campaign=tamada_media",
        permanent: false,
      },
    ];
  },
  rewrites() {
    return {
      beforeFiles: [
        // /sitemap.xml, the index of every sitemap (app/api/sitemap-index).
        { source: "/sitemap.xml", destination: "/api/sitemap-index" },
        // Monthly news archive sitemaps at the old site's URLs (/news/sitemap-2026-11.xml).
        { source: "/news/sitemap-:month(\\d{4}-\\d{2}).xml", destination: "/api/news-sitemap/:month" },
        // Shared story links from the app, served by the app backend (as on the old site).
        { source: "/s/dev/:shareId", destination: "https://api.dailymattr.com/s/:shareId" },
        { source: "/s/:shareId", destination: "https://public.dailymattr.com/s/:shareId" },
      ],
      // /llm.txt, the common misspelling of /llms.txt, serves the same file, so there is one copy.
      afterFiles: [{ source: "/llm.txt", destination: "/llms.txt" }],
      fallback: [],
    };
  },
  headers() {
    return [
      // iOS universal links and Android app links read these as JSON.
      ...["/.well-known/apple-app-site-association", "/.well-known/assetlinks.json"].map((source) => ({
        source,
        headers: [
          { key: "Content-Type", value: "application/json" },
          { key: "Cache-Control", value: "public, max-age=300" },
        ],
      })),
      // API responses are never search results.
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  cacheComponents: true,
  cacheLife: {
    // Data that changes rarely and that the CMS refreshes on demand when it's saved
    // (app/api/revalidate): story pages and the CMS's SEO settings. Checked in the background at
    // most hourly, so edits made in Pix still show within the hour, and never dropped just for
    // going unvisited. Search engines re-read old stories weeks apart; with the "minutes" profile
    // (1 hour expiry) nearly every such visit waited 3-4 s for a fresh render.
    stable: { stale: 300, revalidate: 60 * 60, expire: 60 * 60 * 24 * 90 },
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
