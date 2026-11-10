import { Link } from "react-router-dom";
import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { COMMANDS } from "../lib/commands";
import { projects } from "../data/site";

const pad = (s, n) => (String(s).length >= n ? `${s}  ` : String(s) + " ".repeat(n - String(s).length));

export default function HelpView() {
  return (
    <>
      <Seo
        title="help"
        description="Every command this terminal knows: about, work, open, stack, timeline, faq, contact, resume, theme, clear."
        path="/help"
      />
      <View title="help — every command">
        <Printout className="gap-0">
          <Line tone="head">COMMANDS</Line>
          <Blank />

          {COMMANDS.map((c) => (
            <Line key={c.name} pre>
              {`  ${pad(c.usage, 14)}`}
              <span className="text-ink-dim">{c.blurb}</span>
            </Line>
          ))}

          <Blank />
          <Line tone="dim">{`  project ids: ${projects.map((p) => p.id).join("  ")}`}</Line>
          <Blank />
          <Line tone="dim">  Tab completes a command, and completes an id after open.</Line>
          <Line tone="dim">  Up and down walk your history.</Line>
          <Blank />
          <Line tone="dim">
            {"  Nothing here needs typing. Every command is also a link, "}
            <Link to="/work" className="text-accent underline decoration-line-strong underline-offset-4">
              starting with work
            </Link>
            .
          </Line>
        </Printout>
      </View>
    </>
  );
}
