import { createFileRoute, redirect } from "@tanstack/react-router";

// The former quote form produced cost ranges from hard-coded figures that had no
// recorded source. It is replaced by the setup calculator, which only shows fees
// that staff have verified and dated in the admin pricing table.
export const Route = createFileRoute("/quote")({
  beforeLoad: () => { throw redirect({ to: "/calculator", statusCode: 301 }); },
});
