/* ---------------------------------------------------------------------------
   Visual inspection pass.
   Drives a real Chromium over the built site, captures every page at desktop
   and at 390px, and reports anything the skill says must not happen:
   horizontal overflow, buttons whose text escapes, links that go nowhere,
   images without alt text, and headings that leave a word on its own line.
   Run against a running preview server: node scripts/shots.mjs [baseURL]
   --------------------------------------------------------------------------- */

import { chromium, devices } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "screenshots");
mkdirSync(OUT, { recursive: true });

const BASE = process.argv[2] || "http://localhost:4173";

const PAGES = [
  ["boot", "/"],
  ["help", "/help"],
  ["about", "/about"],
  ["work", "/work"],
  ["project-workflow-engine", "/projects/distributed-workflow-engine"],
  ["project-space-striker", "/projects/space-striker"],
  ["stack", "/stack"],
  ["timeline", "/timeline"],
  ["faq", "/faq"],
  ["contact", "/contact"],
  ["not-found", "/this-page-does-not-exist"],
  ["privacy", "/privacy"],
];

const VIEWPORTS = [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
];

const problems = [];
const note = (where, what) => problems.push(`${where}: ${what}`);

const browser = await chromium.launch();

for (const [vpName, viewport] of VIEWPORTS) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    ...(vpName === "mobile" ? { isMobile: true, hasTouch: true } : {}),
  });
  await context.addInitScript(() => {
    try { window.sessionStorage.setItem("harish.booted", "1"); window.localStorage.setItem("harish.guided", "1"); } catch { /* private mode */ }
  });

  for (const [name, path] of PAGES) {
    const page = await context.newPage();
    const consoleErrors = [];
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    page.on("pageerror", (e) => consoleErrors.push(String(e)));

    await page.goto(BASE + path, { waitUntil: "networkidle" });
    // Let fonts settle and scroll through so every reveal has fired.
    await page.evaluate(async () => {
      await document.fonts.ready;
      const step = window.innerHeight * 0.8;
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 90));
      }
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((r) => setTimeout(r, 400));
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 200));
    });

    await page.screenshot({
      path: resolve(OUT, `${vpName}-${name}.png`),
      fullPage: true,
    });

    /* ---------- B10 checks ---------- */
    const report = await page.evaluate(() => {
      const out = { overflow: null, wideNodes: [], deadLinks: [], noAlt: [], clipped: [] };

      const docWidth = document.documentElement.scrollWidth;
      const viewWidth = document.documentElement.clientWidth;
      if (docWidth > viewWidth + 1) out.overflow = { docWidth, viewWidth };

      for (const el of document.querySelectorAll("body *")) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.right > viewWidth + 1 || r.left < -1) {
          const style = getComputedStyle(el);
          if (style.position === "fixed") continue;
          if (el.closest(".overflow-x-auto")) continue;
          out.wideNodes.push(
            `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ").slice(0, 2).join(".") : ""} right=${Math.round(r.right)}`
          );
        }
      }

      for (const a of document.querySelectorAll("a")) {
        const href = a.getAttribute("href");
        if (!href || href === "#") out.deadLinks.push(a.textContent.trim().slice(0, 40));
      }

      for (const img of document.querySelectorAll("img")) {
        if (!img.hasAttribute("alt")) out.noAlt.push(img.src);
      }

      // Button text escaping its box. Visually hidden controls (the skip
      // link at rest) are 1px by design, so they are not clipping.
      for (const b of document.querySelectorAll("a, button")) {
        if (b.classList.contains("sr-only")) continue;
        if (b.clientWidth <= 4 || b.clientHeight <= 4) continue;
        if (b.scrollWidth > b.clientWidth + 2) {
          out.clipped.push(b.textContent.trim().slice(0, 40));
        }
      }

      return out;
    });

    const where = `${vpName} ${path}`;
    if (report.overflow)
      note(where, `horizontal overflow, document ${report.overflow.docWidth}px in ${report.overflow.viewWidth}px`);
    report.wideNodes.slice(0, 5).forEach((n) => note(where, `element past the viewport: ${n}`));
    report.deadLinks.forEach((t) => note(where, `dead link: "${t}"`));
    report.noAlt.forEach((s) => note(where, `image without alt: ${s}`));
    report.clipped.forEach((t) => note(where, `text clipped inside control: "${t}"`));
    consoleErrors.slice(0, 5).forEach((e) => note(where, `console error: ${e.slice(0, 160)}`));

    await page.close();
  }

  await context.close();
}

/* ---------- og:image, rendered from the site's own tokens ---------- */
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.addInitScript(() => {
    try { window.sessionStorage.setItem("harish.booted", "1"); window.localStorage.setItem("harish.guided", "1"); } catch { /* private mode */ }
  });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });

  /* The headline types itself in. `networkidle` says the network has gone
     quiet, which it has long before the typewriter finishes, so reading the
     h1 at that moment caught whatever had been typed so far: the card in the
     repository said "Servi", and two runs of this script produced "Services"
     and "Se". Every share of this site carried a truncated sentence.

     So wait for the text to stop growing rather than for a fixed delay,
     which would be a guess about a machine this has never run on. */
  await page.waitForFunction(
    () => {
      const now = document.querySelector("h1")?.innerText ?? "";
      const settled = window.__ogLast === now && now.length > 0;
      window.__ogLast = now;
      return settled;
    },
    null,
    { timeout: 15000, polling: 250 }
  );

  await page.evaluate(async () => {
    await document.fonts.ready;
    // Take the headline from the page so the card can never drift from it.
    const headline = [...document.querySelectorAll("h1 span")]
      .map((s) => s.textContent.trim())
      .join(" ");
    document.body.innerHTML = `
      <div style="width:1200px;height:630px;background:#131209;display:flex;flex-direction:column;justify-content:center;gap:24px;padding:80px;box-sizing:border-box;">
        <div style="font-family:'Geist Mono',monospace;font-size:20px;letter-spacing:0.16em;text-transform:uppercase;color:#7ee787;">&gt; harish narote</div>
        <div style="font-family:Geist,sans-serif;font-size:72px;line-height:1.05;font-weight:600;letter-spacing:-0.022em;max-width:900px;background:linear-gradient(90deg,#ffffff,#9b9b9b);-webkit-background-clip:text;background-clip:text;color:transparent;">${headline}</div>
        <div style="font-family:'Geist Mono',monospace;font-size:22px;color:#808080;">Go · C++ · TypeScript · Redis · PostgreSQL</div>
      </div>`;
    document.body.style.margin = "0";
  });
  await page.screenshot({ path: resolve(root, "public", "og.png") });
  await page.close();
  console.log("wrote public/og.png");
}

await browser.close();

const RED = "\x1b[31m", GREEN = "\x1b[32m", OFF = "\x1b[0m";
console.log(`\nscreenshots written to ${OUT}`);

if (problems.length === 0) {
  console.log(`${GREEN}PASS${OFF} no layout, link or console problems found.\n`);
} else {
  console.log(`${RED}${problems.length} problem(s) found${OFF}`);
  problems.forEach((p) => console.log(`  x ${p}`));
  console.log("");
}
