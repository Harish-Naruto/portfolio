import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { Button } from "../components/primitives";
import { person, isUnset } from "../data/site";

export default function ResumeView() {
  const unset = isUnset(person.resumePdf);

  return (
    <>
      <Seo
        title="resume"
        description="The CV behind this site, and the commands that cover the same ground."
        path="/resume"
        noindex={unset}
      />
      <View className="flex flex-col gap-400">
        <Printout className="gap-0">
          {unset ? (
            <>
              <Line tone="bad">resume: no PDF published yet</Line>
              <Blank />
              <Line tone="dim">Everything that would be on it is already here.</Line>
              <Line tone="dim">
                {"Try "}
                <Link to="/about" className="text-accent underline decoration-line-strong underline-offset-4">
                  about
                </Link>
                {", "}
                <Link to="/work" className="text-accent underline decoration-line-strong underline-offset-4">
                  work
                </Link>
                {", "}
                <Link to="/stack" className="text-accent underline decoration-line-strong underline-offset-4">
                  stack
                </Link>
                {" and "}
                <Link to="/timeline" className="text-accent underline decoration-line-strong underline-offset-4">
                  timeline
                </Link>
                .
              </Line>
            </>
          ) : (
            <>
              <Line tone="head">{`${person.name} — CV · PDF`}</Line>
              <Blank />
              <Line tone="dim">The same ground as about, work, stack and timeline.</Line>
            </>
          )}
        </Printout>

        <Printout delay={300} className="flex-row gap-100">
          {unset ? (
            <Button href={`mailto:${person.email}`}>Ask for a copy by email</Button>
          ) : (
            <Button href={person.resumePdf}>Download the PDF</Button>
          )}
        </Printout>
      </View>
    </>
  );
}
