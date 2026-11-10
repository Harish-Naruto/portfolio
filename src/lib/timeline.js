import { education, experience } from "../data/site";

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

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
      role: education.location,
      period: education.period,
      started: education.started,
      summary: `${education.location} · ${education.period}`,
      tasks: [],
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

  const longest = Math.max(...measured.map((e) => e.months), 1);

  return measured.map((entry) => ({
    ...entry,
    share: entry.months / longest,
  }));
}
