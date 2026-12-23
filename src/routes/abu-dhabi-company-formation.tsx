import { createFileRoute, redirect } from "@tanstack/react-router";

// The former guide showed setup costs and timelines without a recorded source.
// The sourced mainland profile covers the same emirate.
export const Route = createFileRoute("/abu-dhabi-company-formation")({
  beforeLoad: () => { throw redirect({ to: "/mainland/$slug", params: { slug: "abu-dhabi" }, statusCode: 301 }); },
});
