/* ---------------------------------------------------------------------------
   Resolving a file that lives in public/.

   Vite rewrites asset URLs it can see — an import, or an href in index.html —
   to sit under the configured base. It cannot see a path that is only ever a
   string in a data file, such as site.js's `resumePdf` or github.json's
   `avatar`. Those are written from the root ("/avatar.png"), which is correct
   when the site is served from a root domain and wrong when it is served from
   /portfolio/, where the browser would ask the origin root for a file that is
   not there.

   import.meta.env.BASE_URL is whatever `base` the bundle was built with, and
   it always ends in a slash. Joining against it gives one answer that holds
   for both deployments, so the GitHub Pages build does not need a different
   copy of the data.
   --------------------------------------------------------------------------- */
export function asset(path) {
  if (!path) return path;
  if (/^(https?:)?\/\//.test(path) || path.startsWith("data:")) return path;
  return `${import.meta.env.BASE_URL}${String(path).replace(/^\/+/, "")}`;
}
