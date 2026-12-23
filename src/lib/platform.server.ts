// Server-only helpers shared by the booking, CRM and pricing functions.
import crypto from "crypto";
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

/**
 * Untyped handle on the service-role client. The generated Database types predate
 * the business-platform migration; regenerate them after it is applied and this
 * cast can be removed.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = (): any => supabaseAdmin as any;

export function sha256(v: string) {
  return crypto.createHash("sha256").update(v).digest("hex");
}

export function newToken() {
  return crypto.randomBytes(24).toString("base64url");
}

export function clientIp(): string {
  try {
    const h = getRequest()?.headers;
    return (
      h?.get("cf-connecting-ip") ||
      h?.get("x-real-ip") ||
      h?.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown"
    );
  } catch {
    return "unknown";
  }
}

export function requestOrigin(): string {
  try {
    const req = getRequest();
    const host = req?.headers.get("x-forwarded-host") || req?.headers.get("host");
    if (host) {
      const local = host.startsWith("localhost") || host.startsWith("127.0.0.1");
      return `${local ? "http" : "https"}://${host}`;
    }
  } catch { /* noop */ }
  return "https://softbridge.ae";
}

export class PublicError extends Error {}

/**
 * Sliding-window rate limit backed by the request_log table.
 * Throws PublicError when the caller exceeded `max` requests in `windowMinutes`.
 */
export async function rateLimit(bucket: string, key: string, max: number, windowMinutes: number) {
  const keyHash = sha256(`sb:${bucket}:${key}`);
  const since = new Date(Date.now() - windowMinutes * 60_000).toISOString();
  const { count, error } = await db()
    .from("request_log")
    .select("id", { count: "exact", head: true })
    .eq("bucket", bucket)
    .eq("key_hash", keyHash)
    .gte("created_at", since);
  if (error) throw new Error(error.message);
  if ((count ?? 0) >= max) {
    throw new PublicError("Too many requests. Please wait a few minutes and try again, or contact us on WhatsApp.");
  }
  await db().from("request_log").insert({ bucket, key_hash: keyHash });
}

export interface LeadInput {
  fullName: string;
  email?: string | null;
  phone?: string | null;
  country?: string | null;
  language?: import("./slots").Lang | null;
  source: string;
  sourcePage?: string | null;
  utm?: Record<string, string> | null;
  serviceInterest?: string | null;
  details?: Record<string, unknown>;
  status?: string;
}

/**
 * Create a CRM lead, or attach the new enquiry to an open lead with the same
 * email so one person does not become several records. Returns the lead id.
 */
export async function captureLead(input: LeadInput): Promise<string> {
  const email = input.email?.trim().toLowerCase() || null;
  const phone = input.phone?.trim() || null;
  let leadId: string | null = null;

  if (email) {
    const { data: existing } = await db()
      .from("leads")
      .select("id, status")
      .ilike("email", email)
      .not("status", "in", "(won,lost)")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) {
      leadId = existing.id;
      const patch: Record<string, unknown> = {};
      if (input.status === "consultation_booked" && ["new", "contacted", "qualified"].includes(existing.status)) {
        patch.status = "consultation_booked";
      }
      if (phone) patch.phone = phone;
      if (Object.keys(patch).length) await db().from("leads").update(patch).eq("id", leadId);
    }
  }

  if (!leadId) {
    const { data, error } = await db()
      .from("leads")
      .insert({
        full_name: input.fullName,
        email,
        phone,
        country: input.country || null,
        preferred_language: input.language || null,
        source: input.source,
        source_page: input.sourcePage || null,
        utm: input.utm || {},
        service_interest: input.serviceInterest || null,
        details: input.details || {},
        status: input.status || "new",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    leadId = data.id as string;
  }

  await db().from("lead_activities").insert({
    lead_id: leadId,
    kind: "system",
    body: `Enquiry via ${input.source}${input.serviceInterest ? ` — ${input.serviceInterest}` : ""}${input.sourcePage ? ` (${input.sourcePage})` : ""}`,
  });
  return leadId!;
}

export async function audit(actorId: string | null, action: string, entity: string, entityId?: string | null, detail: Record<string, unknown> = {}) {
  try {
    await db().from("audit_log").insert({ actor_id: actorId, action, entity, entity_id: entityId ?? null, detail });
  } catch (e) {
    console.error("audit failed", e);
  }
}

/** Resolve the caller's roles with the service client (not spoofable from the browser). */
export async function rolesOf(userId: string): Promise<string[]> {
  const { data } = await db().from("user_roles").select("role").eq("user_id", userId);
  return (data ?? []).map((r: { role: string }) => r.role);
}
export async function assertStaff(userId: string) {
  const roles = await rolesOf(userId);
  if (!roles.includes("admin") && !roles.includes("consultant")) throw new Error("Forbidden");
  return roles;
}
export async function assertAdmin(userId: string) {
  const roles = await rolesOf(userId);
  if (!roles.includes("admin")) throw new Error("Forbidden: admin role required");
  return roles;
}
