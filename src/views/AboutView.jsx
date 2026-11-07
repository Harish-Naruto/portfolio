import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { Printout, Line, Blank, Row, View } from "../components/Printout";
import { useStagger } from "../hooks/useTyped";
import { person, education, experience, tagline, method } from "../data/site";

/* ---------------------------------------------------------------------------
   ABOUT  "/about"
   Carries the word by word reveal. On a scrolling page it was driven by
   scroll position; in a shell there is nothing to scroll past, so the words
   light on a timer as the rest of the output prints.
   --------------------------------------------------------------------------- */
export default function AboutView() {
  const words = tagline.flatMap((line) => line.split(" "));
  const lit = useStagger(words.length, { step: 90, delay: 900, cap: 40 });

  let cursor = -1;

  return (
    <>
      <Seo
        title="about"
        description={`${person.name}, ${person.role} in ${person.location}. Computer Engineering at PVPIT Pune, 9.1 SGPA, writing Go and C++.`}
        path="/about"
      />
      <View className="flex flex-col gap-500">
        <Printout className="gap-0">
          <Line tone="head">{person.name}</Line>
          <Line tone="dim">{`${person.role} · ${person.location}`}</Line>
          <Blank />
          <Line>I build the part of a system where several things touch the same</Line>
          <Line>state at the same moment, and I pick the smallest primitive that</Line>
          <Line>makes the race impossible rather than rare.</Line>
          <Blank />
          <Row label="Study">{`${education.degree}, ${education.shortSchool}, ${education.grade}`}</Row>
          <Row label="Club">{`${experience[0].role}, ${experience[0].org}`}</Row>
          <Row label="Rated">CodeChef 1450+ · LeetCode 1500+</Row>
          <Row label="Graduating">{education.period.slice(-4)}</Row>
        </Printout>

        {/* The one large type moment. Two lines minimum, words activating one
            at a time in reading order, on the base curve. */}
        <section aria-labelledby="tagline-heading" className="max-w-hero">
          <h2 id="tagline-heading" className="sr-only">
            Why concurrency is the part worth getting right
          </h2>
          <p className="heading-5 md:heading-3">
            {tagline.map((line, lineIndex) => (
              <span key={line} className="block">
                {line.split(" ").map((word) => {
                  cursor += 1;
                  return (
                    <span
                      key={`${lineIndex}-${word}-${cursor}`}
                      className="tagline-word"
                      data-lit={cursor < lit}
                    >
                      {word}{" "}
                    </span>
                  );
                })}
              </span>
            ))}
          </p>
        </section>

        <div className="flex flex-col gap-200">
          <h2 className="font-mono caption-4 uppercase tracking-[0.14em] text-ink-dim">
            How I start, every time
          </h2>
          <ol className="grid list-none grid-cols-1 gap-200 p-0 md:grid-cols-3">
            {method.map((step) => (
              <li
                key={step.step}
                className="flex flex-col gap-100 rounded-xl border border-line bg-surface px-200 py-200"
              >
                <span className="font-mono body-5 text-accent">{step.step}</span>
                <h3 className="title-3 text-ink">{step.title}</h3>
                <p className="body-6 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>

        <Printout delay={400}>
          <Line tone="dim">
            {"Next: "}
            <Link to="/work" className="text-accent underline decoration-line-strong underline-offset-4">
              work
            </Link>
            {" for the projects, or "}
            <Link to="/contact" className="text-accent underline decoration-line-strong underline-offset-4">
              contact
            </Link>
            {" to reach me."}
          </Line>
        </Printout>
      </View>
    </>
  );
}
