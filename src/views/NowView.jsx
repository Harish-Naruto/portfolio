import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { current, learning, person } from "../data/site";

/* ---------------------------------------------------------------------------
   NOW  "/now"

   A portfolio states what someone has done. This states what they are doing,
   which is the thing a stranger actually wants before a first call and the
   thing every site leaves out.

   Everything here carries a date, because "currently" without one is a claim
   that was true once. The internship is industry work in a different register
   from the projects, so it is given its own page rather than quietly filed
   under experience and hoped not to clash.
   --------------------------------------------------------------------------- */
export default function NowView() {
  /* The gutter runs once down the whole view, so each block has to know how
     many lines came before it. Derived rather than counted by hand: adding a
     bullet upstairs used to collide two numbers down here. */
  const HEADER_LINES = 4;
  const bulletsStart = HEADER_LINES + 1;
  const closingStart = bulletsStart + current.bullets.length;

  return (
    <>
      <Seo
        title="now"
        description={`What Harish Narote is working on: ${current.title} at ${current.org} since ${current.since}, and reading into distributed systems, idempotency and Go.`}
        path="/now"
      />

      <View className="flex flex-col gap-500">
        {/* ---------- the current role ---------- */}
        <Printout className="gap-0">
          <Line tone="head">{`${current.org} · ${current.title}`}</Line>
          <Line tone="dim">{`since ${current.since}`}</Line>
          <Blank />
          <Line tone="bright">{current.summary}</Line>
        </Printout>

        <Printout start={bulletsStart} step={60} delay={300} className="gap-0">
          {current.bullets.map((bullet) => (
            <p key={bullet} className="m-0 flex gap-100 py-25 font-mono body-6">
              <span className="shrink-0 text-accent" aria-hidden="true">
                →
              </span>
              <span className="text-ink-muted">{bullet}</span>
            </p>
          ))}
        </Printout>

        {/* ---------- what is being read into ---------- */}
        <section aria-labelledby="learning-heading" className="flex flex-col gap-200">
          <h2
            id="learning-heading"
            className="m-0 font-mono caption-4 uppercase tracking-[0.14em] text-ink-dim"
          >
            Reading into, outside work
          </h2>
          <ul className="m-0 grid list-none grid-cols-1 gap-200 p-0 md:grid-cols-2">
            {learning.map((item) => (
              <li
                key={item.title}
                className="flex flex-col gap-50 rounded-xl border border-line bg-surface px-200 py-200"
              >
                <h3 className="m-0 title-3 font-mono text-accent">{item.title}</h3>
                <p className="m-0 body-6 text-ink-muted">{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <Printout start={closingStart} delay={500} className="gap-0">
          <Blank />
          <Line tone="dim">
            {`${person.availability} `}
            {"The projects are under "}
            <Link
              to="/work"
              className="text-accent underline decoration-line-strong underline-offset-4"
            >
              work
            </Link>
            {", and "}
            <Link
              to="/contact"
              className="text-accent underline decoration-line-strong underline-offset-4"
            >
              contact
            </Link>
            {" reaches me."}
          </Line>
        </Printout>
      </View>
    </>
  );
}
