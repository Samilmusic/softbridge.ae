# Move to the "Soft Bridge" Supabase project

Date: 22 December 2026

The site now points at the Supabase project **Soft Bridge** (`ygctdxnczexgaptkpedq`)
instead of the Lovable-managed project (`pimoibhuqmwpwvwklzbz`).

## What was done

### Database (already applied to `ygctdxnczexgaptkpedq`)

- The project already held an early version of this app: 8 tables, 4 user
  accounts, 2 consultation requests. Nothing was deleted. Those tables, types and
  functions were moved to an archive schema, `legacy_2026`, which the public API
  cannot reach.
- All nine migrations in `supabase/migrations/` were then applied in order. The
  result is 34 tables in `public`, every one with row-level security, plus the
  private `client-documents` storage bucket and its four policies.
- Rows from the archived `profiles`, `user_roles`, `clients`, `consultations`,
  `document_requests` and `status_updates` were copied into the new tables. The
  archived `otp_codes` (expired one-time codes) and the empty table `new` were not
  copied.
- The two accounts that had no profile were given one, with a client record and a
  case, exactly as the signup trigger would have done.
- The account whose email is named in migration `20260530131151` has the admin role.
- The nine repo migrations are recorded in the project's migration history, so the
  Supabase CLI will not try to run them again.

### Code (this change)

- `.env` and `supabase/config.toml` point at the new project. The key in `.env` is
  the public anon key; no secret key is stored in the repository.
- Google sign-in on `/login` now uses the Supabase project directly. Before, it
  went through Lovable's managed sign-in, which issues sessions for the old
  project only.

## What the owner must do before publishing

The site will not work on the new project until steps 1 and 2 are done.

1. **Server secrets** in the hosting settings (Lovable: project settings, secrets):
   - `SUPABASE_URL` = `https://ygctdxnczexgaptkpedq.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` = the anon key from `.env`
   - `SUPABASE_SERVICE_ROLE_KEY` = the service-role key from the Supabase dashboard
     (Project Settings, API keys). Keep it secret; never commit it.
   - Already needed before the move, unchanged: `RESEND_API_KEY`,
     `RESEND_FROM_EMAIL`, `SOFTBRIDGE_NOTIFY_EMAIL`, `CRON_SECRET`, `LOVABLE_API_KEY`
     (AI advisor), and the optional Google Meet credentials.
2. **Check that Lovable does not overwrite the connection.** If the Lovable project
   is still linked to Lovable Cloud, it may regenerate `.env` and inject the old
   project's keys at publish time. If the published site still talks to
   `pimoibhuqmwpwvwklzbz`, disconnect Lovable Cloud or connect the project to this
   Supabase project in Lovable's Supabase settings.
3. **Supabase Auth settings** (dashboard, Authentication):
   - URL configuration: Site URL `https://softbridge.ae`; add redirect URLs
     `https://softbridge.ae/**` and `https://www.softbridge.ae/**`.
   - Google provider: enable it and enter a Google OAuth client ID and secret.
     Until this is done the "Continue with Google" button shows an error. Email
     code login does not depend on it.
   - Recommended: turn on leaked-password protection.
4. **Publish** the site, then sign in with the admin account and add at least one
   consultant with working hours at `/admin/consultations`. Booking shows no slots
   until then.
5. Appointment reminders are scheduled by the Cloudflare cron trigger in `wrangler.jsonc`. See `docs/DEPLOY.md` for hosting, which replaces the Lovable steps above.
   appointment reminders.

## Not moved

- Data in the old project `pimoibhuqmwpwvwklzbz` (users, clients, cases, quotes,
  documents, email log). It could not be read from this workspace. Export it from
  Lovable if any of it is needed. Users who exist only there must sign up again;
  email code login creates the account on first use.
- Files in the old project's `client-documents` storage bucket.

## Open notices from the Supabase security check

- `btree_gist` is installed in the `public` schema (warning). It is needed for the
  rule that stops double bookings. Harmless; can be moved to `extensions` later.
- `has_role` and `is_staff` can be called by signed-in users (warning). This is
  intended: the row-level security policies call them. They return only true/false.
- `request_log` has row-level security and no policy (info). Intended: only the
  server writes to it.

## Removing the archive

Once the owner confirms the archived data is not needed:

```sql
DROP SCHEMA legacy_2026 CASCADE;
```
