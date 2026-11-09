import { skills, projects, stackEvidence } from "../data/site";

/* ===========================================================================
   STACK ROWS

   Turns the skills list into something a process table can print: one row
   per technology, carrying where it is actually used.

   Nothing here is scored or weighted. `projects` is a count of the project
   stacks that name it, and the sort is that count, then the day job, then
   the group. There is no composite number deciding that Go is worth 38% of
   anything, because no such number exists and inventing one would make the
   most legible part of the page the least true.
   =========================================================================== */

const canonical = (name) => stackEvidence.alias[name] || name;

/* A process table wants one word per column. The group names read well as
   headings on their own, but "Tooling and infrastructure" wraps to two lines
   in a 120px column and makes every row a different height. */
const SHORT_GROUP = {
  Languages: "language",
  "Backend and services": "backend",
  "Data and storage": "data",
  "Tooling and infrastructure": "tooling",
  "Testing and AI tooling": "testing",
  Frontend: "frontend",
  "CS fundamentals": "cs",
};

/* STATE, in the register of a process table, and meaning exactly one thing:

     running   PTC is using it this month
     shipped   at least one project on this site is built on it
     idle      known, with nothing on this site standing behind it

   idle is not a weakness. It is the row saying so rather than leaving a
   reader to assume an even spread across the whole list. */
function stateOf({ dayJob, projectIds, contests }) {
  if (dayJob) return "running";
  if (projectIds.length || contests) return "shipped";
  return "idle";
}

/* htop prints state as one letter, and the legend under the table spells it
   out. With the trimmed skills list nothing is idle, because the list was
   cut to things that have something behind them: I stays here so that a
   technology added without evidence shows up as one rather than quietly
   passing as shipped. */
export const STATE_CODE = { running: "R", shipped: "S", idle: "I" };

/* The default order, and the order the pid column is numbered in. Defined
   once because it is used twice: assigning pids and sorting the view. When
   those two drifted apart the table opened on 001, 005, 002, which is the
   sort of detail that makes a reader stop trusting the rest of the page.

   Most used first, so the eye lands on what this person actually builds with
   and the long tail falls quietly to the bottom. The day job outranks a one
   project appearance because it is the work happening now.

   Ties break on the order of the skills list itself, which runs languages
   first and tooling later. Alphabetical put Docker above Go at three
   projects each: a true count, arranged to say something the rest of the
   site does not. Group order is the author's own, and is at least a stated
   reason rather than an accident of spelling. */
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

/* Sort modes a reader can pick, the way F6 does in htop. The pid assigned
   above does not move with them: a process keeps its id while the view is
   re-sorted, which is both what htop does and what makes it obvious that
   the table has been reordered rather than refiltered. */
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
