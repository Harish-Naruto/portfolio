/* ---------------------------------------------------------------------------
   Contrast audit.
   Every piece of text on every route, at desktop and at 390px, measured
   against the background actually painted behind it, and checked against the
   WCAG AA floor for its size.

   scripts/audit.mjs checks the rules that can be read out of the source.
   This checks the one rule that cannot: a colour pair is only legible once
   you know what it landed on, and on this site that is a translucent pane
   over a wallpaper over a canvas. Declared values do not answer it.

   Run against a running preview server:
     node scripts/contrast.mjs [baseURL]
   --------------------------------------------------------------------------- */

import { chromium } from "playwright";

const BASE = process.argv[2] || "http://localhost:4173";

const PAGES = [
  "/", "/help", "/about", "/now", "/work",
  "/projects/distributed-workflow-engine", "/projects/space-striker",
  "/stack", "/timeline", "/faq", "/contact", "/resume", "/privacy",
  "/this-page-does-not-exist",
];

const VIEWPORTS = [
  ["desktop", 1440, 900],
  ["mobile", 390, 844],
];

const browser = await chromium.launch();
const failures = [];

for (const [vp, width, height] of VIEWPORTS) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();

  /* Skip the boot log, which covers the screen and is not what is being
     measured. */
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    try {
      sessionStorage.setItem("harish.booted", "1");
      localStorage.setItem("harish.guided", "1");
    } catch {
      /* private mode: the boot plays and the first route is measured late */
    }
  });

  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(650);

    const found = await page.evaluate(() => {
      const lum = (r, g, b) => {
        const f = (c) => {
          c /= 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };

      /* Chromium returns color-mix results as `color(srgb r g b / a)` with
         channels in 0..1, and everything else as rgb/rgba in 0..255. */
      const channels = (value) => {
        const n = (value.match(/-?\d*\.?\d+/g) || []).map(Number);
        return value.startsWith("color(")
          ? n.slice(0, 3).map((v) => Math.round(v * 255))
          : n.slice(0, 3);
      };
      const alpha = (value) => {
        if (value.startsWith("color(") && value.includes("/")) {
          return Number(value.split("/")[1].match(/[\d.]+/)[0]);
        }
        const n = (value.match(/-?\d*\.?\d+/g) || []).map(Number);
        return value.startsWith("rgba") && n.length > 3 ? n[3] : 1;
      };

      /* Walk up collecting every painted background, then composite them back
         down onto the canvas. A glass pane is measured as what the eye gets,
         not as what it declares. */
      const backgroundUnder = (el) => {
        const stack = [];
        let node = el;
        while (node && node !== document.documentElement) {
          const bg = getComputedStyle(node).backgroundColor;
          if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) {
            stack.push([channels(bg), alpha(bg)]);
            if (alpha(bg) >= 0.999) break;
          }
          node = node.parentElement;
        }
        let base = [19, 18, 9]; // --color-canvas
        for (let i = stack.length - 1; i >= 0; i--) {
          const [c, a] = stack[i];
          base = base.map((b, k) => c[k] * a + b * (1 - a));
        }
        return base;
      };

      /* Box drawing, block elements, arrows and shell punctuation. These are
         pictures made of characters: the meter beside them prints its own
         percentage, and the tree beside them prints its own filenames. */
      const DECORATIVE =
        /^[\s─-╿▀-▟■-◿←-⇿·•|/\\_\-=+<>[\]()$~#*]+$/;

      const out = [];
      for (const el of document.querySelectorAll("body *")) {
        /* Hidden from assistive technology, or the wallpaper, or visually
           hidden: none of it is text anybody reads off the screen. */
        if (el.closest('[aria-hidden="true"]')) continue;
        if (el.closest(".desktop") || el.closest(".sr-only")) continue;

        const text = [...el.childNodes]
          .filter((n) => n.nodeType === 3 && n.textContent.trim())
          .map((n) => n.textContent.trim())
          .join(" ");
        if (!text || DECORATIVE.test(text)) continue;

        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;

        /* Text painted by a clipped background gradient reports a transparent
           `color`, so measuring that colour measures nothing. B5 allows this
           on the hero heading only, and both of its stops clear the floor. */
        if (cs.webkitBackgroundClip === "text" || cs.backgroundClip === "text") continue;

        const box = el.getBoundingClientRect();
        if (box.width < 2 || box.height < 2) continue;

        const fg = lum(...channels(cs.color));
        const bg = lum(...backgroundUnder(el));
        const [hi, lo] = fg > bg ? [fg, bg] : [bg, fg];
        const ratio = (hi + 0.05) / (lo + 0.05);

        const px = parseFloat(cs.fontSize);
        const bold = Number(cs.fontWeight) >= 700;
        const large = px >= 24 || (px >= 18.66 && bold);
        const floor = large ? 3 : 4.5;

        if (ratio < floor) {
          out.push({
            text: text.slice(0, 36),
            px,
            ratio: Number(ratio.toFixed(2)),
            floor,
            cls: (el.className || "").toString().split(" ").slice(0, 3).join("."),
          });
        }
      }

      /* One row per distinct colour pairing, not one per element. */
      const seen = new Set();
      return out.filter((o) => {
        const key = `${o.cls}|${o.ratio}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    });

    for (const f of found) failures.push({ vp, path, ...f });
  }

  await context.close();
}

await browser.close();

const RED = "\x1b[31m";
const GREEN = "\x1b[32m";
const DIM = "\x1b[2m";
const OFF = "\x1b[0m";

if (!failures.length) {
  console.log(`\n${GREEN}PASS${OFF} contrast audit: every text colour clears its WCAG AA floor.\n`);
  process.exit(0);
}

console.log(`\n${RED}FAIL${OFF} contrast audit: ${failures.length} below floor\n`);
for (const f of failures) {
  console.log(
    `  ${RED}x${OFF} [${f.vp}] ${f.path}\n` +
      `    ${DIM}"${f.text}" ${f.px}px — ${f.ratio}:1, needs ${f.floor}:1 (.${f.cls})${OFF}`
  );
}
console.log();
process.exit(1);
