/* ---------------------------------------------------------------------------
   Captures the deployed builds listed in site.js, so the project pages show
   the real thing rather than a placeholder. Run: node scripts/capture-demo.mjs
   Images land in public/shots/<slug>.png at 1280x720.
   --------------------------------------------------------------------------- */

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "public", "shots");
mkdirSync(OUT, { recursive: true });

const { projects } = await import(pathToFileURL(resolve(root, "src/data/site.js")).href);
const targets = projects.filter((p) => p.demo && p.shot);

if (targets.length === 0) {
  console.log("no deployed builds to capture");
  process.exit(0);
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 2,
});

for (const project of targets) {
  const page = await context.newPage();
  const file = resolve(root, "public", project.shot.replace(/^\//, ""));
  try {
    await page.goto(project.demo, { waitUntil: "networkidle", timeout: 45000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: file });
    console.log(`captured ${project.name} -> ${project.shot}`);
  } catch (error) {
    console.log(`FAILED ${project.name}: ${String(error).split("\n")[0]}`);
    console.log("  the project page falls back to its architecture flow.");
  }
  await page.close();
}

await context.close();
await browser.close();
