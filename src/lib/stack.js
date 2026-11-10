import { skills, projects, stackEvidence } from "../data/site";

const canonical = (name) => stackEvidence.alias[name] || name;

const SHORT_GROUP = {
  Languages: "language",
  "Backend and services": "backend",
  "Data and storage": "data",
  "Tooling and infrastructure": "tooling",
  "Testing and AI tooling": "testing",
  Frontend: "frontend",
  "CS fundamentals": "cs",
};

function stateOf({ dayJob, projectIds, contests }) {
  if (dayJob) return "running";
  if (projectIds.length || contests) return "shipped";
  return "idle";
}

export const STATE_CODE = { running: "R", shipped: "S", idle: "I" };

const byUse = (a, b) =>
  b.projectIds.length - a.projectIds.length ||
  Number(b.dayJob) - Number(a.dayJob) ||
  Number(b.contests) - Number(a.contests) ||
  a.groupIndex - b.groupIndex ||
  a.name.localeCompare(b.name);

export function buildStackRows() {
  /* Which projects name each technology. Built once from projects[].stack,
     so adding a project to the data updates this page with it. */
  const usage = new Map();
  for (const project of projects) {
    for (const item of project.stack) {
      const key = canonical(item);
      usage.set(key, [...(usage.get(key) || []), project.id]);
    }
  }

  const dayJob = new Set(stackEvidence.dayJob);
  const contests = new Set(stackEvidence.contests);

  const rows = skills.flatMap((group, groupIndex) =>
    group.items.map((name) => {
      const projectIds = usage.get(name) || [];
      const row = {
        name,
        group: SHORT_GROUP[group.group] || group.group,
        /* Position in the skills list, used only to break ties. */
        groupIndex,
        projectIds,
        dayJob: dayJob.has(name),
        contests: contests.has(name),
      };
      return { ...row, state: stateOf(row) };
    })
  );

  rows.sort(byUse);

  return rows.map((row, i) => ({ ...row, pid: String(i + 1).padStart(3, "0") }));
}

/* The counts the header prints. Derived rather than written down, so they
   cannot drift away from the table underneath them. */
export function summarise(rows) {
  return {
    total: rows.length,
    running: rows.filter((r) => r.state === "running").length,
    shipped: rows.filter((r) => r.state === "shipped").length,
    idle: rows.filter((r) => r.state === "idle").length,
    busiest: Math.max(...rows.map((r) => r.projectIds.length), 1),
  };
}

export const SORTS = {
  proj: { label: "PROJ", compare: byUse },
  tech: { label: "TECH", compare: (a, b) => a.name.localeCompare(b.name) },
  group: {
    label: "GROUP",
    compare: (a, b) =>
      a.groupIndex - b.groupIndex ||
      b.projectIds.length - a.projectIds.length ||
      a.name.localeCompare(b.name),
  },
  state: {
    label: "STATE",
    compare: (a, b) => {
      const rank = { running: 0, shipped: 1, idle: 2 };
      return rank[a.state] - rank[b.state] || a.name.localeCompare(b.name);
    },
  },
};
