/* ---------------------------------------------------------------------------
   Design system audit.
   Mechanically checks the rules in skills/SKILL.md that can be checked
   mechanically, so "follows the skill" is a test result and not a claim.
   Run: node scripts/audit.mjs
   --------------------------------------------------------------------------- */

import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, dirname, extname, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const notes = [];

const fail = (rule, where, detail) => failures.push({ rule, where, detail });

/* ---------- collect source files ---------- */
function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist" || entry.startsWith(".")) continue;
    const full = resolve(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if ([".jsx", ".js", ".css", ".html"].includes(extname(full))) out.push(full);
  }
  return out;
}

const files = walk(resolve(root, "src"))
  .concat([resolve(root, "index.html")]);

/* ---------- B2 spacing ---------- */
const SPACING = new Set(["0", "25", "50", "75", "100", "200", "300", "400", "500", "600", "700", "800", "900"]);
const SPACING_PROPS = "p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y";
const spacingRe = new RegExp(`\\b(?:${SPACING_PROPS})-(\\d+(?:\\.\\d+)?)\\b`, "g");

/* ---------- B1 fonts and weights ---------- */
const BANNED_FONTS = ["Inter", "Roboto", "Arial", "Open Sans", "Helvetica"];
const BANNED_CLASSES = [
  ["font-black", "B1 ultra bold weights are capped at semibold or bold"],
  ["font-extrabold", "B1 ultra bold weights are capped at semibold or bold"],
  ["italic", "B1 never use italics"],
  ["bg-gradient-", "B4 backgrounds are flat, never gradients"],
  ["bg-linear-", "B4 backgrounds are flat, never gradients"],
  ["ease-in-out", "B7 never ship a browser default curve"],
  ["ease-linear", "B7 never ship a browser default curve"],
];

/* ---------- B6 icons ---------- */
const BANNED_ICONS = ["material-icons", "material-symbols", "@mui/icons"];

/* Comments describe the rules, so scanning them produces false positives.
   Blank them out while preserving line numbers. */
function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => {
      const t = line.trimStart();
      if (t.startsWith("//") || t.startsWith("*")) return "";
      return line;
    })
    .join("\n");
}

for (const file of files) {
  const src = stripComments(readFileSync(file, "utf8"));
  const where = relative(root, file);

  // index.css legitimately declares the gradient used for hero text (B5).
  const isTokenFile = where.endsWith("index.css");

  let m;
  spacingRe.lastIndex = 0;
  while ((m = spacingRe.exec(src))) {
    if (!SPACING.has(m[1])) {
      const line = src.slice(0, m.index).split("\n").length;
      fail("B2 spacing", `${where}:${line}`, `"${m[0]}" is not a spacing token`);
    }
  }

  for (const font of BANNED_FONTS) {
    if (new RegExp(`["'\\s]${font}["',]`).test(src)) {
      fail("B1 fonts", where, `banned typeface "${font}"`);
    }
  }

  for (const [needle, why] of BANNED_CLASSES) {
    if (needle.startsWith("bg-") && isTokenFile) continue;
    const idx = src.indexOf(needle);
    if (idx !== -1) {
      const line = src.slice(0, idx).split("\n").length;
      fail("B1/B4/B7", `${where}:${line}`, `${needle}: ${why}`);
    }
  }

  for (const icon of BANNED_ICONS) {
    if (src.toLowerCase().includes(icon)) fail("B6 icons", where, `banned icon set "${icon}"`);
  }

  // B1 arbitrary font sizes must not bypass the scale.
  const arb = src.match(/text-\[\d+(?:px|rem|em)\]/g);
  if (arb) fail("B1 type scale", where, `arbitrary font size ${arb.join(", ")}`);

  // B7 only transform and opacity may be animated.
  const badAnim = src.match(/transition-\[(?:[^\]]*\b(?:width|height|top|left)\b[^\]]*)\]/g);
  if (badAnim) fail("B7 motion", where, `animates layout property: ${badAnim.join(", ")}`);
}

/* ---------- B8 copy rules, checked against the content source ---------- */
const site = await import(pathToFileURL(resolve(root, "src/data/site.js")).href);

const BANNED_WORDS = [
  "revolutionize", "revolutionise", "supercharge", "cutting edge", "cutting-edge",
  "effortless", "transform your workflow", "take it to the next level",
  "harness the power", "world class", "world-class", "seamless", "leverage",
];

/* Prose fields only. Slugs, URLs and stack labels legitimately contain hyphens. */
const prose = [];
const pushProse = (value, path) => {
  if (typeof value === "string") prose.push([path, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => pushProse(v, `${path}[${i}]`));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      /* Identifiers, URLs and asset paths. Hyphens are legal in all of them,
         and none of them is copy a reader ever sees as a sentence. */
      if (["repo", "clientRepo", "demo", "shot", "url", "href", "slug", "diagram",
           "github", "linkedin", "codechef", "host",
           "resumePdf", "leetcode", "leetcodeUser", "email", "githubUser", "handle", "accent",
           "icon", "project", "stack", "items", "phone"].includes(k)) continue;
      pushProse(v, `${path}.${k}`);
    }
  }
};

/* Every export carrying prose. `current` and `learning` are listed because
   the `now` view is as much copy as any other page, and an unlinted export
   is the one that eventually ships a hyphen or a stale placeholder. */
for (const key of ["hero", "tagline", "current", "learning", "method", "projects",
                   "experience", "education", "faq", "seo", "stats", "person"]) {
  pushProse(site[key], key);
}

for (const [path, text] of prose) {
  if (/^\{\{.*\}\}$/.test(text)) {
    notes.push(`${path} is an unfilled placeholder: ${text}`);
    continue;
  }
  // B1 no hyphens inside copy.
  const hyphen = text.match(/[a-z]-[a-z]/i);
  if (hyphen) fail("B1 copy", path, `hyphen inside copy near "${hyphen[0]}"`);

  const lower = text.toLowerCase();
  for (const word of BANNED_WORDS) {
    if (lower.includes(word)) fail("B8 filler", path, `banned phrase "${word}"`);
  }
}

/* ---------- B11 tagline reveal is present and at least two lines ---------- */
if (!Array.isArray(site.tagline) || site.tagline.length < 2) {
  fail("B11", "src/data/site.js", "tagline reveal needs a minimum of two lines");
}

/* ---------- report ---------- */
const GREEN = "\x1b[32m", RED = "\x1b[31m", DIM = "\x1b[2m", YEL = "\x1b[33m", OFF = "\x1b[0m";

if (notes.length) {
  console.log(`\n${YEL}Placeholders awaiting real values (${notes.length})${OFF}`);
  notes.forEach((n) => console.log(`  ${DIM}-${OFF} ${n}`));
}

if (failures.length === 0) {
  console.log(`\n${GREEN}PASS${OFF} design system audit: ${files.length} files, no violations.\n`);
  process.exit(0);
}

console.log(`\n${RED}FAIL${OFF} design system audit: ${failures.length} violation(s)\n`);
for (const f of failures) {
  console.log(`  ${RED}x${OFF} [${f.rule}] ${f.where}`);
  console.log(`    ${DIM}${f.detail}${OFF}`);
}
console.log("");
process.exit(1);
