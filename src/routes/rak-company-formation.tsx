import { createFileRoute, redirect } from "@tanstack/react-router";

// The former guide showed setup costs and timelines without a recorded source.
// The sourced mainland profile covers the same emirate.
export const Route = createFileRoute("/rak-company-formation")({
  beforeLoad: () => { throw redirect({ to: "/mainland/$slug", params: { slug: "ras-al-khaimah" }, statusCode: 301 }); },
});
