import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Cache Components / PPR intentionally left off for now: it requires every
  // session-reading page to be restructured around Suspense + `use cache: private`,
  // which is a performance optimization with no payoff yet. Plain dynamic
  // rendering matches Supabase's documented SSR pattern and the "foundation
  // first, plain UI" scope of this build step. Revisit during the design pass.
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
