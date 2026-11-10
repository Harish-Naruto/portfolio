import { useMemo } from "react";
import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { View } from "../components/Printout";
import { useStagger, stagger } from "../hooks/useTyped";
import { current, person } from "../data/site";
import { panes, session, readOn } from "../lib/now";

/* ===========================================================================
   NOW  "/now"

   A tmux session. Two panes, a status line, and nothing else.

   The page this replaced restated the internship at length, which
   `timeline` already covers, and carried no date at all. It is now the
   short forms only, side by side, with the one stamp that lets a reader
   check whether any of it is still true.

   The pane name sits in the top border rather than above it, which is
   where tmux puts it, and is the detail that makes two bordered boxes read
   as a session instead of as two cards.
   =========================================================================== */

function Pane({ pane, offset, lit }) {
  return (
    /* `group` so the label and the rows can answer to a hover anywhere on
       the pane. In tmux the active pane is the one with focus, so a pane
       lighting up under the pointer is the behaviour, not decoration. */
    /* Both panes start neutral. One of them used to be drawn accent from
       the first frame because tmux always has an active pane, but a pane
       that is lit before the pointer has been anywhere reads as a hover
       that got stuck, and it left nothing for an actual hover to say. The
       attached window is still named in the status line, which is a mark
       in text rather than a glow and cannot be mistaken for a state. */
    <section
      className={
        "group relative min-w-0 flex-1 border border-line bg-surface px-200 pb-200 pt-300 " +
        "transition-colors duration-300 ease-base hover:border-accent"
      }
    >
      {/* Sits on the border line, with the surface colour behind it so the
          rule is knocked out rather than drawn through the words. */}
      <p
        className={
          "absolute -top-[0.6rem] left-200 m-0 bg-surface px-75 text-ink-dim " +
          "transition-colors duration-300 ease-base group-hover:text-accent"
        }
      >
        {`${pane.id}: ${pane.name}`}
      </p>

      <div className="flex flex-col gap-200">
        {pane.groups.map((group) => (
          <div key={group.key} className="flex flex-col">
            <p className="m-0 text-ink">{group.head}</p>
            <p className="m-0 pb-75 text-ink-dim">{group.sub}</p>

            {group.items.map((item, i) => (
              /* Per row, so the thing under the pointer is the thing that
                 answers rather than the whole pane lighting at once. The
                 marker steps right the way a cursor does; the text it
                 belongs to comes up a shade with it. */
              <div
                key={item}
                {...stagger(offset + i, lit)}
                className={`${stagger(offset + i, lit).className} group/row flex gap-100 py-25`}
              >
                <span
                  aria-hidden="true"
                  className="shrink-0 text-accent transition-transform duration-300 ease-base group-hover/row:translate-x-25"
                >
                  ▸
                </span>
                <span className="min-w-0">
                  <span className="text-ink-muted transition-colors duration-300 ease-base group-hover/row:text-ink">
                    {item}
                  </span>
                  {group.notes?.[i] ? (
                    <span className="block text-ink-dim transition-colors duration-300 ease-base group-hover/row:text-ink-muted">
                      {group.notes[i]}
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function NowView() {
  const list = useMemo(() => panes(), []);
  const lit = useStagger(20, { step: 40, delay: 160 });

  return (
    <>
      <Seo
        title="now"
        description={`What Harish Narote is working on: ${current.title} at ${current.org} since ${current.since}, and reading into distributed systems, idempotency and Go.`}
        path="/now"
      />

      <View title="now — what I am working on" className="flex flex-col gap-300 font-mono caption-5 leading-[1.3rem]">
        <p className="m-0 text-ink-dim">
          {`guest@${person.host} ~ $ tmux attach -t ${session}`}
        </p>

        <div className="flex flex-col">
          {/* The panes share an edge on a wide screen, the way a split does,
              and stack on a phone where there is no room to split. */}
          <div className="flex flex-col lg:flex-row">
            {list.map((pane, i) => (
              <Pane key={pane.id} pane={pane} offset={i * 10} lit={lit} />
            ))}
          </div>

          {/* The status line. One bar across the foot of the session, the
              host on the left and the date on the right, which is the shape
              every tmux config starts from. It is also where the freshness
              stamp belongs: in a terminal, that line is where you look to
              find out what you are attached to. */}
          <p className="m-0 flex flex-wrap items-center gap-100 bg-accent px-200 py-25 text-canvas">
            <span className="font-bold">{`[${session}]`}</span>
            {list.map((pane) => (
              <span key={pane.id} className={pane.active ? "font-bold" : "opacity-70"}>
                {`${pane.id}:${pane.name}${pane.active ? "*" : "-"}`}
              </span>
            ))}
            <span className="ml-auto opacity-70">{`${person.host}  ${readOn}`}</span>
          </p>
        </div>

        <p className="m-0 text-ink-dim">
          {`${person.availabilityNow} · `}
          <Link
            to="/contact"
            className="text-accent underline decoration-line-strong underline-offset-4"
          >
            contact
          </Link>
        </p>
      </View>
    </>
  );
}
