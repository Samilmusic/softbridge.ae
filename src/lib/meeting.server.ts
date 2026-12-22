// Online-meeting integration. A real link is only ever produced by a configured
// provider; when none is configured the booking is still stored and the customer
// is told that the consultant will send the link (staff can paste it in admin).
//
// Google Meet: set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN and
// GOOGLE_CALENDAR_ID (OAuth client with the calendar.events scope, authorised by
// the office calendar's owner). The same event keeps the office calendar in sync.
// Zoom / Microsoft Teams: no credentials are configured yet, so no link is generated.

function env(key: string): string | undefined {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const g = globalThis as any;
  return process.env?.[key] || g.__env__?.[key] || g.env?.[key];
}

export function googleConfigured() {
  return !!(env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET") && env("GOOGLE_REFRESH_TOKEN") && env("GOOGLE_CALENDAR_ID"));
}

async function googleAccessToken(): Promise<string> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env("GOOGLE_CLIENT_ID")!,
      client_secret: env("GOOGLE_CLIENT_SECRET")!,
      refresh_token: env("GOOGLE_REFRESH_TOKEN")!,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status})`);
  return ((await res.json()) as { access_token: string }).access_token;
}

export interface CalendarEventInput {
  reference: string;
  startIso: string;
  endIso: string;
  mode: "in_person" | "online";
  provider?: string | null;
  customerName: string;
  customerEmail: string;
  consultantEmail?: string;
  location: string;
  description: string;
}

export interface CalendarEventResult {
  eventId: string | null;
  meetingUrl: string | null;
}

/** Create (or, with eventId, move) the calendar event. Never throws: booking must not fail because a calendar call did. */
export async function syncCalendarEvent(input: CalendarEventInput, eventId?: string | null): Promise<CalendarEventResult> {
  if (!googleConfigured()) return { eventId: eventId ?? null, meetingUrl: null };
  try {
    const token = await googleAccessToken();
    const cal = encodeURIComponent(env("GOOGLE_CALENDAR_ID")!);
    const wantMeet = input.mode === "online" && (input.provider ?? "google_meet") === "google_meet";
    const body: Record<string, unknown> = {
      summary: `Soft Bridge consultation — ${input.customerName} (${input.reference})`,
      description: input.description,
      location: input.mode === "in_person" ? input.location : undefined,
      start: { dateTime: input.startIso, timeZone: "Asia/Dubai" },
      end: { dateTime: input.endIso, timeZone: "Asia/Dubai" },
      attendees: [
        { email: input.customerEmail, displayName: input.customerName },
        ...(input.consultantEmail ? [{ email: input.consultantEmail }] : []),
      ],
    };
    if (wantMeet && !eventId) {
      body.conferenceData = { createRequest: { requestId: input.reference, conferenceSolutionKey: { type: "hangoutsMeet" } } };
    }
    const url = `https://www.googleapis.com/calendar/v3/calendars/${cal}/events${eventId ? `/${encodeURIComponent(eventId)}` : ""}?conferenceDataVersion=1&sendUpdates=none`;
    const res = await fetch(url, {
      method: eventId ? "PATCH" : "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Google Calendar ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const ev = (await res.json()) as { id: string; hangoutLink?: string };
    return { eventId: ev.id, meetingUrl: wantMeet ? ev.hangoutLink ?? null : null };
  } catch (e) {
    console.error("calendar sync failed", e);
    return { eventId: eventId ?? null, meetingUrl: null };
  }
}

export async function deleteCalendarEvent(eventId: string | null | undefined) {
  if (!eventId || !googleConfigured()) return;
  try {
    const token = await googleAccessToken();
    const cal = encodeURIComponent(env("GOOGLE_CALENDAR_ID")!);
    await fetch(`https://www.googleapis.com/calendar/v3/calendars/${cal}/events/${encodeURIComponent(eventId)}?sendUpdates=none`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${token}` },
    });
  } catch (e) {
    console.error("calendar delete failed", e);
  }
}
