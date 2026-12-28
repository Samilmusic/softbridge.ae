import { createFileRoute } from "@tanstack/react-router";

// Stripe calls this after a payment:  POST /api/stripe/webhook
// Events to send: checkout.session.completed and checkout.session.async_payment_succeeded.
export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { cardsOn, recordPaid, validSignature } = await import("@/lib/stripe.server");
        if (!cardsOn()) return new Response("Card payment is not configured", { status: 503 });
        const body = await request.text();
        if (!validSignature(body, request.headers.get("stripe-signature"))) return new Response("Bad signature", { status: 400 });
        const event = JSON.parse(body);
        if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
          // An error answer makes Stripe try again later.
          try { await recordPaid(event.data.object); } catch (e) { console.error("[stripe] webhook", e); return new Response("Try again", { status: 500 }); }
        }
        return Response.json({ received: true });
      },
    },
  },
});
