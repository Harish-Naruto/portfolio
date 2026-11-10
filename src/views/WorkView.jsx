import Seo from "../components/Seo";
import Explorer from "../components/Explorer";
import { Printout, Line, View } from "../components/Printout";
import { projects, seo } from "../data/site";

export default function WorkView() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Projects by Harish Narote",
    itemListElement: projects.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      description: p.tagline,
      url: new URL(`/projects/${p.slug}`, seo.url).toString(),
    })),
  };

  return (
    <>
      <Seo
        title="work"
        description="Seven public projects in Go, TypeScript and C++. A DAG workflow engine over gRPC, a mutex guarded game server, a Snowflake ID service, evidence based placement matching, CRDT collaborative editing, and an event driven grievance pipeline."
        path="/work"
        jsonLd={jsonLd}
      />
      <View title="work — projects" className="flex flex-col gap-300">
        <Printout>
          {/* Ordered by how much systems work is in them rather than by
              push date, and it says so: a reader who finds the first three
              are all Go has been told why, not left to wonder. */}
          <Line tone="dim">
            {`${projects.length} projects, ordered by how much systems work is in them. Click a file to read it, or type `}
            <span className="text-ink">open 03</span>
            {" below."}
          </Line>
        </Printout>

        <div className="printed" data-printed="true">
          <Explorer />
        </div>
      </View>
    </>
  );
}
