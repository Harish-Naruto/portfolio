import { copyFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");

/* ---------------------------------------------------------------------------
   GitHub Pages serves 404.html for any path it cannot resolve. Making it a
   copy of index.html lets the client router take over, so /projects/... works
   on a cold load without a redirect hack and without changing the URL.
   Vercel and Netlify use their own rewrite files, written below.
   --------------------------------------------------------------------------- */
if (existsSync(resolve(dist, "index.html"))) {
  copyFileSync(resolve(dist, "index.html"), resolve(dist, "404.html"));
  console.log("postbuild: dist/404.html written");
}

writeFileSync(resolve(dist, "_redirects"), "/*  /index.html  200\n");
console.log("postbuild: dist/_redirects written");

const today = new Date().toISOString().slice(0, 10);

/* Generated from the data, so adding a project or a command cannot leave the
   sitemap behind. Routes that are noindex in the app are left out here too. */
const { projects, seo } = await import(
  (await import("node:url")).pathToFileURL(resolve(root, "src/data/site.js")).href
);

/* ---- one origin ----
   This used to be its own string here, written out a second time, and it had
   already drifted from the one the app renders canonical tags with: the
   sitemap said /portfolio/work and the canonical said /work. A sitemap and a
   canonical tag disagreeing about a page's address is worse than either
   being wrong on its own, because each is telling a crawler the other is
   mistaken.

   So there is one value now, `seo.url` in src/data/site.js, and both sides
   read it. SITE_ORIGIN still overrides it for a preview deployment, where
   the address genuinely is different and should not be committed. */
const ORIGIN = (process.env.SITE_ORIGIN || seo.url).replace(/\/+$/, "");

const routes = [
  { path: "/", priority: "1.0" },
  { path: "/work", priority: "0.9" },
  { path: "/about", priority: "0.8" },
  ...projects.map((p) => ({ path: `/projects/${p.slug}`, priority: "0.8" })),
  { path: "/stack", priority: "0.6" },
  { path: "/timeline", priority: "0.6" },
  { path: "/faq", priority: "0.6" },
  { path: "/contact", priority: "0.6" },
  { path: "/help", priority: "0.5" },
  { path: "/privacy", priority: "0.2" },
  { path: "/terms", priority: "0.2" },
];

const sitemap =
  `<?xml version="1.0" encoding="UTF-8"?>\n` +
  `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  routes
    .map(
      (r) =>
        `  <url>\n    <loc>${ORIGIN}${r.path}</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <priority>${r.priority}</priority>\n  </url>`
    )
    .join("\n") +
  `\n</urlset>\n`;

writeFileSync(resolve(dist, "sitemap.xml"), sitemap);
console.log("postbuild: dist/sitemap.xml written");

