/* ---------------------------------------------------------------------------
   Interaction pass.
   The terminal is the interface, so screenshots prove almost nothing on their
   own. This drives it: types commands, checks the command lands pinned above
   the result, checks the result starts at the top, checks text types itself
   in rather than appearing whole, and checks the whole thing at 390px.
   Run: node scripts/inspect.mjs [baseURL]
   --------------------------------------------------------------------------- */

import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/* Which project to open is read from the data, not written out here. The
   case study worth driving is the one with a captured demo on it, because
   two of the checks below are about that image. Hard-coding its id meant
   that reordering the project list pointed this at a different page. */
const { projects, hero } = await import(
  pathToFileURL(resolve(root, "src/data/site.js")).href
);
const DEMO = projects.find((p) => p.shot);
const HEADLINE = hero.headingLines.join(" ");

/* The shortest prefix that `complete()` can resolve to exactly one project,
   found the same way the real matcher does it. Derived rather than written
   down, because the project list gets reordered and edited far more often
   than this script does, and a prefix that was unique last month quietly
   stops being unique rather than failing loudly. */
const UNIQUE_PREFIX = (() => {
  for (const p of projects) {
    for (let n = 1; n <= p.slug.length; n += 1) {
      const prefix = p.slug.slice(0, n);
      const hits = projects.filter(
        (q) => q.id.startsWith(prefix) || q.slug.startsWith(prefix)
      );
      if (hits.length === 1) return { prefix, id: p.id };
    }
  }
  return null;
})();
const OUT = resolve(root, "screenshots", "interaction");
mkdirSync(OUT, { recursive: true });

const BASE = process.argv[2] || "http://localhost:4173";
const problems = [];
const ok = [];
const check = (label, pass, detail = "") =>
  (pass ? ok : problems).push(`${label}${detail ? ` — ${detail}` : ""}`);

const browser = await chromium.launch();

/* Every page after the boot test starts with the session already marked as
   booted, so the overlay never stands between a check and the thing it is
   checking. */
const skipBoot = (page) =>
  page.addInitScript(() => {
    try {
      window.sessionStorage.setItem("harish.booted", "1");
      window.localStorage.setItem("harish.guided", "1");
    } catch {
      /* private mode */
    }
  });

