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
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "screenshots", "interaction");
mkdirSync(OUT, { recursive: true });

const BASE = process.argv[2] || "http://localhost:4173";
const problems = [];
const ok = [];
const check = (label, pass, detail = "") =>
  (pass ? ok : problems).push(`${label}${detail ? ` — ${detail}` : ""}`);

const browser = await chromium.launch();

/* ---------------- desktop ---------------- */
{
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

  const input = page.locator("#shell-input");
  const bar = page.locator("#main").locator("xpath=preceding-sibling::div[1]");
  const main = page.locator("#main");

  const runCommand = async (text) => {
    await input.fill(text);
    await input.press("Enter");
  };

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  /* The headline types itself in rather than arriving whole. */
  const early = await page.locator("h1").textContent();
  await page.waitForTimeout(1600);
  const late = await page.locator("h1").textContent();
  check(
    "headline types in",
    late.length > early.length && late.includes("under concurrent load"),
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
    const b = m.previousElementSibling;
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
  await runCommand("open 04");
  await page.waitForURL("**/projects/space-striker");
  await page.waitForTimeout(900);
  check("open 04 reaches the case study", page.url().includes("space-striker"));
  const shot = page.locator('img[src="/shots/space-striker.png"]').first();
  check("the captured demo renders", await shot.isVisible());
  check("the captured demo loaded", await shot.evaluate((img) => img.naturalWidth > 0));
  await page.screenshot({ path: resolve(OUT, "04-case-study.png") });

  /* tab completion, history, errors */
  await input.fill("ti");
  await input.press("Tab");
  check("tab completes a command", (await input.inputValue()) === "timeline");

  /* "0" alone matches every id, so use a prefix with exactly one match. */
  await input.fill("open ur");
  await input.press("Tab");
  const openCompletion = await input.inputValue();
  check("tab completes a project id", openCompletion === "open 03", `got "${openCompletion}"`);

  await input.fill("");
  await input.press("ArrowUp");
  check("history recalls the last command", (await input.inputValue()) === "open 04");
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
  await page.locator('nav[aria-label="Project files"] button').nth(3).click();
  await page.waitForTimeout(300);
  const preview = await page.locator("#main article").first().textContent();
  check("clicking the tree changes the preview", preview.includes("Space Striker"));

  await page.locator("#explorer-filter").fill("uuid");
  await page.waitForTimeout(250);
  check(
    "the filter narrows the tree",
    (await page.locator('nav[aria-label="Project files"] button').count()) === 1
  );
  await page.screenshot({ path: resolve(OUT, "06-explorer.png") });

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
