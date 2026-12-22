# Soft Bridge expansion: research, strategy, build and QA report

Prepared 22 December 2026 on branch `claude/business-expansion`. Nothing in this branch has been deployed, and the database migration has not been applied to production.

## Read this first

1. **Competitor and authority websites could not be opened from the build environment.** Its network only reaches code-hosting and package hosts. All competitor and free-zone research therefore comes from search-engine result text, not from the live pages. Every price and feature in `docs/research/` is marked "snippet, unverified".
2. Because of that, **the site publishes no researched price.** The 116 price points found are in `docs/research/pricing-to-verify.json` for staff to check against the authority's page and enter in the admin screen. A fee appears publicly only once it has a source URL and a verification date.
3. The live softbridge.ae site could not be opened either. The audit is of the repository source. Whether production matches this repository is unconfirmed.
4. The registered address (26, Amber Gem Tower, Ajman) and registration number were left unchanged. The Business Bay address is presented as the customer-facing office.

Supporting files: `docs/research/` (raw research), `docs/strategy/05-service-classification.md` (every service with its delivery label), `docs/QA-REPORT.md` (tests run and results).

---

## 1. Competitor research

Ten named competitors and seventeen further firms were researched. Detail per competitor, with the search-result URLs, is in `docs/research/competitors-batch-1.md` and `competitors-batch-2.md`.

Additional competitors identified: businesslinkuae.com, avyanco.com, emirabiz.com, flyingcolour.net, startanybusiness.ae, dhanguard.com, kwsme.com, aaconsultancy.ae, connectgroup.co, thevistacorp.com, arnifi.com, bcl.ae, generisonline.com, uae-eu.com, jbconsultants.ae, bestaxca.com, spcfz.ae.

### Comparison matrix (from search results, unverified)

| Competitor | Lowest advertised price seen | Online calculator | Instalments advertised | Online booking seen | Client portal seen | Notable tactic |
|---|---|---|---|---|---|---|
| Shuraa | Mainland professional AED 18,500 | Yes | Not seen | No | No | Very broad service list, many landing pages |
| Virtuzone | Free zone ~AED 12,900; mainland no-visa AED 14,999 | Yes | Via FAB / Emirates NBD card plans | No | No | Referral programme, bank partnerships |
| Creative Zone | Meydan packages 12,500 / 14,350 / 18,050 | Yes | 0% card instalments, 3–12 months, UAE cards | No | No | Packages mirror the zone's own tiers |
| Commitbiz | Mainland from AED 18,000 | Not seen | Not seen | No | No | Large content library |
| Business Setup Worldwide | Not clear | Not seen | Not seen | No | No | Multi-country positioning |
| Decisive Zone | Free zone ~AED 12,900 | Yes | Not seen | No | No | Calculator-led acquisition |
| Riz & Mona | Varies by page | Yes | Not seen | No | No | Many per-zone pages |
| Aurion | Offshore from AED 7,500 | Not seen | Not seen | No | No | Offshore and banking focus |
| Sovereign Group | Not published | No | No | No | No | Trust, wealth and multi-jurisdiction advisory |
| Meydan Free Zone (direct) | 12,500 / 14,350 / 18,050; Fawri from 15,000 | Yes | 0% instalments; Tabby / Tamara | Fully online application | Yes (own portal) | 60-minute licence product |
| Arnifi | Not clear | Not seen | Not seen | Not seen | Compliance dashboard | Price-match promise |
| BCL | Itemised fee pages | Not seen | Not seen | Not seen | Not seen | "vs Shuraa" comparison page |

"Not seen" means not visible in search results, not confirmed absent.

### What this means for Soft Bridge

- **Price transparency is the open ground.** Competitors lead with a "from" price whose inclusions differ page to page. Itemised quotations (authority fee, service charge, VAT, renewal) are rare.
- **No consultancy showed real-time consultation booking or a client portal.** Soft Bridge now has both.
- **Instalments exist only for UAE card-holders** (bank card plans, Tabby, Tamara). No firm showed a first-party plan for non-resident founders, who are Soft Bridge's core customers. This is a real gap, but it carries credit risk and needs approval before it is offered.
- Calculators are common. Soft Bridge's differs by showing only verified fees and giving reasons for each recommendation.

