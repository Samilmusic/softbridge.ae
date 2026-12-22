import { createFileRoute } from "@tanstack/react-router";

// Called by an external scheduler (e.g. Supabase pg_cron + pg_net, or a Cloudflare
// Cron Trigger) every 15 minutes:  POST /api/cron/reminders  with header
// "Authorization: Bearer <CRON_SECRET>". Without CRON_SECRET configured the endpoint is disabled.
export const Route = createFileRoute("/api/cron/reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const g = globalThis as any;
        const secret = process.env?.CRON_SECRET || g.__env__?.CRON_SECRET || g.env?.CRON_SECRET;
        if (!secret) return new Response("Reminders are not configured", { status: 503 });
        if (request.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
        const { sendDueReminders } = await import("@/lib/consult.server");
        const result = await sendDueReminders();
        return Response.json(result);
      },
    },
  },
});
