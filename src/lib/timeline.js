import { education, experience } from "../data/site";

/* ===========================================================================
   TIMELINE ENTRIES

   One list, newest first, covering the degree and both roles. The page used
   to print these as three blocks of prose, which hid the thing they have in
   common: none of them has ended. The degree has run since August 2023, the
   club since March 2025 and the internship since July 2026, so for the last
   few months all three have been running at once. A list stacked top to
   bottom reads as one after another. Both views below exist to say
   concurrent instead.
   =========================================================================== */

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/* A short hash, for the graph view. Decorative in the way a pid is
   decorative, and derived from the entry so it is the same on every render
   rather than a new number each time the page is drawn: a hash that changes
   while you are looking at it is a hash nobody believes. */
export function shortHash(seed) {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0").slice(0, 7);
}

const parse = (ym) => {
  const [y, m] = String(ym).split("-").map(Number);
  return { y, m: m || 1 };
};

export const label = (ym) => {
  const { y, m } = parse(ym);
  return `${MONTHS[m - 1]} ${y}`;
};

/* Whole months between a start and now. The uptime bars are drawn from
   this, so their lengths are a measurement rather than a layout choice:
   the degree's bar is long because it has been running for three years,
   not because it is first in the list. */
export function monthsSince(ym, now = new Date()) {
  const { y, m } = parse(ym);
  return Math.max(0, (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m));
}

/* The same figure, printed the way `systemctl` prints an uptime. Computed,
   so it is right in March without anyone editing it. */
export function since(ym, now = new Date()) {
  const months = monthsSince(ym, now);
  if (months < 1) return "this month";
  if (months < 12) return `${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return rest
    ? `${years}y ${rest}mo ago`
    : `${years} year${years === 1 ? "" : "s"} ago`;
}

export function buildTimeline() {
  const entries = [
    ...experience.map((job) => ({
      kind: "role",
      key: job.org,
      title: job.org,
      role: job.role,
      period: job.period,
      started: job.started,
      summary: job.summary,
      /* Short form only. The full bullets stay on `now`, where someone has
         already chosen to read about the job rather than scan a decade. */
      tasks: job.tasks || [],
      unit: job.unit,
      active: /present/i.test(job.period),
    })),
    {
      kind: "study",
      key: "degree",
      title: education.degree,
      /* The grade used to sit in both of these. It is deliberately not
         published any more, so the row carries where and when instead,
         which is what the rest of the timeline carries too. */
      role: education.location,
      period: education.period,
      started: education.started,
      summary: `${education.location} · ${education.period}`,
      tasks: [],
      /* A degree is not a service, it is the target the services are
         ordered after, which is the one piece of systemd vocabulary that
         happens to be literally true here. */
      unit: "degree.target",
      active: true,
    },
  ];

  entries.sort((a, b) => (a.started < b.started ? 1 : -1));

  const measured = entries.map((entry) => ({
    ...entry,
    hash: shortHash(`${entry.key}${entry.started}`),
    at: label(entry.started),
    ago: since(entry.started),
    months: monthsSince(entry.started),
  }));

  /* Every bar is drawn against the longest running unit rather than against
     a fixed span, so the set still reads correctly in 2028 when the degree
     has finished and something else is the longest thing here. */
  const longest = Math.max(...measured.map((e) => e.months), 1);

  return measured.map((entry) => ({
    ...entry,
    share: entry.months / longest,
  }));
}
