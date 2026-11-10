import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { useStagger, useCounter, stagger } from "../hooks/useTyped";
import { buildStackRows, summarise, SORTS, STATE_CODE } from "../lib/stack";
import { projects, current, education } from "../data/site";
import github from "../data/github.json";

/* ===========================================================================
   STACK  "/stack"

   htop, as closely as a web page can hold it.

   The old view was a wall of chips, and said so in its own comment: nothing
   in a chip says how much of it someone has actually written. This prints a
   process table instead, where every row has to name where it came from.

   It is built the way terminal output is built, out of characters rather
   than boxes: fixed column widths reached with padEnd, bars drawn with the
   pipe character, and the whole panel inside one horizontal scroller. That
   is also why it needs no responsive layout. A terminal does not reflow at
   390px, it scrolls sideways, and the Line component in Printout already
   handles narrow screens the same way.

   The meters are what GitHub counts, which is bytes. The table is what the
   work is built on, which is projects and a day job. Those disagree, and
   the note between them is the point.
   =========================================================================== */

/* Column widths, in characters. The header, the rows and the dividers all
   read from this, so a column cannot drift out of alignment with its own
   heading. COMMAND takes the remainder, as it does in htop. */
const COL = { pid: 5, user: 8, state: 2, proj: 5, group: 10, where: 20 };

/* htop's meter: a label, then a bracket holding a bar and, inside the same
   bracket, the figure right aligned over the end of it. */
const BAR = 40;
const PCT = 7;

const pad = (text, width) => String(text).padEnd(width);
const padStart = (text, width) => String(text).padStart(width);

function Meter({ label, share, caption, index, lit, tone = "text-accent" }) {
  /* useCounter animates the number and hands it back inside the string it
     was given, so the bar is driven by the same value the reader sees. */
  const shown = useCounter(String(share), { duration: 760, delay: 200 + index * 80 });
  const value = Number.parseFloat(shown) || 0;
  /* The fill is measured across the whole bracket, not across the part left
     over after the figure. htop draws the bar the full width and prints the
     number over its right hand end, so a meter at half reads as half. */
  const filled = Math.max(0, Math.min(BAR - PCT, Math.round((BAR * value) / 100)));

  return (
    <span className="block">
      <span className="text-ink-dim">{padStart(label, 11)}</span>
      <span className="text-ink-dim">[</span>
      <span className={tone}>{"|".repeat(filled)}</span>
      <span className="text-ink-dim">{" ".repeat(BAR - PCT - filled)}</span>
      <span className="text-ink">{padStart(caption ?? `${shown}%`, PCT)}</span>
      <span className="text-ink-dim">]</span>
    </span>
  );
}

function Row({ row, index, lit }) {
  const whereParts = [
    ...row.projectIds,
    ...(row.dayJob ? ["PTC"] : []),
    ...(row.contests ? ["contests"] : []),
  ];
  const whereText = whereParts.join(" ");

  return (
    <span
      {...stagger(index, lit)}
      className={`${stagger(index, lit).className} group block hover:bg-surface-2`}
    >
      <span className="text-ink-dim">{padStart(row.pid, COL.pid)}</span>
      {/* USER is always harish and GROUP repeats what COMMAND already tells
          a reader. Both earn their place on a wide screen, where htop would
          show them, and both are dropped on a phone so the technology names
          are on screen rather than two swipes to the right. */}
      <span className="hidden text-ink-dim sm:inline"> {pad("harish", COL.user)}</span>
      <span className="sm:hidden"> </span>
      <span className={row.state === "running" ? "text-good" : "text-ink-muted"}>
        {pad(STATE_CODE[row.state], COL.state)}
      </span>
      <span className="text-ink-muted">{padStart(row.projectIds.length || "-", 2)}</span>
      <span className="text-ink-dim">{" ".repeat(COL.proj - 2)}</span>
      <span className="hidden text-ink-dim sm:inline">{pad(row.group, COL.group)}</span>

      {/* The ids link to the case study, so a claim on this page is one click
          from the thing behind it. The run is padded to the column width by
          hand, because a link cannot carry the trailing spaces itself. */}
      <span>
        {row.projectIds.map((id, i) => {
          const project = projects.find((p) => p.id === id);
          return (
            <span key={id}>
              {i > 0 ? <span className="text-ink-dim"> </span> : null}
              <Link
                to={`/projects/${project.slug}`}
                title={project.name}
                className="text-ink-muted hover:text-accent hover:underline"
              >
                {id}
              </Link>
            </span>
          );
        })}
        {row.dayJob ? (
          <span className="text-good">{row.projectIds.length ? " PTC" : "PTC"}</span>
        ) : null}
        {row.contests ? (
          <span className="text-ink-dim">
            {row.projectIds.length || row.dayJob ? " contests" : "contests"}
          </span>
        ) : null}
        <span>{" ".repeat(Math.max(1, COL.where - whereText.length))}</span>
      </span>

      <span className="text-ink">{row.name.toLowerCase()}</span>
    </span>
  );
}

/* Keyed on the sort by the parent, so re-sorting remounts this and the table
   prints itself again. A redraw on re-sort is what the screen this imitates
   actually does. */
function ProcessTable({ rows }) {
  const lit = useStagger(rows.length, { step: 18, delay: 160, cap: 20 });

  return (
    <span className="block">
      {rows.map((row, i) => (
        <Row key={row.name} row={row} index={i} lit={lit} />
      ))}
    </span>
  );
}

