import { Plus } from "@phosphor-icons/react";
import Seo from "../components/Seo";
import { Printout, Line, View } from "../components/Printout";
import { faq, isUnset } from "../data/site";

/* Native details and summary, so it works with the keyboard and with
   JavaScript off. Unanswered entries are left out rather than published with
   a placeholder showing. */
export default function FaqView() {
  const answered = faq.filter((item) => !isUnset(item.a));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: answered.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <Seo
        title="faq"
        description="Graduation date, languages written day to day, shipped concurrency, competitive programming record, and which project to read first."
        path="/faq"
        jsonLd={jsonLd}
      />
      <View title="faq — what people ask before a first call" className="flex flex-col gap-300">
        <Printout>
          <Line tone="dim">
            {`${answered.length} answers. Anything I cannot answer honestly yet is simply not here.`}
          </Line>
        </Printout>

        <Printout start={2} step={50} delay={200} className="overflow-hidden rounded-xl border border-line bg-surface">
          {answered.map((item, i) => (
            <details key={item.q} className="group">
              <summary
                className={
                  "flex cursor-pointer list-none items-start gap-200 px-200 py-200 " +
                  "transition duration-300 ease-base hover:bg-surface-2 " +
                  "[&::-webkit-details-marker]:hidden md:px-300"
                }
              >
                <span className="shrink-0 font-mono caption-4 text-accent">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h2 className="title-3 flex-1 text-ink">{item.q}</h2>
                <Plus
                  size={16}
                  weight="bold"
                  aria-hidden="true"
                  className="mt-25 shrink-0 text-ink-dim transition duration-500 ease-base group-open:rotate-45 group-open:text-accent"
                />
              </summary>
              <p className="m-0 px-200 pb-200 pl-500 body-6 text-ink-muted md:px-300 md:pl-600">
                {item.a}
              </p>
            </details>
          ))}
        </Printout>
      </View>
    </>
  );
}
