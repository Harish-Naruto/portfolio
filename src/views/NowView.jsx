import { useMemo } from "react";
import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { View } from "../components/Printout";
import { useStagger, stagger } from "../hooks/useTyped";
import { current, person } from "../data/site";
import { panes, session, readOn } from "../lib/now";

function Pane({ pane, offset, lit }) {
  return (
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
