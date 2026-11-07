import Seo from "../components/Seo";
import { Printout, Line, Blank, View } from "../components/Printout";
import { Chip } from "../components/primitives";
import { skills } from "../data/site";

export default function StackView() {
  return (
    <>
      <Seo
        title="stack"
        description="Go, C++, TypeScript and SQL. Node, Gin, gRPC and WebSockets. PostgreSQL, Redis, BullMQ, MinIO and Docker."
        path="/stack"
      />
      <View className="flex flex-col gap-400">
        <Printout className="gap-0">
          {skills.map((group) => (
            <div key={group.group} className="flex flex-col gap-75 py-100">
              <h2 className="m-0 font-mono caption-4 uppercase tracking-[0.14em] text-accent">
                {group.group}
              </h2>
              <div className="flex flex-wrap gap-50">
                {group.items.map((item) => (
                  <Chip key={item}>{item}</Chip>
                ))}
              </div>
            </div>
          ))}
        </Printout>

        <Printout delay={500}>
          <Blank />
          <Line tone="dim">Most of the backend work above is Go.</Line>
          <Line tone="dim">C++ is where the competitive programming lives.</Line>
        </Printout>
      </View>
    </>
  );
}
