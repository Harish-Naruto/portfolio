/* Captures one image per section so each can be judged at readable size. */
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "screenshots", "sections");
mkdirSync(OUT, { recursive: true });

const BASE = process.argv[2] || "http://localhost:4173";
const WIDTH = Number(process.argv[3] || 1440);
const TAG = process.argv[4] || "d";

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: WIDTH, height: 900 },
  deviceScaleFactor: 1,
});

await page.goto(BASE + "/", { waitUntil: "networkidle" });
await page.evaluate(async () => {
  await document.fonts.ready;
  const step = window.innerHeight * 0.8;
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 80));
  }
  window.scrollTo(0, document.body.scrollHeight);
  await new Promise((r) => setTimeout(r, 500));
});

const TARGETS = [
  ["hero", "#top"],
  ["work", "#work"],
  ["tagline", "section[aria-labelledby='tagline-heading']"],
  ["benefits", "#approach"],
  ["method", "section[aria-labelledby='method-heading']"],
  ["about", "#about"],
  ["faq", "#faq"],
  ["contact", "#contact"],
];

for (const [name, selector] of TARGETS) {
  const el = await page.$(selector);
  if (!el) {
    console.log(`missing: ${selector}`);
    continue;
  }
  await el.screenshot({ path: resolve(OUT, `${TAG}-${name}.png`) });
  console.log(`wrote ${TAG}-${name}.png`);
}

/* Footer and a project page header too. */
const footer = await page.$("footer");
if (footer) await footer.screenshot({ path: resolve(OUT, `${TAG}-footer.png`) });

const p2 = await browser.newPage({ viewport: { width: WIDTH, height: 900 }, deviceScaleFactor: 1 });
await p2.goto(BASE + "/projects/space-striker", { waitUntil: "networkidle" });
await p2.evaluate(async () => {
  await document.fonts.ready;
  const step = window.innerHeight * 0.8;
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 80));
  }
  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 400));
});
await p2.screenshot({ path: resolve(OUT, `${TAG}-project-top.png`) });

const fig = await p2.$("figure");
if (fig) await fig.screenshot({ path: resolve(OUT, `${TAG}-diagram.png`) });
console.log("wrote project shots");

await browser.close();
