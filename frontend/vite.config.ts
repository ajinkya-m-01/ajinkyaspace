import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { SITE } from "./src/lib/site";

/** Replaces %SITE_*% tokens in index.html from src/lib/site.ts (one source of truth for the name). */
const siteHtml = (): Plugin => {
  const tokens: Record<string, string> = {
    SITE_NAME: SITE.name,
    SITE_TITLE: SITE.title,
    SITE_DESCRIPTION: SITE.description,
    SITE_URL: SITE.url,
    SITE_ROLE: SITE.role,
    SITE_LOCATION: SITE.location,
    SITE_SUMMARY: SITE.summary,
  };
  return {
    name: "site-html-tokens",
    transformIndexHtml: {
      order: "pre",
      handler: (html) => html.replace(/%(SITE_[A-Z_]+)%/g, (m, key) => tokens[key] ?? m),
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), siteHtml()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
