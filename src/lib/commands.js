/* ===========================================================================
   THE COMMAND REGISTRY

   The terminal is the navigation, so a command resolves to a route and the
   router renders the view. That keeps every destination shareable as a URL
   and reachable by typing, with one source of truth for both.

   Pure functions only. No DOM, no React.
   =========================================================================== */

import { projects, person, isUnset } from "../data/site";

export const COMMANDS = [
  { name: "help", usage: "help", blurb: "list every command", path: "/help" },
  { name: "about", usage: "about", blurb: "who I am, in six lines", path: "/about" },
  { name: "work", usage: "work", blurb: "every project, newest first", path: "/work" },
  { name: "open", usage: "open <id>", blurb: "read one project in full", path: null },
  { name: "stack", usage: "stack", blurb: "languages, tools, things I reach for", path: "/stack" },
  { name: "timeline", usage: "timeline", blurb: "study and club work", path: "/timeline" },
  { name: "faq", usage: "faq", blurb: "what people ask before a first call", path: "/faq" },
  { name: "contact", usage: "contact", blurb: "how to reach me", path: "/contact" },
  { name: "resume", usage: "resume", blurb: "the CV, and where it lives", path: "/resume" },
  { name: "guide", usage: "guide", blurb: "how to get around in here", path: null },
  { name: "theme", usage: "theme", blurb: "cycle the accent colour", path: null },
  { name: "crt", usage: "crt", blurb: "turn the screen effect off", path: null },
  { name: "clear", usage: "clear", blurb: "back to the start", path: "/" },
];

export const COMMAND_NAMES = COMMANDS.map((c) => c.name);

/* Shown under the input. Ordered the way a stranger would want them, not
   alphabetically. */
export const SUGGESTED = [
  "help",
  "about",
  "work",
  "open 01",
  "stack",
  "timeline",
  "faq",
  "contact",
  "theme",
];

const ALIASES = {
  ls: "work",
  dir: "work",
  projects: "work",
  repos: "work",
  whoami: "about",
  me: "about",
  bio: "about",
  skills: "stack",
  tools: "stack",
  tech: "stack",
  cv: "resume",
  experience: "timeline",
  education: "timeline",
  email: "contact",
  reach: "contact",
  man: "help",
  h: "help",
  /* The guide is what someone typing a bare question mark actually wants:
     how do I move around in here, not a list of every command. */
  "?": "guide",
  tutorial: "guide",
  intro: "guide",
  scanlines: "crt",
  questions: "faq",
  ask: "faq",
  home: "clear",
  cd: "clear",
  exit: "clear",
};

export function findProject(key) {
  if (!key) return null;
  const k = String(key).toLowerCase();
  return (
    projects.find((p) => p.id === k) ||
    projects.find((p) => p.slug === k) ||
    projects.find((p) => p.slug.includes(k)) ||
    projects.find((p) => p.name.toLowerCase().includes(k)) ||
    null
  );
}

/**
 * Turns typed text into something the shell can act on.
 * @returns {{kind: "route", to: string, command: string}
 *         | {kind: "action", action: string, command: string}
 *         | {kind: "error", message: string, hint: string}}
 */
export function resolveCommand(input) {
  const raw = String(input || "").trim();
  if (!raw) return { kind: "error", message: "", hint: "" };

  const lower = raw.toLowerCase();

  if (lower === "sudo hire-me" || lower === "sudo hire me") {
    return { kind: "route", to: "/contact", command: "sudo hire-me" };
  }

  const parts = lower.split(/\s+/);
  let name = parts[0];
  const arg = parts[1] || "";
  if (ALIASES[name]) name = ALIASES[name];

  if (name === "theme") return { kind: "action", action: "theme", command: "theme" };
  if (name === "crt") return { kind: "action", action: "crt", command: "crt" };
  if (name === "guide") return { kind: "action", action: "guide", command: "guide" };

  if (name === "open" || name === "cat") {
    if (!arg) {
      return {
        kind: "error",
        message: "open: which one?",
        hint: `ids ${projects.map((p) => p.id).join(" ")}`,
      };
    }
    const hit = findProject(arg);
    if (!hit) {
      return {
        kind: "error",
        message: `open: no project matching "${arg}"`,
        hint: `ids ${projects.map((p) => p.id).join(" ")}`,
      };
    }
    return { kind: "route", to: `/projects/${hit.slug}`, command: `open ${hit.id}` };
  }

  if (name === "resume" && isUnset(person.resumePdf)) {
    return { kind: "route", to: "/resume", command: "resume" };
  }

  if (name === "sudo") {
    return { kind: "error", message: "sudo: try sudo hire-me", hint: "" };
  }

  const match = COMMANDS.find((c) => c.name === name);
  if (match?.path) return { kind: "route", to: match.path, command: match.name };

  return {
    kind: "error",
    message: `command not found: ${parts[0]}`,
    hint: "try help",
  };
}

/* The reverse direction: a cold load on /work must show `work` in the bar. */
export function commandForPath(pathname) {
  if (pathname === "/" ) return "";
  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const hit = projects.find((p) => p.slug === projectMatch[1]);
    return hit ? `open ${hit.id}` : `open ${projectMatch[1]}`;
  }
  if (pathname === "/privacy") return "cat legal/privacy.txt";
  if (pathname === "/terms") return "cat legal/terms.txt";
  const match = COMMANDS.find((c) => c.path === pathname);
  if (match) return match.name;
  return `cat ${pathname}`;
}

/* Tab completion. Returns the completed draft, or null when ambiguous. */
export function complete(draft) {
  const d = String(draft || "").trim().toLowerCase();
  if (!d) return null;

  if (/^(open|cat)\s+\S*$/.test(d)) {
    const [, partial] = d.split(/\s+/);
    const hits = projects.filter((p) => p.id.startsWith(partial) || p.slug.startsWith(partial));
    return hits.length === 1 ? `open ${hits[0].id}` : null;
  }
  if (d.includes(" ")) return null;

  const matches = COMMAND_NAMES.filter((n) => n.startsWith(d));
  if (matches.length !== 1) return null;
  return matches[0] === "open" ? "open " : matches[0];
}