/* ---------------- the boot log ---------------- */
{
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  await page.goto(`${BASE}/`, { waitUntil: "commit" });
  const boot = page.locator("[data-boot]");
  await boot.waitFor({ state: "visible", timeout: 4000 });
  check("the site boots on first load", true);

  await page.waitForTimeout(1400);
  const log = await boot.textContent();
  check(
    "the boot log reports real state",
    log.includes("repositories on /dev/github") && log.includes("[  OK  ]"),
    log.replace(/\s+/g, " ").slice(0, 70)
  );
  /* The parent re-renders every second for its clock. If the sequence is
     keyed to a prop that changes, the log restarts partway down. */
  const kernelLines = (log.match(/harish\.dev kernel/g) || []).length;
  check("the boot log plays once, not on a loop", kernelLines === 1, `${kernelLines} kernel banners`);

  const stamps = [...log.matchAll(/\[\s*([\d.]+)\]/g)].map((m) => Number(m[1]));
  check(
    "the boot timestamps only move forward",
    stamps.every((n, i) => i === 0 || n >= stamps[i - 1]),
    stamps.slice(0, 6).join(" ")
  );
  await page.screenshot({ path: resolve(OUT, "00-boot-log.png") });

  /* any key skips */
  await page.keyboard.press("Escape");
  await boot.waitFor({ state: "detached", timeout: 3000 });
  check("any key skips the boot", true);
  check("the shell is behind it", await page.locator("#shell-input").isVisible());

  /* ---- the guide follows the boot, on a first visit ---- */
  const guide = page.locator("[data-guide]");
  await guide.waitFor({ state: "visible", timeout: 4000 });
  check("the guide follows the boot on a first visit", true);

  /* One press finishes the line rather than waiting out the typing, which
     makes this independent of the characters per second. */
  await page.keyboard.press("Enter");
  await page.waitForTimeout(250);
  const panelOne = await guide.textContent();
  check(
    "the guide explains the terminal first",
    panelOne.includes("Type a command"),
    panelOne.replace(/\s+/g, " ").slice(0, 60)
  );
  await page.screenshot({ path: resolve(OUT, "01-guide.png") });

  const pageCount = (await guide.textContent()).match(/(\d) \/ (\d)/);
  check("the guide is paged", Boolean(pageCount), pageCount ? pageCount[0] : "no counter");

  /* Enter advances, and the last panel closes it. */
  for (let i = 0; i < 10 && (await page.locator("[data-guide]").count()) > 0; i += 1) {
    await page.keyboard.press("Enter");
    await page.waitForTimeout(260);
  }
  check("the guide can be paged to the end", (await page.locator("[data-guide]").count()) === 0);

  /* and it does not come back unasked */
  await page.goto(`${BASE}/work`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  check("the guide does not reopen", (await page.locator("[data-guide]").count()) === 0);
  check("the boot plays once per session", (await page.locator("[data-boot]").count()) === 0);

  /* but it reopens on request */
  await page.locator("#shell-input").fill("guide");
  await page.locator("#shell-input").press("Enter");
  await page.waitForTimeout(400);
  check("the guide reopens on command", (await page.locator("[data-guide]").count()) === 1);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  check("escape closes the guide", (await page.locator("[data-guide]").count()) === 0);

  await page.close();
}

/* ---------------- desktop ---------------- */
{
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  await skipBoot(page);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  const input = page.locator("#shell-input");
  const bar = page.locator("#command-bar");
  const main = page.locator("#main");

  const runCommand = async (text) => {
    await input.fill(text);
    await input.press("Enter");
  };

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  /* The headline types itself in rather than arriving whole. */
  const early = await page.locator("h1").textContent();
  /* Waiting for the text rather than for a number of milliseconds. A fixed
     pause encodes the length of whatever the headline happened to be when
     it was written, so rewriting the headline made this fail for a reason
     that had nothing to do with typing. */
  await page
    .waitForFunction(
      (expected) => document.querySelector("h1")?.textContent.trim() === expected,
      HEADLINE,
      { timeout: 6000 }
    )
    .catch(() => {});
  const late = await page.locator("h1").textContent();
  check(
    "headline types in",
    late.length > early.length && late.trim() === HEADLINE,
    `${early.trim().length} to ${late.trim().length} characters`
  );
  await page.screenshot({ path: resolve(OUT, "01-boot.png") });

  /* The page itself must not scroll. One scrolling surface only. */
  const docScrolls = await page.evaluate(
    () => document.documentElement.scrollHeight > document.documentElement.clientHeight + 1
  );
  check("the document does not scroll, the viewport does", !docScrolls);

  /* ---- the core behaviour: command to the top, result underneath ---- */
  await runCommand("work");
  await page.waitForURL("**/work");
  await page.waitForTimeout(900);

  check("work navigates", page.url().endsWith("/work"));

  const barText = await bar.textContent();
  check("the command is pinned at the top", barText.includes("work"), barText.trim().slice(0, 48));

  const geometry = await page.evaluate(() => {
    const m = document.getElementById("main");
    const b = document.getElementById("command-bar");
    return {
      barBottom: Math.round(b.getBoundingClientRect().bottom),
      mainTop: Math.round(m.getBoundingClientRect().top),
      scrollTop: m.scrollTop,
    };
  });
  check(
    "the result sits below the command",
    geometry.barBottom <= geometry.mainTop + 1,
    `bar ends ${geometry.barBottom}, result starts ${geometry.mainTop}`
  );
  await page.screenshot({ path: resolve(OUT, "02-work.png") });

  /* Scroll the result, run another command, and the new result must start at
     the top rather than keeping the old scroll position. */
  await main.evaluate((el) => el.scrollTo(0, 400));
  await page.waitForTimeout(200);
  await runCommand("stack");
  await page.waitForURL("**/stack");
  await page.waitForTimeout(700);
  const resetTop = await main.evaluate((el) => el.scrollTop);
  check("a new result starts at the top", resetTop === 0, `scrollTop ${resetTop}`);

  /* Output prints line after line rather than all at once. */
  await runCommand("timeline");
  await page.waitForURL("**/timeline");
  await page.waitForTimeout(120);
  const printedEarly = await page.locator('[data-printed="true"]').count();
  await page.waitForTimeout(1400);
  const printedLate = await page.locator('[data-printed="true"]').count();
  check(
    "output prints progressively",
    printedLate > printedEarly && printedEarly >= 0,
    `${printedEarly} then ${printedLate} lines`
  );
  await page.screenshot({ path: resolve(OUT, "03-timeline.png") });

  /* open <id> reaches the case study */
  await runCommand(`open ${DEMO.id}`);
  await page.waitForURL(`**/projects/${DEMO.slug}`);
  await page.waitForTimeout(900);
  check(`open ${DEMO.id} reaches the case study`, page.url().includes(DEMO.slug));
  const shot = page.locator(`img[src="${DEMO.shot}"]`).first();
  check("the captured demo renders", await shot.isVisible());
  check("the captured demo loaded", await shot.evaluate((img) => img.naturalWidth > 0));
  await page.screenshot({ path: resolve(OUT, "04-case-study.png") });

  /* tab completion, history, errors */
  await input.fill("ti");
  await input.press("Tab");
  check("tab completes a command", (await input.inputValue()) === "timeline");

  /* "0" alone matches every id, so use the derived prefix that matches one. */
  await input.fill(`open ${UNIQUE_PREFIX.prefix}`);
  await input.press("Tab");
  const openCompletion = await input.inputValue();
  check(
    "tab completes a project id",
    openCompletion === `open ${UNIQUE_PREFIX.id}`,
    `got "${openCompletion}" from "open ${UNIQUE_PREFIX.prefix}"`
  );

  await input.fill("");
  await input.press("ArrowUp");
  check(
    "history recalls the last command",
    (await input.inputValue()) === `open ${DEMO.id}`,
    `got "${await input.inputValue()}"`
  );
  await input.fill("");

  const urlBefore = page.url();
  await runCommand("sl");
  await page.waitForTimeout(300);
  const errorText = await page.locator('[role="status"]').first().textContent();
  check("an unknown command errors without navigating", page.url() === urlBefore);
  check("the error says what went wrong", errorText.includes("command not found"), errorText.trim());
  await page.screenshot({ path: resolve(OUT, "05-error.png") });

  /* theme cycles the accent across the whole interface */
  const beforeAccent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim()
  );
  await runCommand("theme");
  await page.waitForTimeout(300);
  const afterAccent = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue("--color-accent").trim()
  );
  check("theme moves the accent", beforeAccent !== afterAccent, `${beforeAccent} to ${afterAccent}`);
  await runCommand("theme");
  await runCommand("theme");
  await runCommand("theme");

  /* clear returns to the entry screen */
  await runCommand("clear");
  await page.waitForURL(`${BASE}/`);
  check("clear returns to the entry screen", page.url().replace(/\/$/, "") === BASE);

  /* the explorer */
  await runCommand("work");
  await page.waitForURL("**/work");
  await page.waitForTimeout(600);
  /* Any row but the first, since the first is already the open one. The
     name expected is read from the same list the tree is built from. */
  const ROW = Math.min(3, projects.length - 1);
  await page.locator('nav[aria-label="Project files"] button').nth(ROW).click();
  await page.waitForTimeout(300);
  const preview = await page.locator("#main article").first().textContent();
  check(
    "clicking the tree changes the preview",
    preview.includes(projects[ROW].name),
    `looked for "${projects[ROW].name}"`
  );

  await page.locator("#explorer-filter").fill("uuid");
  await page.waitForTimeout(250);
  check(
    "the filter narrows the tree",
    (await page.locator('nav[aria-label="Project files"] button').count()) === 1
  );
  await page.screenshot({ path: resolve(OUT, "06-explorer.png") });

  /* ---- the flight: the command lifts out of the input and travels up ---- */
  await input.fill("about");
  await input.press("Enter");
  await page.waitForSelector("[data-ghost]", { state: "attached", timeout: 2000 });
  await page.screenshot({ path: resolve(OUT, "07-in-flight.png") });

  const flight = await page.evaluate(() => {
    const el = document.querySelector("[data-ghost]");
    if (!el) return null;
    const m = new DOMMatrix(getComputedStyle(el).transform);
    return { x: Math.round(m.m41), y: Math.round(m.m42), text: el.textContent };
  });
  check(
    "the command lifts out of the input",
    flight && flight.y < -20,
    flight ? `moved ${flight.y}px up carrying "${flight.text}"` : "no ghost"
  );

  await page.waitForTimeout(800);
  check("the flight cleans up after itself", (await page.locator("[data-ghost]").count()) === 0);
  check("the command landed in the bar", (await bar.textContent()).includes("about"));

  /* ---- the furniture that fills the width ---- */
  const rail = page.locator('aside[aria-label="Session status"]');
  check("the status rail shows at 1440", await rail.isVisible());
  const railText = await rail.textContent();
  check("the rail carries live session facts", railText.includes("Uptime") && railText.includes("Repos"), railText.replace(/\s+/g, " ").slice(0, 72));
  check("the rail lists what you have run", railText.includes("about"));

  const strip = await page.locator("#status-strip").textContent();
  check("the status strip shows the shell path", strip.includes("~/about"), strip.replace(/\s+/g, " ").trim());

  const numbers = await page.$$eval("[data-line]", (els) => els.map((e) => e.dataset.line));
  check("output lines are numbered", numbers.length > 3 && numbers[0] === "1", `${numbers.length} numbered lines`);

  /* ---- the gutter counts the view, not the block ----
     A view splits its output across several Printouts, and each one has to
     be told where the count is up to. Left alone they all restart at 1 and
     the gutter reads 1,2,3,4 / 1,2 / 1,2,3,4,5, which looks like a fault in
     the page. The numbers also drift on their own: `about` carried a
     hardcoded start that collided the moment a language entered the GitHub
     snapshot. So the sequence is measured on every route rather than
     trusted. */
  {
    const routes = [
      "/", "/help", "/about", "/now", "/stack", "/timeline", "/faq", "/contact",
      "/resume", "/privacy", "/terms", "/does-not-resolve",
      "/projects/distributed-workflow-engine",
    ];
    const broken = [];
    for (const route of routes) {
      await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
      /* long enough for the last staggered block to have printed */
      await page.waitForTimeout(2600);
      const seq = await page.$$eval("[data-line]", (els) => els.map((e) => Number(e.dataset.line)));
      const continuous = seq.every((n, i) => n === i + 1);
      if (!continuous) broken.push(`${route} ${seq.join(",")}`);
    }
    check(
      "the line gutter runs once down each view",
      broken.length === 0,
      broken.length ? broken.join(" · ") : `${routes.length} routes`
    );
  }

  await page.goto(`${BASE}/about`, { waitUntil: "networkidle" });

  /* ---- the block cursor ---- */
  await input.click();
  await input.fill("wor");
  await page.waitForTimeout(150);
  const caret = await page.evaluate(() => {
    const el = document.querySelector(".caret-block");
    if (!el) return null;
    return { left: Math.round(el.getBoundingClientRect().left), width: Math.round(el.getBoundingClientRect().width) };
  });
  check("a block cursor sits in the input", caret && caret.width >= 6, JSON.stringify(caret));
  await input.fill("");

  /* ---- no frame: the terminal is the whole window ---- */
  check("no id appears twice", (await page.locator("#shell-input").count()) === 1);
  check(
    "no drawn machine is left",
    (await page.locator("[data-machine], [data-chin], [data-screen], [data-homerow], .crt").count()) === 0
  );

  const fills = await page.evaluate(() => {
    const r = document.querySelector("[data-shell]").getBoundingClientRect();
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      vw: window.innerWidth,
      vh: window.innerHeight,
    };
  });
  check(
    "the terminal fills the window",
    fills.w === fills.vw && fills.h === fills.vh,
    JSON.stringify(fills)
  );

  /* ---- the surfaces are actually distinct ---- */
  const layers = await page.evaluate(() => {
    const lum = (css) => {
      const parts = css.match(/\d+/g).map(Number).slice(0, 3);
      const [r, g, b] = parts.map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const bg = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
    /* #main is transparent, so read the page colour off the shell root. */
    return { canvas: lum(bg("[data-shell]")), bar: lum(bg("#status-strip")) };
  });
  check(
    "the bars lift clear of the page",
    layers.bar > layers.canvas * 3,
    `canvas ${layers.canvas.toFixed(4)} vs bar ${layers.bar.toFixed(4)}`
  );

  /* ---- the terminal is a window, with the rail beside it ---- */
  const panes = await page.evaluate(() => {
    const t = document.querySelector("[data-terminal]").getBoundingClientRect();
    const rail = document.querySelector('aside[aria-label="Session status"]');
    const r = rail.getBoundingClientRect();
    return {
      inset: Math.round(t.left),
      gap: Math.round(r.left - t.right),
      border: getComputedStyle(document.querySelector("[data-terminal]")).borderTopWidth,
    };
  });
  check("the terminal is inset from the window edge", panes.inset >= 16, `${panes.inset}px in`);
  check("the terminal has an edge of its own", panes.border !== "0px", panes.border);
  check("a gap separates the terminal from the rail", panes.gap >= 12, `${panes.gap}px`);
  await page.screenshot({ path: resolve(OUT, "08-full-bleed.png") });

  check("no console or page errors", errors.length === 0, errors.slice(0, 2).join(" | "));
  await page.close();
}

