import { createFileRoute } from "@tanstack/react-router";
import { PageShell, seo, breadcrumbJsonLd } from "@/components/platform/ui";
import { Finder } from "@/components/finder/Finder";

export const Route = createFileRoute("/calculator")({
  head: () => seo({
    title: "Find the right UAE setup for your business | Soft Bridge",
    description: "Describe your business in your own words. Get the suitable mainland or free zone route, the matching official activity where the authority publishes one, the approvals involved and verified costs.",
    path: "/calculator",
    extraScripts: [breadcrumbJsonLd([{ name: "Find my setup", path: "/calculator" }])],
  }),
  component: () => <PageShell><Finder /></PageShell>,
});
