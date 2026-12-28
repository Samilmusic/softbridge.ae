# Deploying softbridge.ae on Cloudflare Workers

The site builds to a Cloudflare Worker (`dist/server`) plus static files
(`dist/client`). `wrangler.jsonc` describes the deployment. 

Checked locally in Cloudflare's runtime (`wrangler dev`): public pages, static
files, sitemap, the admin shell, database-backed endpoints and the scheduled
reminder job all respond correctly. Not checked: a real deployment, real email
delivery, Google sign-in.

## 1. The Worker

The live site is the existing Worker **`bridge-to-success-web`** in the owner's
Cloudflare account. `softbridge.ae` is attached to it as a custom domain, and it
already holds these secrets: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`. They point at
the Supabase project "Soft Bridge" and are kept across deploys. No DNS change is
needed.

## 2. Build settings

Worker, Settings, Build. The Git repository must be `Samilmusic/softbridge.ae`
(formerly `bridge-to-success-web`), branch `main`:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`

A push to `main` then builds and deploys. Connecting the repository does not start a
build by itself; the first build runs on the next push. If the Build page says the
project is disconnected from the Git account, use Manage to give the Cloudflare
GitHub app access to the repository. To deploy by hand instead, run
`npm ci && npm run build && npx wrangler deploy` on a machine logged in to
Cloudflare.

## 3. Secrets still to add

Worker, Settings, Variables and Secrets, type **Secret**:

- `SOFTBRIDGE_NOTIFY_EMAIL`: the inbox for new-lead and booking notices.
- Optional: Google Meet credentials for automatic meeting links.

`LOVABLE_API_KEY` powered the AI advisor in the client portal; without a Lovable
account that one feature answers "AI gateway not configured" until it is moved to
another provider.

### Card payment for the US and UK packages (Stripe)

The order forms on `/usa-company-formation` and `/uk-company-formation` appear only when
both secrets below are on the Worker. Until then the pages show the enquiry form.

- `STRIPE_WEBHOOK_SECRET`: Stripe, Developers, Webhooks, add an endpoint for
  `https://softbridge.ae/api/stripe/webhook` with the events `checkout.session.completed`
  and `checkout.session.async_payment_succeeded`, then copy its signing secret (`whsec_…`).
- `STRIPE_SECRET_KEY`: Stripe, Developers, API keys. A restricted key with write access to
  Checkout Sessions is enough.

Test and live mode have separate keys and separate webhooks; both secrets must come from
the same mode. Prices are in `src/data/global.ts`. A paid order is noted on the lead, which
becomes "won", and both the office and the customer get an email. If the webhook fails, the
scheduled job finds the payment in Stripe within 15 minutes. Never put these values in
the repository or in a chat.

## 4. After the deploy

Open `/`, `/pricing`, `/book-consultation`, `/calculator`, `/login` on
`https://softbridge.ae`.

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