/* ---------------- mobile ---------------- */
{
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await skipBoot(page);

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800);
  await page.screenshot({ path: resolve(OUT, "10-mobile-boot.png") });

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  check("no horizontal overflow at 390px", overflow <= 1, `${overflow}px over`);

  /* the input and the chips are reachable without scrolling the page */
  const inputVisible = await page.locator("#shell-input").isVisible();
  check("the input is on screen at 390px", inputVisible);

  const input = page.locator("#shell-input");
  await input.fill("help");
  await input.press("Enter");
  await page.waitForURL("**/help");
  await page.waitForTimeout(900);
  await page.screenshot({ path: resolve(OUT, "11-mobile-help.png") });

  const overflowHelp = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  check("no overflow on wide printed output", overflowHelp <= 1, `${overflowHelp}px over`);

  await input.fill("work");
  await input.press("Enter");
  await page.waitForURL("**/work");
  await page.waitForTimeout(900);
  await page.screenshot({ path: resolve(OUT, "12-mobile-work.png") });

  const overflowWork = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  check("no overflow on the explorer at 390px", overflowWork <= 1, `${overflowWork}px over`);


  await page.close();
}

await browser.close();

const GREEN = "\x1b[32m", RED = "\x1b[31m", OFF = "\x1b[0m";
ok.forEach((o) => console.log(`  ${GREEN}ok${OFF}   ${o}`));
problems.forEach((p) => console.log(`  ${RED}FAIL${OFF} ${p}`));
console.log(
  problems.length
    ? `\n${RED}${problems.length} interaction problem(s)${OFF}\n`
    : `\n${GREEN}PASS${OFF} ${ok.length} interaction checks\n`
);
process.exit(problems.length ? 1 : 0);
