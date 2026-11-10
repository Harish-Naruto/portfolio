import { projects, person, isUnset } from "../data/site";

export const COMMANDS = [
  { name: "help", usage: "help", blurb: "list every command", path: "/help" },
  { name: "about", usage: "about", blurb: "who I am, in six lines", path: "/about" },
  { name: "now", usage: "now", blurb: "the internship, and what I am reading", path: "/now" },
  { name: "work", usage: "work", blurb: "seven projects, the systems work first", path: "/work" },
  { name: "open", usage: "open <id>", blurb: "read one project in full", path: null },
  { name: "stack", usage: "stack", blurb: "languages, tools, things I reach for", path: "/stack" },
  { name: "timeline", usage: "timeline", blurb: "the degree, the internship, the club", path: "/timeline" },
  { name: "faq", usage: "faq", blurb: "what people ask before a first call", path: "/faq" },
  { name: "contact", usage: "contact", blurb: "how to reach me", path: "/contact" },
  { name: "resume", usage: "resume", blurb: "the CV, and where it lives", path: "/resume" },
  { name: "guide", usage: "guide", blurb: "how to get around in here", path: null },
  { name: "theme", usage: "theme", blurb: "cycle the accent colour", path: null },
  { name: "clear", usage: "clear", blurb: "back to the start", path: "/" },
];

export const COMMAND_NAMES = COMMANDS.map((c) => c.name);

export const SUGGESTED = [
  "work",
  "contact",
  "resume",
  "about",
  "now",
  "open 01",
  "stack",
  "timeline",
  "faq",
  "guide",
  "theme",
  "help",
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
  /* `now` is the page someone reaches for under several names, and all of
     them are things a person would actually type. */
  current: "now",
  today: "now",
  learning: "now",
  internship: "now",
  ptc: "now",
  email: "contact",
  reach: "contact",
  man: "help",
  h: "help",
  /* The guide is what someone typing a bare question mark actually wants:
     how do I move around in here, not a list of every command. */
  "?": "guide",
  tutorial: "guide",
  intro: "guide",
  questions: "faq",
  ask: "faq",
  home: "clear",
  cd: "clear",
  exit: "clear",

  neofetch: "about",
  fastfetch: "about",
  uname: "about",
  hostnamectl: "about",
  htop: "stack",
  btop: "stack",
  top: "stack",
  ps: "stack",
  pacman: "stack",
  yay: "stack",
  uptime: "now",
  journalctl: "timeline",
  dmesg: "timeline",
  hyprctl: "help",
  wmctrl: "help",
  xrandr: "theme",
  pywal: "theme",
  wal: "theme",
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

  if (name === "man") {
    if (!arg) return { kind: "route", to: "/help", command: "man" };
    if (arg === "intro" || arg === "guide") {
      return { kind: "action", action: "guide", command: "man intro" };
    }
    if (arg === "harish" || arg === "faq") {
      return { kind: "route", to: "/faq", command: "man harish" };
    }
    const topic = ALIASES[arg] || arg;
    const page = COMMANDS.find((c) => c.name === topic);
    if (page?.path) return { kind: "route", to: page.path, command: `man ${arg}` };
    return {
      kind: "error",
      message: `No manual entry for ${arg}`,
      hint: "try man intro",
    };
  }

  if (ALIASES[name]) name = ALIASES[name];

  if (name === "theme") return { kind: "action", action: "theme", command: "theme" };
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

export function announceForPath(pathname) {
  if (pathname === "/") return "Entry screen. Type a command, then press Enter.";

  const projectMatch = pathname.match(/^\/projects\/([^/]+)$/);
  if (projectMatch) {
    const hit = projects.find((p) => p.slug === projectMatch[1]);
    return hit ? `open ${hit.id}. ${hit.name}, case study.` : "Project not found.";
  }

  if (pathname === "/privacy") return "privacy. The privacy notice.";
  if (pathname === "/terms") return "terms. The terms of use.";

  const match = COMMANDS.find((c) => c.path === pathname);
  if (match) return `${match.name}. ${match.blurb}.`;

  return `${pathname} does not resolve. Type help for the commands that do.`;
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
