import { createFileRoute, redirect } from "@tanstack/react-router";

// Replaced by the free zone directory, which holds the current, sourced profiles.
export const Route = createFileRoute("/services/uae-company-formation-locations")({
  beforeLoad: () => { throw redirect({ to: "/free-zones", statusCode: 301 }); },
});
