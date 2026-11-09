import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { education, experience } from "../data/site";

/* The gutter runs once down the whole view rather than restarting under
   every block, so each job has to know how many lines came before it. A job
   prints its period, its title, a blank, then one line per bullet. */
const EDUCATION_LINES = 4;

function startFor(index) {
  return (
    EDUCATION_LINES +
    1 +
    experience
      .slice(0, index)
      .reduce((total, job) => total + 3 + job.bullets.length, 0)
  );
}

export default function TimelineView() {
  return (
    <>
      <Seo
        title="timeline"
        description="B.E. Computer Engineering at PVPIT Pune, August 2023 to 2027, 9.1 SGPA. Test automation intern at PTC since July 2026, and DSA Head at Call of Code since March 2025."
        path="/timeline"
      />
      <View className="flex flex-col gap-400">
        <Printout className="gap-0">
          <Line tone="head">{education.period}</Line>
          <Line tone="bright">{education.degree}</Line>
          <Line tone="dim">{education.school}</Line>
          <Line tone="dim">{`${education.grade} · ${education.location}`}</Line>
        </Printout>

        {experience.map((job, index) => (
          <Printout
            key={job.org}
            start={startFor(index)}
            delay={300 + index * 200}
            className="gap-0"
          >
            <Line tone="head">{job.period}</Line>
            <Line tone="bright">{`${job.role} · ${job.org}`}</Line>
            <Blank />
            {job.bullets.map((bullet) => (
              <p key={bullet} className="m-0 flex gap-100 py-25 font-mono body-6">
                <span className="shrink-0 text-accent" aria-hidden="true">
                  →
                </span>
                <span className="text-ink-muted">{bullet}</span>
              </p>
            ))}
          </Printout>
        ))}
      </View>
    </>
  );
}