/* The function bar. In htop it is chrome, and most of it is chrome here too,
   but the two keys that have a meaning on a page do the thing they name. */
function FnKey({ n, label, onClick, to }) {
  const body = (
    <>
      <span className="text-ink-dim">{`F${n}`}</span>
      <span className="bg-accent text-canvas">{label}</span>
      <span> </span>
    </>
  );

  if (to) {
    return (
      <Link to={to} className="hover:opacity-80">
        {body}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="hover:opacity-80">
        {body}
      </button>
    );
  }
  return <span>{body}</span>;
}

export default function StackView() {
  const [sort, setSort] = useState("proj");
  const rows = useMemo(() => buildStackRows(), []);
  const totals = useMemo(() => summarise(rows), [rows]);
  const sorted = useMemo(() => [...rows].sort(SORTS[sort].compare), [rows, sort]);

  const meterLit = useStagger(github.languages.length + 2, { step: 80, delay: 200 });
  const order = ["proj", "tech", "group", "state"];
  const cycleSort = () => setSort(order[(order.indexOf(sort) + 1) % order.length]);

  const years = Math.floor(
    (Date.now() - new Date(`${education.started}-01`).getTime()) / 31557600000
  );

  return (
    <>
      <Seo
        title="stack"
        description="Go, C++, TypeScript and Bash. gRPC, Protocol Buffers, buf, Gin and WebSockets. PostgreSQL, Redis, BullMQ, Prisma and Supabase. Docker, GitHub Actions, GitLab CI/CD, Playwright and Allure."
        path="/stack"
      />

      <View title="stack — languages and tools" className="flex flex-col gap-300">
        {/* One scroller around the whole screen. Everything inside is
            character aligned, so it must never wrap. */}
        <div className="term-scroll overflow-x-auto whitespace-pre rounded-lg border border-line bg-surface px-200 py-200 font-mono caption-5 leading-[1.15rem]">
          {/* ---------- meters ---------- */}
          {github.languages.map((language, i) => (
            <Meter
              key={language.name}
              label={language.name}
              share={language.share}
              index={i}
              lit={meterLit}
            />
          ))}

          <Meter
            label="Shipped"
            share={Math.round((totals.shipped / totals.total) * 100)}
            caption={`${totals.shipped}/${totals.total}`}
            index={github.languages.length}
            lit={meterLit}
            tone="text-accent"
          />
          <Meter
            label="Running"
            share={Math.round((totals.running / totals.total) * 100)}
            caption={`${totals.running}/${totals.total}`}
            index={github.languages.length + 1}
            lit={meterLit}
            tone="text-accent"
          />

          <span className="block text-ink-dim">
            {`${padStart("Tasks:", 11)} ${totals.total}, ${totals.running} running`}
          </span>
          <span className="block text-ink-dim">
            {`${padStart("Load average:", 11)} ${projects.length} projects, ${github.publicRepos} repos`}
          </span>
          <span className="block text-ink-dim">
            {`${padStart("Uptime:", 11)} ${years} years writing code`}
          </span>

          <span className="block">&nbsp;</span>

          {/* ---------- the header band ---------- */}
          <span className="block bg-accent text-canvas">
            <span>{padStart("PID", COL.pid)}</span>
            <span className="hidden sm:inline"> {pad("USER", COL.user)}</span>
            <span className="sm:hidden"> </span>
            <button
              type="button"
              onClick={() => setSort("state")}
              className={sort === "state" ? "underline" : ""}
            >
              {pad("S", COL.state)}
            </button>
            <button
              type="button"
              onClick={() => setSort("proj")}
              className={sort === "proj" ? "underline" : ""}
            >
              {pad("PRJ", COL.proj)}
            </button>
            <button
              type="button"
              onClick={() => setSort("group")}
              className={"hidden sm:inline " + (sort === "group" ? "underline" : "")}
            >
              {pad("GROUP", COL.group)}
            </button>
            <span>{pad("WHERE", COL.where)}</span>
            <button
              type="button"
              onClick={() => setSort("tech")}
              className={sort === "tech" ? "underline" : ""}
            >
              COMMAND
            </button>
          </span>

          <ProcessTable key={sort} rows={sorted} />

          <span className="block">&nbsp;</span>

          {/* ---------- the function bar ---------- */}
          <span className="block">
            <FnKey n={1} label="Help " to="/help" />
            <FnKey n={2} label="Setup " to="/about" />
            <FnKey n={3} label="Search " to="/work" />
            <FnKey n={6} label="SortBy " onClick={cycleSort} />
            <FnKey n={9} label="Hire " to="/contact" />
            <FnKey n={10} label="Quit " to="/" />
          </span>
        </div>

        {/* ---------- the notes ---------- */}
        <Printout start={1} step={70} delay={420}>
          <Line tone="dim">
            {`S: R running at ${current.org} now. S shipped, a project here is built on it.`}
          </Line>
          <Line tone="dim">
            Every row is backed by a project, the internship, or the contests.
            Nothing is listed because it was once installed.
          </Line>
          <Line tone="dim">
            Bytes flatter the front end: a React app is more characters than a
            Go service doing more work, which is why the table counts where
            something is used instead.
          </Line>
          <Blank />
          <Line tone="dim">
            {"What I am learning next is on "}
            <Link
              to="/now"
              className="text-accent underline decoration-line-strong underline-offset-4"
            >
              now
            </Link>
            .
          </Line>
        </Printout>
      </View>
    </>
  );
}