## 2. Service inventory

The site now lists 74 corporate services in six categories and 23 digital solutions. Full list with delivery labels: `docs/strategy/05-service-classification.md`.

| Category | Services | Direct | Partner | Regulated |
|---|---|---|---|---|
| All corporate services | 74 | 32 | 18 | 24 |
| Digital solutions | 23 | 4 in production | 6 delivered as a service | 13 built to order |

Each service page states who delivers it. Partner and regulated services are worded as coordination, not as something Soft Bridge performs or controls.

## 3. Pricing comparison

Indicative competitor figures are in the matrix above and in the research files. They are not reliable enough for publication: the same product showed different prices on different pages, and some pages were years old.

Soft Bridge's own published packages (unchanged, from the existing site): Starter Setup from AED 4,999; All-inclusive Business Structure from AED 18,900; Remote Business Setup from AED 13,900.

**Flag for the owner:** the AED 4,999 starter price is well below every free-zone price seen in research (roughly AED 12,000 and up for a licence). Please confirm exactly what AED 4,999 buys and enter its exclusions in the admin package editor, otherwise it risks being a misleading starting price.

## 4. Gap analysis

| Area | Before | Now | Still missing |
|---|---|---|---|
| Jurisdiction coverage | 7 emirate pages | 43 free-zone/offshore profiles, 7 mainland guides | Verified fees per zone; authority logos (permission needed) |
| Industry guidance | None | 40 industry guides, regulated ones marked | Staff review of each guide |
| Services | 6 service pages | 74 services with delivery labels | Partner agreements for 18 partner services |
| Booking | Dialog with a fixed, invented slot list | Real availability, double-booking protection, reschedule/cancel link, reminders | Consultants and hours entered; Google credentials for Meet links |
| Calculator | Quote form with unsourced fee ranges | Rule-based recommendation, verified fees only, PDF, CRM capture | Verified fee data |
| CRM | Admin table of requests | Pipeline, lead detail, activities, follow-ups, dashboard | WhatsApp API integration; email sequences |
| Pricing admin | Hard-coded | Admin-managed fees, packages, plans, promotions | Data entry |
| Languages | English | English; consultation language choice EN/AR/FA | Arabic and Persian site translation with RTL |
| Office | Ajman address | Business Bay address throughout, office page with map | Verified Google Business Profile link; office photographs |

## 5. Regulatory and operational requirements

Detail and sources: `docs/research/uae-regulatory-facts.md` (also from search results; confirm with a UAE-qualified adviser).

- **AML:** corporate service providers are designated non-financial businesses under UAE AML law (Federal Decree-Law 10/2025 per research). Soft Bridge is likely in scope: goAML registration, a compliance officer, customer due diligence and record keeping. Confirm current status.
- **Licensed activities:** accounting, audit, tax agency, legal services, insurance, real estate brokerage, recruitment and immigration typing each need their own licence or registration. These are labelled "partner" on the site. Do not move them to "direct" without the licence.
- **Banking:** no guarantee or implied influence over account opening. The site says so on the homepage, FAQ, calculator and banking pages.
- **Payment plans and credit:** offering instalments on authority fees means Soft Bridge funds them up front. Third-party financing must come through a licensed provider. Nothing is advertised until a plan is marked approved in admin.
- **Advertising claims:** unverifiable testimonials were removed from display. Statistics on the About page ("250+ businesses", "15+ years") and the IFZA "Top Performing Partner of the Month" recognition remain and need evidence on file and, for IFZA, a date.
- **Data protection:** leads and bookings hold personal data. The privacy policy should be updated to describe the booking system, reminders and CRM.
- **Brand use:** no authority logos are used. Zones are shown with typographic monograms. Obtain written permission or partner brand kits before adding logos.
- **Tax facts shown on site:** corporate tax 0% to AED 375,000 and 9% above; VAT 5%, mandatory registration at AED 375,000. The `/start` page's "0% corporate tax" and "save up to 24%" claims were corrected.

