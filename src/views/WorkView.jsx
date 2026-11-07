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
        description="Six public projects in Go, TypeScript and C++. A DAG workflow engine over gRPC, a Snowflake ID service, a mutex guarded game server, an event driven grievance pipeline, and CRDT collaborative editing."
        path="/work"
        jsonLd={jsonLd}
      />
      <View className="flex flex-col gap-300">
        <Printout>
          <Line tone="dim">
            {`${projects.length} projects, newest first by last push. Click a file, or type `}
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
