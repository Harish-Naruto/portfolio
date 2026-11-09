/* ---------------------------------------------------------------------------
   Behaviour checks that a screenshot cannot prove.
     B7   output arrives progressively, and only transform and opacity move
     B7   reduced motion shows everything at once, with no movement
     B11  the tagline lights one word at a time, in reading order
     ---  typed text is typed, and the caret leaves when the typing is done
   Run: node scripts/verify-motion.mjs [baseURL]
   --------------------------------------------------------------------------- */

import { chromium } from "playwright";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/* The expected copy is read from the data rather than written out here.
   Hard-coding a phrase from the headline meant that rewriting the headline
   broke a motion check, which is a false alarm about the wrong thing. */
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { hero } = await import(pathToFileURL(resolve(root, "src/data/site.js")).href);
const HEADLINE = hero.headingLines.join(" ");

const BASE = process.argv[2] || "http://localhost:4173";
const results = [];
const check = (name, pass, detail = "") => results.push({ name, pass, detail });

const browser = await chromium.launch();

/* The boot log and the guide are covered in inspect.mjs. Here they would
   simply stand in front of the thing being measured. */
const INTRO_DONE = () => {
  try {
    window.sessionStorage.setItem("harish.booted", "1");
    window.localStorage.setItem("harish.guided", "1");
  } catch { /* private mode */ }
};

/* ---------- B11 word by word, now driven by time rather than scroll ------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(INTRO_DONE);
  await page.goto(`${BASE}/about`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const total = await page.$$eval("[data-lit]", (els) => els.length);
  const samples = [];
  /* The tagline waits 1100ms and then lights a word every 90ms, so nineteen
     words need about 2.8 seconds. Ten samples covered 2.3 of them and
     reported the last two words as never arriving. */
  for (let i = 0; i < 16; i += 1) {
    samples.push(
      await page.$$eval("[data-lit]", (els) => els.filter((e) => e.dataset.lit === "true").length)
    );
    await page.waitForTimeout(260);
  }

  check("B11 the tagline has at least two lines of words", total >= 8, `${total} words`);
  check("B11 words start muted", samples[0] === 0, `first sample lit ${samples[0]} of ${total}`);
  check("B11 all words end lit", samples.at(-1) === total, `last sample lit ${samples.at(-1)}`);
  check(
    "B11 activation only moves forward",
    samples.every((n, i) => i === 0 || n >= samples[i - 1]),
    samples.join(" -> ")
  );
  check("B11 words arrive gradually", new Set(samples).size >= 4, samples.join(" -> "));

  /* Reading order: the lit ones must be a prefix of the DOM order. */
  await page.goto(`${BASE}/about`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  const prefix = await page.$$eval("[data-lit]", (els) => {
    const flags = els.map((e) => e.dataset.lit === "true");
    const firstDark = flags.indexOf(false);
    return firstDark === -1 || !flags.slice(firstDark).includes(true);
  });
  check("B11 lights in reading order", prefix);

  await page.close();
}

/* ---------- B7 printed output arrives progressively ---------------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(INTRO_DONE);
  await page.goto(`${BASE}/help`, { waitUntil: "networkidle" });

  const early = await page.$$eval('[data-printed="true"]', (els) => els.length);
  await page.waitForTimeout(1400);
  const late = await page.$$eval('[data-printed="true"]', (els) => els.length);
  const total = await page.$$eval("[data-printed]", (els) => els.length);

  check("B7 output starts unprinted", early < total, `${early} of ${total} at first sample`);
  check("B7 output finishes printed", late === total, `${late} of ${total}`);

  /* Only transform and opacity are declared on the transition. */
  const props = await page.$eval(".printed", (el) =>
    getComputedStyle(el).transitionProperty.split(",").map((s) => s.trim())
  );
  check(
    "B7 only transform and opacity transition",
    props.every((p) => ["opacity", "transform"].includes(p)),
    props.join(", ")
  );

  await page.close();
}

