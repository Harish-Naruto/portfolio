/* ---------------------------------------------------------------------------
   Snapshots the public GitHub profile into src/data/github.json, and saves the
   avatar to public/avatar.png.

   A build time snapshot rather than a runtime fetch: the page then needs no
   network at all, cannot be rate limited in front of a visitor, and cannot
   show a spinner where a number should be. The snapshot carries the date it
   was taken, and the UI prints that date, so a stale number is never passed
   off as live.

   Run: npm run github
   --------------------------------------------------------------------------- */

import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import https from "node:https";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const USER = "Harish-Naruto";

const get = (url, raw = false) =>
  new Promise((resolvePromise, reject) => {
    https
      .get(
        url,
        { headers: { "User-Agent": "portfolio-build", Accept: raw ? "*/*" : "application/vnd.github+json" } },
        (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            get(res.headers.location, raw).then(resolvePromise, reject);
            res.resume();
            return;
          }
          const chunks = [];
          res.on("data", (c) => chunks.push(c));
          res.on("end", () =>
            resolvePromise({ status: res.statusCode, buffer: Buffer.concat(chunks) })
          );
        }
      )
      .on("error", reject);
  });

const json = async (url) => {
  const { status, buffer } = await get(url);
  if (status !== 200) throw new Error(`${url} returned ${status}`);
  return JSON.parse(buffer.toString("utf8"));
};

const profile = await json(`https://api.github.com/users/${USER}`);
const repos = await json(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`);

const owned = repos.filter((r) => !r.fork);

/* Language totals in bytes, across repositories you own. */
const bytes = {};
for (const repo of owned) {
  try {
    const langs = await json(`https://api.github.com/repos/${USER}/${repo.name}/languages`);
    for (const [name, count] of Object.entries(langs)) {
      bytes[name] = (bytes[name] || 0) + count;
    }
  } catch {
    /* a repository that will not report languages is simply left out */
  }
}

const totalBytes = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
const languages = Object.entries(bytes)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .map(([name, count]) => ({
    name,
    bytes: count,
    share: Math.round((count / totalBytes) * 1000) / 10,
  }));

const stars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
const pushed = owned
  .map((r) => r.pushed_at)
  .filter(Boolean)
  .sort()
  .at(-1);

const snapshot = {
  capturedAt: new Date().toISOString().slice(0, 10),
  user: USER,
  name: profile.name || null,
  avatar: "/avatar.png",
  followers: profile.followers,
  following: profile.following,
  publicRepos: profile.public_repos,
  ownedRepos: owned.length,
  stars,
  joined: profile.created_at.slice(0, 10),
  lastPush: pushed ? pushed.slice(0, 10) : null,
  languages,
};

writeFileSync(resolve(root, "src/data/github.json"), `${JSON.stringify(snapshot, null, 2)}\n`);
console.log("wrote src/data/github.json");
console.log(JSON.stringify(snapshot, null, 2));

/* The avatar is downloaded rather than hotlinked, so opening the page tells
   GitHub nothing about who is reading it. */
const avatar = await get(`${profile.avatar_url}&s=240`, true);
if (avatar.status === 200) {
  writeFileSync(resolve(root, "public/avatar.png"), avatar.buffer);
  console.log(`wrote public/avatar.png (${avatar.buffer.length} bytes)`);
} else {
  console.log(`avatar not saved: status ${avatar.status}`);
}
