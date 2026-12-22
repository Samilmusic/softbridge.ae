# QA report

Run on 22 December 2026 against a local stack: the app's dev server and production build, a local PostgreSQL 16 with all nine migrations applied, PostgREST, and a stand-in auth gateway with three test users (admin, consultant, client). No production system was touched.

## Results

| Check | Result |
|---|---|
| All 9 migrations apply cleanly to an empty database | Pass |
| TypeScript (`tsc --noEmit`) | Pass, 0 errors (38 existed before this work) |
| Production build (`vite build`) | Pass |
| Link crawl from homepage and sitemap | Pass, 237 URLs, 0 broken |
| Sitemap | 168 URLs |
| Unknown slug returns 404 (`/free-zones/nope`) | Pass |
| `/quote` redirects permanently to `/calculator` | Pass |
| Public booking: choose slot, book, confirmation page | Pass |
| Slot times shown in Dubai time with visitor's local time (browser set to London) | Pass |
| Customer reschedule and cancel through the emailed link | Pass |
| Booking creates CRM lead and appointment history | Pass |
| Double booking: 8 simultaneous inserts for one slot | Pass, 1 accepted, 7 rejected by the database |
| Anonymous database access to leads and pricing | Pass, denied |
| Calculator: restaurant serving the public gives mainland | Pass |
| Calculator: consultancy with international clients gives free zone (IFZA, DWTC, DUQE, Meydan for Dubai) | Pass |
| Calculator shows no price where no verified fee exists | Pass |
| Calculator save, reference number, PDF download | Pass |
| Enquiry form requires a contact method; submits; lead created | Pass |
| Spam trap field rejects submission | Pass |
| Admin: dashboard loads | Pass |
| Admin: create consultant with working hours | Pass |
| Admin: manual appointment, notes, reschedule, cancel | Pass |
| Admin: CRM lead view, log activity, change stage | Pass |
| Admin: verified fee without source URL is refused | Pass |
| Admin: unapproved payment plan cannot be activated | Pass |
| Admin: audit log records configuration changes | Pass |
| Public pricing shows the verified fee and not the unapproved plan | Pass |
| Consultant role blocked from pricing configuration, allowed in CRM | Pass |
| Client role blocked from all back-office pages | Pass |
| Signed-out visitor redirected to login | Pass |
| Reminder endpoint rejects calls without the secret; accepts with it | Pass |
| Mobile (iPhone 13 profile): no horizontal overflow on zone, booking, pricing, calculator pages; menu opens | Pass |
| Browser console errors during all flows | None from application code |

## Not tested

- Email delivery. Templates render and sends are logged, but the email provider cannot be reached from the build environment, so every send was recorded as failed locally.
- Google Meet link creation (no credentials).
- The live site, live Supabase project and production hosting.
- Screen-reader testing. New pages use labelled fields, table headers, focus outlines, a skip link and reduced decoration, but no assistive-technology pass was done.
- Performance measurement (Lighthouse) and cross-browser checks beyond Chromium.
- Analytics events: calls are in place, but the tag host is unreachable from the build environment.

## Known issues

- A hydration warning about the `<html>` colour-scheme attribute appears in the console. It predates this work and comes from the theme switcher.
- Calculator shortlists are rule-based on each zone's listed sectors. Review the top results for your most common customer types and tell us where your consultants would rank differently.
- Older pages (About, emirate pages, start, advisor) keep their previous styling.