## 6. Commercial opportunity assessment

| Opportunity | Why | Classification |
|---|---|---|
| Itemised, verified pricing | Clear differentiator; low cost | Ready to launch after fee verification |
| Online consultation booking | No consultancy showed it | Ready to launch after consultants are entered |
| Setup calculator with saved estimates | Lead capture with intent data | Ready to launch |
| Industry and free-zone SEO pages | 90 new indexable pages | Ready to launch after staff content review |
| Annual compliance retainer (renewals, tax filing, UBO, bookkeeping) | Recurring revenue from every formed company | Requires partner onboarding (licensed accountant / tax agent) |
| PRO and visa packages | High repeat volume | Ready to launch for direct items |
| Deposit-and-balance payment plan on the service charge only | Low risk; improves conversion | Requires commercial validation |
| Instalments for non-residents | Unserved gap | Requires commercial validation and, if financed, a licensed provider |
| Banking introductions | Strong demand | Requires partner onboarding; never guaranteed |
| Insurance, real estate, recruitment referrals | Referral income | Requires regulatory approval or licensed partner |
| Digital products (CRM, booking, portal) sold to clients | Working examples exist on this site | Requires product development to package for third parties |
| Arabic and Persian site | Core audience | Requires product development (translation) |

## 7. Website architecture

Public routes added: `/free-zones`, `/free-zones/{zone}`, `/mainland`, `/mainland/{emirate}`, `/industries`, `/industries/{industry}`, `/services`, `/services/{service}`, `/digital-solutions`, `/digital-solutions/{solution}`, `/book-consultation`, `/booking/manage`, `/calculator`, `/pricing`, `/dubai-office`, `/contact`, `/faq`. `/quote` now redirects to `/calculator`.

Staff routes added: `/admin/dashboard`, `/admin/consultations`, `/admin/crm`, `/admin/config`. The existing `/admin` (cases) and `/portal` are unchanged apart from links.

Existing pages kept: About, emirate formation pages, remote setup, advisor, insights, start, privacy, terms, login, portal.

Design: one restrained system (`sb-*` classes in `src/styles.css`), solid header with mega menu, dark footer, no gradients or decorative animation on new pages. Older pages retain their previous styling and should be migrated gradually.

SEO: canonical, Open Graph, breadcrumb and FAQ structured data on new pages; Organization and office structured data with the Business Bay address; sitemap covers 168 URLs; `llms.txt` updated.

## 8. Database architecture

One additive migration: `supabase/migrations/20261222120000_business_platform.sql`. It creates no changes to existing tables.

- Booking: `consultants`, `consultant_hours`, `blocked_periods`, `booking_settings`, `appointments`, `appointment_events`
- CRM: `leads`, `lead_activities`, `calculator_submissions`
- Commercial config: `pricing_items`, `service_packages`, `payment_plans`, `promo_codes`, `revenue_entries`
- Control: `audit_log`, `request_log` (rate limiting)

Security model: row-level security on every table; anonymous users have no access; the public site reaches data only through validated server functions; staff read through role policies; pricing, revenue and audit data are admin-only. Double booking is prevented by a database exclusion constraint, not only by application code. Reschedule/cancel links carry a random token stored only as a hash.

## 9. Revenue and recurring-revenue strategy

1. **Formation as the entry product**, priced transparently.
2. **Attach at formation:** visa, establishment card, bank file preparation, tax registration. The calculator and booking form already capture these needs.
3. **Annual retainer** from year two: licence and lease renewal, corporate tax return, VAT returns, UBO upkeep, bookkeeping. Package it in admin as an "annual bundle" once the accounting partner is signed.
4. **Monthly subscriptions:** PRO retainer; website care, CRM and hosting for digital clients.
5. **Referral income** from licensed partners (insurance, real estate, banking introductions) where permitted and disclosed.
6. **Renewal reminders** driven from the CRM follow-up date; an automated renewal calendar is a later build.

The dashboard tracks leads by source, win rate, consultation-to-sale rate, no-shows, revenue, margin, receivables and monthly recurring revenue once revenue entries are recorded.

