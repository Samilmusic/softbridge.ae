import { createFileRoute } from "@tanstack/react-router";
import * as React from "react";
import { PageShell, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { Atlas } from "@/components/atlas/Atlas";
import { EMIRATES, FREE_ZONES } from "@/data";

export const Route = createFileRoute("/atlas")({
  head: () => seo({
    title: "Business Atlas: every UAE mainland authority and free zone on one map | Soft Bridge",
    description: `An interactive map of the seven emirates with ${FREE_ZONES.length} free zones and offshore registries and all seven mainland licensing authorities. Select a place to see who licenses it and what it suits.`,
    path: "/atlas",
    extraScripts: [breadcrumbJsonLd([{ name: "Business Atlas", path: "/atlas" }])],
  }),
  component: Page,
});

function Page() {
  const [emirate, setEmirate] = React.useState<string | null>(null);
  const [sel, setSel] = React.useState<string | null>(null);
  React.useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const e = EMIRATES.find((x) => x === p.get("emirate"));
    if (e) setEmirate(e);
    const k = p.get("place"); if (k) setSel(k);
  }, []);
  return (
    <PageShell>
      <h1 className="sr-only">Soft Bridge Business Atlas</h1>
      <Atlas className="h-[calc(100svh-64px)] min-h-[520px] lg:h-[calc(100svh-72px)]" emirate={emirate} onEmirate={setEmirate} selectedKey={sel} onSelect={setSel} />
    </PageShell>
  );
}
