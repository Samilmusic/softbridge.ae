# softbridge.ae — site audit (2026-12-22)

## IMPORTANT: the live site was NOT reached

Every attempt to load https://softbridge.ae from this session failed, so nothing below was observed on the live site.

| Method | Result |
|---|---|
| `curl` via the session proxy (/, /robots.txt, /sitemap.xml, /llms.txt) | `CONNECT tunnel failed, response 403` — proxy: "this session's network settings don't allow this host" |
| WebFetch (same four URLs) | `getaddrinfo ENOTFOUND softbridge.ae` (host outside the session's allowed domains) |
| Playwright | Not attempted: it uses the same proxy that rejects the host |
| WebSearch `site:softbridge.ae` and `"softbridge.ae" Soft Bridge UAE company formation` | No softbridge.ae page returned; only unrelated lookalike names |

To do a real live audit, `softbridge.ae` has to be added to this session's allowed network hosts.

**What this document is instead:** a read of the repository source (`/home/user/softbridge.ae`, HEAD `84197d5` "Added promo section & fix", committed 2026-06-15). It shows what the site would serve *if production is deployed from this commit*. Whether live matches is unverified — live could be older, newer, or differ in content. "Broken link" findings are source-level deductions, not observed HTTP responses. Mobile rendering, performance, real HTTP status codes, and form/booking behaviour were not tested.

---

## 1. Pages and navigation (from source)

### Routes defined in `src/routes/`

In the requested list:
`/`, `/about`, `/quote`, `/start`, `/advisor`, `/remote-company-setup`, `/insights`, `/services/business-formation`, `/services/banking-preparation`, `/services/residency-relocation`, `/services/operational-support`, `/services/aml-compliance`, `/services/web-advertising`, `/services/uae-company-formation-locations`, `/dubai-company-formation`, `/sharjah-company-formation`, `/login`, `/sitemap.xml`, `/privacy-policy`, `/terms`, plus static `/robots.txt`, `/llms.txt`.

**NOT in the requested list:**

| Route | What it is |
|---|---|
| `/abu-dhabi-company-formation` | Emirate landing page |
| `/ajman-company-formation` | Emirate landing page |
| `/rak-company-formation` | Emirate landing page |
| `/fujairah-company-formation` | Emirate landing page |
| `/uaq-company-formation` | Emirate landing page |
| `/insights/<slug>` | 14 article pages (list below) |
| `/blog` | Redirects to `/insights` |
| `/resources` | Redirects to `/insights` |
| `/portal` | Authenticated client portal |
| `/admin` | Authenticated admin area |
| `/api/advisor/chat` | Server endpoint behind the AI advisor chat |

Features beyond plain pages: AI structure advisor (wizard, results, PDF, chat), quote engine with emailed quotation, consultation booking dialog, onboarding dialog, interactive UAE map, login + client portal, admin, floating WhatsApp action, light/dark theme toggle.

Article slugs (`src/lib/blog.ts`, published 2026-02-10 to 2026-06-04):
uae-company-setup-real-cost-2026, ifza-vs-shams-vs-rakez-2026, ifza-dubai-complete-setup-guide-2026, why-european-founders-move-business-to-uae, best-free-zones-in-dubai-for-startups, ifza-vs-meydan, uae-remote-company-setup, uae-corporate-bank-account, mainland-vs-free-zone, best-uae-setup-for-ecommerce, uae-business-setup-costs-2026, uae-visa-process-explained, banking-compliance-uae, best-free-zones-for-ai-tech-startups.

### Header nav (`src/components/site/Header.tsx`)
Home (`/#home`), About (`/about`), Services (`/#services`), Remote Setup (`/remote-company-setup`), AI Advisor (`/advisor`), Insights (`/insights`), FAQ (`/#faq`), Contact (`/#contact`); buttons to `/quote` and to `/login` (or `/portal` when signed in). No mega menu; service and emirate pages are not in the header.

### Footer (`src/components/site/Footer.tsx`)
- Navigation: Home, About, Services (`/#services`), Process (`/#process`), Solutions (`/#solutions`), Contact (`/#contact`)
- Services: Remote UAE Setup, Business Formation, Residency & Relocation, Banking Preparation, AML & Compliance, Web & Advertising, Operational Support
- Privacy Policy, Terms & Conditions; WhatsApp, LinkedIn, Instagram icons

Not linked from header or footer: `/quote` (header button only), `/start`, `/services/uae-company-formation-locations`, all seven emirate pages (reached from in-page sections only).

---

## 2. Address, phone, email, registration number, hours

All come from `src/lib/site.ts`:

| Field | Exact text |
|---|---|
| Name | `Soft Bridge FZE LLC` |
| Address | `26, Amber Gem Tower, Ajman, UAE` |
| Phone | `+971 50 242 9035` (links to `https://wa.me/971502429035`) |
| Email | `info@softbridge.ae` |
| Hours | `Mon–Fri: 9:00am–7:00pm` |
| Registration number | `262524808888` |

**The new office (Office 1017, Park Lane Tower, Business Bay, Dubai) appears nowhere in the source. "Business Bay" and "Park Lane" return zero matches.**

Where shown:

| Location | What |
|---|---|
| Footer (every page) | Address, phone, email, `Soft Bridge FZE LLC`, `Registration No: 262524808888`, and again `Reg. No: 262524808888` in the bottom bar; `© <year> Soft Bridge FZE LLC. All Rights Reserved.` |
| Home → Contact section | `Office` = address; `Phone / WhatsApp`; `Email`; `Working Hours` = `Mon–Fri, 9:00am–7:00pm` (hard-coded, punctuation differs from `site.ts`) |
| `/about` | "Registered & Recognized" block: Entity, `Registration No.`, `Recognition: IFZA — International Free Zone Authority`; Google Maps embed and link built from the Ajman address |
| `/privacy-policy` §1 and §17 | Registration No and email |
| `/terms` §1 and §18 | Registration No and email |
| `/login` | `Emails are sent from info@softbridge.ae` |
| `/portal` footer | Name, Registration No, email |
| Home JSON-LD (Organization) | `telephone: +971502429035`; `streetAddress: 26, Amber Gem Tower`, `addressLocality: Ajman`, `addressCountry: AE` |
| Transactional emails | `WhatsApp +971 50 242 9035`; sender default `Soft Bridge <noreply@softbridge.ae>` |
| `llms.txt` | No address or phone |

---

## 3. Published prices, packages, offers

### Home → Packages ("Simple Packages. No Confusion." / "Transparent pricing. No hidden fees. Pick what fits — upgrade anytime.")
- **Starter Setup — `From AED 4,999`**: UAE company formation; Trade license; Free tax registration support; Free professional website; Email support
- **All inclusive Business Structure — `From AED 18,900`** (Most Popular) — "Everything done for you — company, visa, banking, and digital presence. One package, zero surprises.": Company Formation & Trade License; Establishment Card; Emirates ID (EID); Residency Visa; Free Tax Registration Support; Free Professional Website; Free Bank Account Assistance; Dedicated Relationship Manager; Long-Term Operational Support
- **Remote Business Setup — `From AED 13,900`** (badge "No Travel Required"): Everything in Starter; Remote signing & document handling; Free Tax Registration Support; Banking preparation assistance; Priority advisor support; Free Professional Website; Dedicated Relationship Manager; Dedicated Email Support

The same three prices repeat on `/start`.

### `/start`
- Page title: `Start Your UAE Company From AED 4,999 — Soft Bridge`
- Badge: `Limited offer — Setup from AED 4,999` (no end date or conditions stated)
- Top banner: `European founders: Save up to 24% in corporate tax by relocating your business to UAE`
- Bullets: `0% Corporate Tax (vs up to 33% in Europe)`, `Remote Setup — No UAE Visit Required`, `Free Professional Website Included`, `Banking Preparation & Support`

### `/remote-company-setup` and home teaser
- `IFZA from AED 13,900`, `Meydan from AED 15,900`; also emitted as schema.org `Offer` prices 13900 / 15900 AED

### `PricingOffer` component (defined, not rendered on any route in this commit)
Starter UAE Setup `From AED 4,999`; Remote UAE Setup `From AED 13,900`; Premium UAE Structure `Custom Setup`; "Free Professional Website Included"; "Free UAE Tax Registration".

### Emirate pages (`src/lib/emirates.ts`) — per-zone "From" prices
Dubai: 12,900 / 34,340 / 12,500 / 11,500 / 25,000 / 14,000 / 22,000. Abu Dhabi: 15,000 / 17,500 / 12,500. Sharjah: 5,750 / 15,000 / 9,000. Ajman: 8,500. RAK: 11,500. Fujairah: 14,500 / 8,500. UAQ: 9,500. (All "From AED …"; zone names are in the file.)

### Interactive map (`UaeMap.tsx`)
About 27 zones each with a cost range and setup time, e.g. `AED 15,000 – 25,000`, `3 – 7 Days`, `2,000+ Activities`; lowest `AED 5,750 – 15,000`, highest `AED 40,000 – 120,000+`.

### `/quote` engine (`src/lib/quote-engine.ts`)
Estimate ranges for 8 jurisdictions (government fee + service fee), e.g. IFZA gov 12,500–18,500 + service 4,500–7,500; Dubai Mainland 15,000–25,000 + 6,500–9,500; DMCC 25,000–38,000 + 9,500–14,000; per-visa add 4,200–6,500 + 900–1,500.

### Price consistency issues
- Headline `From AED 4,999` is lower than every per-zone "From" figure on the site (cheapest zone listed: AED 5,750) and far below the quote engine's lowest total (SHAMS about AED 13,500). The basis for 4,999 is not stated anywhere.
- "No hidden fees" sits next to "From" pricing with no inclusions/exclusions on government fees.
- Blog articles contain 115 further AED figures, not cross-checked here.

---

## 4. Claims that look unverifiable

| Claim (exact text) | Where | Note |
|---|---|---|
| `5+ Years of Regional Experience`, `10+ Countries Served`, `100+ Successful Projects`, `250+ Businesses Supported` | Home hero counters | No source given |
| `With 15+ years of combined UAE experience…` | Every service page (shared layout) | Conflicts with "5+ Years" on home |
| `15+ years combined UAE business setup experience` | /services/business-formation | Same conflict |
| `15+ years of UAE operational experience across industries` | /services/operational-support | Same conflict |
| `Founders from 10+ countries trust Soft Bridge.` | /start | Conflicts with next row |
| `Founders from 40+ countries incorporate without boarding a flight to Dubai.` / `40+ countries served` | /remote-company-setup | Conflicts with "10+" |
| `Direct relationships with 40+ Free Zones and Mainland authorities` / `40+ Jurisdictions — Direct relationships across Mainland and Free Zones.` | /services/business-formation | Unsubstantiated |
| `Soft Bridge was recognized by IFZA as a Top Performing Partner of the Month…`, `Top Performing Partner`, `Awarded by IFZA Dubai`, heading `Trusted Performance. Recognized Results.` | Home → Recognition (with photo `ifza-recognition.jpg`) | No month/year given; needs IFZA evidence on file |
| `Recognition: IFZA — International Free Zone Authority` under "Registered & Recognized" | /about | Reads like an accreditation |
| Testimonials: `Mariam A. — Founder, Logistics Startup`, `Daniel K. — Director, Tech Consultancy`, `Yusuf R. — Managing Partner, Trading Co.` under `Trusted by Founders Who Value…` | Home | First name + initial, no company, hard-coded in source; look like placeholders |
| `Save up to 24% in corporate tax` / `0% Corporate Tax (vs up to 33% in Europe)` | /start | The same page's FAQ says "UAE has a 9% corporate tax with significant exemptions" — contradictory |
| `73%` on a floating dashboard card | /start | Decorative figure with no meaning stated |
| `Higher Acceptance Rates` | /services/banking-preparation | No rate given (the page does correctly say approval is never guaranteed) |
| `Zero Missed Deadlines`, `Lifetime Support Philosophy` | /services/operational-support | Absolute claims |
| `Limited offer` | /start | No deadline |
| Team: `CHAI — CEO`, `SAMIL — Manager`, `ALI — Sales`, `MAHI — Documents Processing` | /about | First names only |
| Map figures such as `2,000+ Activities`, `GDP Rank #1`, `Visitors 1.1M+` | Interactive map | Unsourced |

No "official partner" / "authorised agent" badge wording was found other than the IFZA items above. The privacy policy has a "No Government Affiliation" section.

---

## 5. SEO (from source)

**Global defaults (`__root.tsx`)**: title `Soft Bridge FZE LLC — UAE Business Consulting`; description `Soft Bridge FZE LLC helps founders establish compliant, scalable businesses in the UAE — company setup, residency, banking, AML compliance, and digital growth.`; og/twitter tags; `<html lang="en">`. Google tag `AW-17068071714` and GA4 `G-S2RFBC6LF0` load on every page with no consent banner found.

| Page | Title | Canonical | JSON-LD |
|---|---|---|---|
| / | Soft Bridge FZE LLC — Business Infrastructure in the UAE | `https://softbridge.ae` | Organization, FAQPage |
| /about | About Soft Bridge — UAE Business Infrastructure | none | none |
| /advisor | AI UAE Structure Advisor — Soft Bridge FZE LLC | none | none |
| /quote | Get a UAE business setup quote — Soft Bridge FZE LLC | none | none |
| /start | Start Your UAE Company From AED 4,999 — Soft Bridge | none | none |
| /remote-company-setup | Remote UAE Company Setup + Corporate Bank Account — Soft Bridge | yes | Service + 2 Offers |
| /services/business-formation | UAE Business Formation — Mainland & Free Zone | yes | none |
| /services/banking-preparation | UAE Banking Preparation — Business Account Setup \| Soft Bridge | yes | none |
| /services/residency-relocation | UAE Residency & Relocation — Investor Visa, Emirates ID, Family \| Soft Bridge | yes | none |
| /services/operational-support | UAE Operational Support — Renewals, Compliance & Growth \| Soft Bridge | yes | none |
| /services/aml-compliance | UAE AML & Compliance — Tax, UBO, ESR, KYC \| Soft Bridge | yes | none |
| /services/web-advertising | Web, AI & Advertising — Digital Infrastructure \| Soft Bridge | yes | none |
| /services/uae-company-formation-locations | UAE Company Formation Locations — Mainland & Free Zones | yes | none |
| 7 emirate pages | from `emirates.ts`, e.g. `Dubai Company Formation — Free Zones & Mainland` | **none** | none |
| /insights/<slug> | per-article SEO title | yes | Article |
| /privacy-policy, /terms | `Privacy Policy — Soft Bridge FZE LLC`, `Terms & Conditions — Soft Bridge FZE LLC` | none | none |
| /login, /insights index | inherit the global default (not confirmed to set their own) | none | none |

Gaps:
- **No hreflang anywhere.**
- No canonical on /about, /advisor, /quote, /start, the 7 emirate pages, legal pages.
- No `LocalBusiness`/`ProfessionalService` schema, no opening hours, no geo, no `sameAs`, no `BreadcrumbList`.
- Organization JSON-LD logo is `https://softbridge.ae/assets/logo-sb-DRVC3-NY.webp` — a hard-coded build hash that will 404 after any rebuild that changes the hash.
- `og:image` is a Lovable preview screenshot on an `r2.dev` bucket (`…lovable.app-1779981894540.png`), not a brand image on the domain.
- Testimonials carry no Review schema (correct, given they are unverified).

**Sitemap (`/sitemap.xml`, generated)**: 25 static URLs + 14 article URLs. Covers all public pages. Issues: includes `/blog` and `/resources`, which are redirects; no `lastmod` on static pages; no image or hreflang entries.

**robots.txt**: `Allow: /`; `Disallow: /portal`, `/admin`, `/login`, `/_authenticated`; sitemap declared.

**llms.txt**: present; lists pages, services, and all 7 emirates. States "40+ Free Zones" and "cinematic client portal".

---

## 6. Broken or non-functional items (deduced from source, not observed)

1. **Footer LinkedIn and Instagram icons are `href="#"`** — dead placeholders on every page.
2. **`/packages` does not exist** but is linked twice from `PricingOffer.tsx` ("Explore Starter Setup", "Start Your Setup"). The component is not mounted on any route in this commit, so it is a latent 404 rather than a visible one.
3. Footer anchors `/#process` and `/#solutions`: `#solutions` id was not confirmed to exist on the home page — check live.
4. Sitemap lists redirecting URLs (`/blog`, `/resources`).
5. Home Contact hours are hard-coded separately from `SITE.hours`.
6. Inconsistent statistics (5+ vs 15+ years; 10+ vs 40+ countries) and tax claims (0% vs 9%).
7. Address shown is Ajman; the Dubai Business Bay office (opening 2026-12-25) is absent from footer, contact, about map, and JSON-LD.
8. Phone number is a mobile linked only to WhatsApp; there is no `tel:` link or landline.
9. A `.env` file is committed in the repo root (contents not inspected here) — worth a separate check that it holds only publishable keys.

Not testable from here: booking, quote email, advisor chat, login, portal, calendar, real 404/500 behaviour, mobile layout, Core Web Vitals.

---

## 7. Languages

English only. `<html lang="en">`, no language switcher, no i18n library, no Arabic/RTL, no hreflang, no translated routes.
