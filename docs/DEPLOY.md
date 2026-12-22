# Deploying softbridge.ae on Cloudflare Workers

The site builds to a Cloudflare Worker (`dist/server`) plus static files
(`dist/client`). `wrangler.jsonc` describes the deployment. The domain
`softbridge.ae` is already in the owner's Cloudflare account.

Checked locally in Cloudflare's runtime (`wrangler dev`): public pages, static
files, sitemap, the admin shell, database-backed endpoints and the scheduled
reminder job all respond correctly. Not checked: a real deployment, real email
delivery, Google sign-in.

## 1. Connect the repository (once)

Cloudflare dashboard, Workers & Pages, Create, Import a repository:

- Repository: `Samilmusic/softbridge.ae`, branch `main`
- Project name: `softbridge` (must match `name` in `wrangler.jsonc`)
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

Every push to `main` then builds and deploys automatically.

## 2. Add the secrets (once)

Worker `softbridge`, Settings, Variables and Secrets. Add each as type **Secret**:

| Name | Where it comes from | Needed for |
| --- | --- | --- |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase dashboard, project "Soft Bridge", Project Settings, API keys | Everything that reads or writes the database: booking, CRM, calculator saves, login |
| `RESEND_API_KEY` | resend.com, API keys | All email, including the login code. Without it nobody can sign in by email |
| `RESEND_FROM_EMAIL` | A sender on a domain verified in Resend | Sender address |
| `SOFTBRIDGE_NOTIFY_EMAIL` | The inbox that should receive new-lead and booking notices | Staff notifications |

Optional: Google Meet credentials for automatic meeting links. `LOVABLE_API_KEY`
powered the AI advisor in the client portal; without a Lovable account that one
feature answers "AI gateway not configured" until it is moved to another provider.

`SUPABASE_URL` and the public key are already in `wrangler.jsonc`.

## 3. Check the test address

After the first deploy the site is at `https://softbridge.<account>.workers.dev`.
Open `/`, `/pricing`, `/book-consultation`, `/calculator`, `/login`.

## 4. Point the domain at the new site

1. Cloudflare, `softbridge.ae`, DNS: delete the records for `softbridge.ae` and
   `www` that point to the old host. Leave mail records (MX, TXT) alone.
2. Worker `softbridge`, Settings, Domains & Routes, Add, Custom domain:
   `softbridge.ae`, then again for `www.softbridge.ae`.

The old version disappears at this point.

## 5. Supabase sign-in settings

Supabase dashboard, Authentication, URL Configuration: Site URL
`https://softbridge.ae`; redirect URLs `https://softbridge.ae/**` and
`https://www.softbridge.ae/**`. For the Google button, enable the Google
provider with a Google OAuth client.

## 6. First use

Sign in at `/login` with the admin email, open `/admin/consultations`, add a
consultant and working hours. Booking shows no slots until then.

Appointment reminders run every 15 minutes through the cron trigger in
`wrangler.jsonc`; nothing else needs scheduling.