## 10. Pricing and payment strategy

- Quote in nine lines: government fees, licence and registration, visa costs, office, third-party fees, service charge, VAT, optional services, annual renewal.
- Publish only verified fees with source and date. Re-verify on a schedule; set "valid until" so stale fees drop off automatically.
- Do not claim to be cheapest. Compete on clarity and on showing the second-year cost.
- Record internal cost and minimum price per item (private fields) so discounts cannot go below margin.
- Suggested first plan, pending approval: 50% deposit and balance before licence issue, applied to the service charge only, with authority fees paid in full before submission.
- Corporate and multi-company pricing: handle by quotation until volumes justify a published tier.
- Promotions are recorded for consultants to apply; none are redeemable on the public site.

## 11. Implementation roadmap

**Before launch (owner actions, about one to two weeks)**
1. Review this branch on a preview deployment and approve.
2. Apply the migration to the production database.
3. Add consultants and working hours in `/admin/consultations`.
4. Verify and enter fees for the top five zones (IFZA, Meydan, SPC, RAKEZ, Ajman) and Dubai mainland.
5. Enter package exclusions; confirm the AED 4,999 starter scope.
6. Set server secrets: `CRON_SECRET`, and Google Calendar credentials if automatic Meet links are wanted. Schedule a call to `/api/cron/reminders` every 15 minutes.
7. Confirm AML registration status and update the privacy policy.

**First month**
8. Staff review of free-zone and industry content.
9. Google Business Profile for the Business Bay office; replace the map search link with the verified place link; add real office photographs.
10. Decide on the registered address.
11. Sign accounting/tax and banking partners; publish the annual retainer.

**Quarter one**
12. Arabic and Persian translation with right-to-left layout and hreflang.
13. WhatsApp Business API for confirmations and reminders.
14. Approve and publish the first payment plan.
15. Migrate older pages to the new design system.

**Later**
16. Authority logos with permission. Zoom and Teams link creation. Automated renewal calendar. Packaging digital products for client sale.

## Unresolved items and dependencies

| Item | Type | Needed from |
|---|---|---|
| Competitor and authority pages not opened; all research from search results | Research limit | Re-run with network access, or staff verification |
| No verified fees in the database | Data | Staff |
| Migration not applied; branch not deployed | Approval | Owner |
| No consultants configured, so booking page shows a call-back form | Data | Admin |
| Google Meet link creation written but never run against Google | Missing credential | Google OAuth client and refresh token |
| Zoom and Teams links are not created automatically; staff paste the link | Incomplete feature | Decision / build |
| WhatsApp confirmations and reminders not built; email only | Incomplete feature | WhatsApp Business API account |
| Reminder emails need an external scheduler | External dependency | Hosting cron |
| Email sending not exercised end to end (provider unreachable from build environment) | Untested | Check on preview |
| Arabic and Persian site not translated | Incomplete feature | Translation |
| Office map uses a search link, not a verified listing | External dependency | Google Business Profile |
| No office photographs | Content | Owner |
| Authority logos not used | Permission | Each authority |
| Testimonials hidden; statistics and IFZA recognition unverified | Evidence | Owner |
| AED 4,999 starting price scope unclear | Commercial | Owner |
| Payment plans: none approved | Commercial / regulatory | Management |
| Partner services have no signed partners recorded | Partner onboarding | Management |
| AML/DNFBP status unknown | Regulatory | Compliance |
| Registered address unchanged | Legal decision | Owner |
| Repository has no lockfile; a fresh install pulls incompatible versions | Engineering | Commit a lockfile from the Lovable/bun environment |
| `.env` is committed (public Supabase URL and publishable key only) | Engineering hygiene | Optional cleanup |
| Admin notification email defaults to a Yahoo address | Config | Set `ADMIN_NOTIFY_EMAIL` |
| Other Soft Bridge repositories not audited for existing digital products | Scope | On request |
| Old pages keep the previous visual style | Design debt | Later phase |
| Privacy policy does not yet describe booking and CRM processing | Legal | Owner |