/* ---------- typed text is actually typed ---------------------------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(INTRO_DONE);
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });

  const first = (await page.locator("h1").textContent()).trim().length;
  await page.waitForTimeout(700);
  const middle = (await page.locator("h1").textContent()).trim().length;
  await page.waitForTimeout(2000);
  const end = (await page.locator("h1").textContent()).trim().length;

  check("the headline types in", first < middle && middle <= end, `${first} -> ${middle} -> ${end}`);
  check("the caret leaves when typing is done", (await page.locator("h1 .type-caret").count()) === 0);

  /* The command bar types the command rather than pasting it. */
  await page.locator("#shell-input").fill("stack");
  await page.locator("#shell-input").press("Enter");
  await page.waitForURL("**/stack");
  const barEarly = await page.evaluate(
    () => document.getElementById("command-bar").textContent.length
  );
  await page.waitForTimeout(600);
  const barLate = await page.evaluate(
    () => document.getElementById("command-bar").textContent.length
  );
  check("the command types into the bar", barEarly < barLate, `${barEarly} -> ${barLate}`);

  await page.close();
}

/* ---------- B7 reduced motion -------------------------------------------- */
{
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.addInitScript(INTRO_DONE);

  await page.goto(`${BASE}/about`, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);

  const allLit = await page.$$eval("[data-lit]", (els) =>
    els.every((e) => e.dataset.lit === "true")
  );
  check("B7 reduced motion lights every word at once", allLit);

  const allPrinted = await page.$$eval("[data-printed]", (els) =>
    els.every((e) => e.dataset.printed === "true")
  );
  check("B7 reduced motion prints every line at once", allPrinted);

  const noShift = await page.$$eval(".printed", (els) =>
    els.every((e) => {
      const t = getComputedStyle(e).transform;
      return t === "none" || t === "matrix(1, 0, 0, 1, 0, 0)";
    })
  );
  check("B7 reduced motion removes the movement", noShift);

  /* B4: no background on the page is a gradient. The screen effect that used
     to be the one exception is gone, so this is now enforceable. */
  const gradients = await page.$$eval("body *", (els) =>
    els
      .filter((el) => {
        /* B5 allows exactly one: the white to grey on hero heading text,
           which is clipped to the glyphs and is not a background anyone
           sees as a background. */
        if (el.classList.contains("hero-gradient-text")) return false;
        for (const pseudo of [null, "::before", "::after"]) {
          const image = getComputedStyle(el, pseudo).backgroundImage;
          if (image && image !== "none" && image.includes("gradient")) return true;
        }
        return false;
      })
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]}`)
  );
  check(
    "B4 no background gradients outside the hero heading",
    gradients.length === 0,
    gradients.slice(0, 3).join(", ")
  );

  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  const headline = (await page.locator("h1").textContent()).trim();
  check(
    "B7 reduced motion shows the headline whole",
    headline === HEADLINE,
    headline
  );

  /* The command must not fly across the screen when movement is unwanted.
     It simply appears in the bar. */
  await page.locator("#shell-input").fill("work");
  await page.locator("#shell-input").press("Enter");
  await page.waitForTimeout(140);
  const ghosts = await page.locator("[data-ghost]").count();
  check("B7 reduced motion skips the flight", ghosts === 0, `${ghosts} in flight`);
  await page.waitForURL("**/work");
  check(
    "B7 reduced motion still runs the command",
    (await page.locator("#command-bar").textContent()).includes("work")
  );

  /* The diagram, the repaint and the tree cursor all resolve to their
     finished state rather than being left mid sequence. */
  await page.goto(`${BASE}/projects/distributed-workflow-engine`, { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const stillStages = await page.$$eval(".arch-node", (els) =>
    els.map((e) => ({
      opacity: Number(getComputedStyle(e).opacity),
      transform: getComputedStyle(e).transform,
    }))
  );
  check(
    "B7 reduced motion shows the pipeline whole",
    stillStages.length > 0 &&
      stillStages.every((s) => s.opacity === 1 && s.transform === "none"),
    `${stillStages.length} nodes`
  );

  /* The pulse is the only thing in the diagram that travels, so under
     reduced motion it must not be drawn at all rather than merely sped up. */
  const travelling = await page.$$eval(".arch-comet", (els) =>
    els.filter((e) => getComputedStyle(e).display !== "none").length
  );
  check("B7 reduced motion draws no travelling pulse", travelling === 0, `${travelling} visible`);

  await context.close();
}

/* ---------- the pipeline runs, the screen repaints, the cursor travels ----
   None of this shows up in a screenshot: a still frame of the diagram looks
   the same whether the stages arrived in order or all at once. Each one is
   sampled while it is happening instead.
   -------------------------------------------------------------------------- */
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.addInitScript(INTRO_DONE);
  await page.goto(`${BASE}/projects/space-striker`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1800);

  /* Driven from the input, because that is how someone reaches the next case
     study, and because an in page move is the only way to catch the mount. */
  const run = (text) =>
    page.evaluate((command) => {
      const input = document.querySelector("#shell-input");
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        "value"
      ).set;
      setter.call(input, command);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    }, text);

  await run("open 01");
  const timeline = await page.evaluate(async () => {
    const out = [];
    /* The walk is a 420ms lead-in plus 820ms a stage, so five stages take
       about 4.5 seconds. Sampling for only two of them used to catch the
       diagram half drawn and report it as a failure to finish. */
    for (let i = 0; i < 40; i += 1) {
      await new Promise((r) => setTimeout(r, 140));
      const wipe = document.querySelector(".screen-wipe");
      out.push({
        /* Counting nodes rather than stages: a stage that fans out lights
           all of its boxes at once, so the count climbs in steps of more
           than one and the sequence is still monotonic. */
        lit: [...document.querySelectorAll(".arch-node")].filter(
          (e) => Number(getComputedStyle(e).opacity) > 0.9
        ).length,
        covering: wipe
          ? new DOMMatrix(getComputedStyle(wipe).transform).m22 > 0.05
          : false,
      });
    }
    return out;
  });

  const lit = timeline.map((s) => s.lit);
  const total = Math.max(...lit);
  /* Counting partly lit samples, not just the first and last. A diagram
     that jumps straight from none to all still starts at 0 and ends at
     total, so "the first sample is not finished" proves nothing: what
     makes it a walk is being caught part way through, more than once. */
  const partway = new Set(lit.filter((n) => n > 0 && n < total));
  check(
    "the pipeline walks stage by stage",
    total > 1 &&
      lit.at(-1) === total &&
      lit.every((n, i) => i === 0 || n >= lit[i - 1]) &&
      partway.size >= Math.min(2, total - 1),
    `${lit.join(" -> ")}, caught at ${[...partway].join("/") || "no"} stages lit`
  );

  check(
    "the screen repaints between results",
    timeline.some((s) => s.covering) && !timeline.at(-1).covering,
    `covered for ${timeline.filter((s) => s.covering).length} of ${timeline.length} samples`
  );

  /* The tree cursor is one element moved to the row you picked. If it were
     still a marker per row it would arrive without passing through
     anything in between, so the check is that it has intermediate
     positions at all. */
  await page.goto(`${BASE}/work`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  const travel = await page.evaluate(async () => {
    const at = () =>
      new DOMMatrix(
        getComputedStyle(document.querySelector("[data-tree-cursor]")).transform
      ).m42;
    const from = at();
    document.querySelectorAll('nav[aria-label="Project files"] button')[4].click();
    const seen = [];
    for (let i = 0; i < 8; i += 1) {
      await new Promise((r) => setTimeout(r, 60));
      seen.push(Math.round(at()));
    }
    return { from: Math.round(from), seen };
  });
  const landed = travel.seen.at(-1);
  check(
    "the tree cursor travels to the row",
    landed !== travel.from &&
      travel.seen.some((y) => y !== travel.from && y !== landed),
    `${travel.from} -> ${travel.seen.join(" -> ")}`
  );

  await page.close();
}

await browser.close();

const GREEN = "\x1b[32m", RED = "\x1b[31m", DIM = "\x1b[2m", OFF = "\x1b[0m";
let failed = 0;
for (const r of results) {
  if (r.pass) console.log(`  ${GREEN}ok${OFF}   ${r.name}${r.detail ? ` ${DIM}(${r.detail})${OFF}` : ""}`);
  else {
    failed++;
    console.log(`  ${RED}FAIL${OFF} ${r.name}${r.detail ? ` ${DIM}(${r.detail})${OFF}` : ""}`);
  }
}
console.log(
  failed === 0
    ? `\n${GREEN}PASS${OFF} ${results.length} behaviour checks\n`
    : `\n${RED}${failed} of ${results.length} behaviour checks failed${OFF}\n`
);
process.exit(failed === 0 ? 0 : 1);
