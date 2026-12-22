# Northern Emirates free zones – research notes

Companion to `free-zones-northern.json`. Research date: 2026-12-22.

## How the data was gathered (read first)

- Direct page loads of the zones' websites were **not possible** in this session: every official host (spcfz.com, shams.ae, saif-zone.com, hfza.ae, srtip.ae, afz.ae, amcfz.ae, rakez.com) failed to resolve because it is outside the session's allowed network domains.
- All facts and prices were therefore taken from **web-search excerpts of the zones' own pages** (search restricted to the official domains). Every `publishedPricing` entry points to an official-domain URL, but the figure was seen in a search excerpt, not on the live page.
- Consequence: before any price is shown publicly on softbridge.ae, open each `sourceUrl` and reconfirm the figure, its VAT treatment and its inclusions. To let an agent do this, the official hosts must be added to the environment's allowed network domains.
- No figure was estimated. Third-party consultancy prices were ignored.

## Zones included (17)

Sharjah: spc-free-zone, shams-sharjah-media-city, saif-zone, hamriyah-free-zone, srtip, sharjah-healthcare-city, usa-regional-trade-center
Ajman: ajman-free-zone, ajman-media-city-free-zone, ajman-nuventures-centre-free-zone
Ras Al Khaimah: rakez, rak-icc (offshore), innovation-city-rak, rak-maritime-city
Umm Al Quwain: uaq-free-trade-zone
Fujairah: fujairah-free-zone, creative-city-fujairah

## Dropped / not listed as separate entries

| Candidate | Decision | Reason |
|---|---|---|
| RAK Digital Assets Oasis (RAK DAO) as its own entry | Merged into `innovation-city-rak` | RAK DAO relaunched as **Innovation City**; official site is now innovationcity.com and the government entity is the Innovation City Authority. Old rakdao.com pages still show overlapping prices. Source: https://www.rakmediaoffice.ae/en/media-center/press-releases/rak-digital-assets-oasis-relaunches-as-innovation-city/ |
| Fujairah Oil Industry Zone (FOIZ) | Dropped | Official site (https://foiz.gov.ae/) describes a body created by Law No. 4 of 2011 to develop and regulate Fujairah's hydrocarbon sector (terminals, land, HSE). No evidence it issues general trade licences, visas or office packages; one 2026 third-party review of its service catalogue says it does not. It is relevant for VAT designated-zone status only. Re-add only if FOIZ confirms a company licensing route. |
| Sharjah Communication Technologies Free Zone (COMTECH), Kalba | Dropped (watch list) | Created by Emiri decree in July 2024 under the Sharjah Communications Technologies Authority; master plan approved. No official confirmation found that licensing has opened, and no official licensing site. Source: https://wam.ae/en/article/b3xy2rc-sharjah-ruler-establishes-sharjah-communication |
| Al Zawraa Free Zone (Ajman) | Dropped | Named only in the 2021 decree creating the Ajman Free Zone Authority; no operating zone, website or licensing activity found. |
| RAK Free Trade Zone, RAK Investment Authority (RAKIA), RAK Media City | Dropped as duplicates | Legacy Ras Al Khaimah zones consolidated under RAKEZ. Not re-verified against a source in this session (general knowledge). |
| IFZA | Dropped (out of scope) | Formerly associated with Fujairah; now a Dubai free zone. |
| Sharjah Food Park | Dropped as duplicate | A facility/cluster inside existing zones (Hamriyah publishes a Food Park brochure; SAIF Zone also markets a food cluster), not a separate licensing authority. |
| Ajman Free Zone "offshore" | Not separate | An offshore company product of Ajman Free Zone, listed inside `ajman-free-zone` licence types. Details and fees were not verified. |

## Naming clarifications

- **SPC Free Zone** = Sharjah Publishing City Free Zone, subsidiary of the Sharjah Book Authority. Current official domain is **spcfz.ae** (spcfz.com did not resolve).
- **Shams** = Sharjah Media City Free Zone. Marketing subdomain startwith.shams.ae carries current package prices.
- **SRTIP / SRTI Park / SPARK** = same park; SPARK is a package/landing-page brand.
- **Ajman Free Zone**: official domain is now **afz.gov.ae** (afz.ae still hosts older PDFs). Authority name appears as both "Ajman Free Zone Authority" and "Free Zones Authority of Ajman"; Emiri Decree No. 8 of 2021 puts Ajman Media City under the same umbrella. A subdomain ajmanmediacity.afz.gov.ae exists, which suggests growing integration, but no merger decree was found.
- **Ajman NuVentures Centre Free Zone (ANCFZ)** is the trading name of the free zone created as the "Ajman Centre for New Projects" (Emiri Decree No. 15 of 2023, announced January 2024). It is separate from Ajman Free Zone.
- **RAK ICC** is an offshore/international company registry, not a free zone. The schema has no type field, so the flag is carried in `activitiesNote` ("Type: offshore") and `sectors[0] = "Offshore"`.
- **RAK Maritime City**: authority re-constituted by Emiri Decree No. 16 of 2023; markets through RAK Ports (rakports.ae). The domain rmc.ae is an unrelated Dubai-based portal – do not link it.
- **Creative City (Fujairah)**: official authority site is creativecity.ae. Do not confuse with the consultancy "Creative Zone" (creativezone.ae), which is a competitor/agent.
- **Fujairah Free Zone**: site spells it "Fujairah Freezone Authority"; renewal portal is on fujairahfreetradezone.com.

## Uncertainties to resolve before publication

1. **Established years not confirmed by a session source** (general knowledge): SRTIP 2016, RAKEZ 2017, Fujairah Free Zone 1987, Ajman Media City 2018. Left `null` where not confident: Sharjah Healthcare City, RAK ICC, Creative City. UAQ FTZ: official pages say both 1986 and 1987.
2. **USARTC**: usartc.com is live and says it issues free zone licences from AED 11,500, but the issuing authority is not stated. It began in 2012 as a Sharjah Chamber public-private partnership. Confidence low; `authority` is null. Confirm before listing, or remove.
3. **RAK Maritime City**: no licence types, fees, visa or shareholder rules verified from an official source; legal forms (FZE/FZC/branch) appear only on third-party sites and were left out. Confidence low.
4. **Conflicting figures on the zones' own pages**:
   - SPC: one-visa package shown as AED 13,165 / 13,175 / 14,290 / 14,990 on different pages (only the AED 14,990 promotion was recorded); visa cap 20 / 25 / unlimited; shareholders 5 / 7 / 100.
   - Shams: AED 5,750 vs AED 5,760 entry price; visa quota 6 / 12 / 50.
   - Innovation City: Growth AED 22,550 vs 22,850; Growth visa cap 4 vs 8.
   - ANCFZ: shareholders "up to 50" vs "unlimited"; "from AED 1,222" is a Tabby instalment, not a package price.
   - AMCFZ: Arabic "Silver Premium" AED 21,500 (4 visas) not in the English package list; Founders package has no visible price.
   - Hamriyah: FAQ "basic licence AED 11,000" vs itemised indicative fees on the infrastructure page.
   - SRTIP: launch-offer AI prices (AED 2,225–6,250) were excluded as time-limited; pages are over a year old.
5. **Creative City prices** come from an indexed copy of the homepage that may be about three years old.
6. **SAIF Zone**: only undated promotional warehouse packages were recorded. Licence fees in 2018–2019 forms (e.g. AED 7,500 commercial licence) were excluded as stale.
7. **Dual licence / mainland**: verified only for SPC (Sharjah mainland scope, per its FAQ) and RAKEZ (issues its own non-free zone licences). All others are `null`, meaning "not found", not "not available".
8. VAT: most zone prices are quoted exclusive of 5% VAT; this was not confirmed zone by zone.

## Brand / logo usage policies

| Zone | Published policy | URL |
|---|---|---|
| Shams | Yes – brand guidelines PDF (logo versions, clear space, the government-emblem version is issued only via Shams marketing). Supplier terms forbid using Shams trademarks in advertising without written consent. Partner programme page exists. | https://www.shams.ae/hubfs/Shams%20Brand%20Guidelines-2.pdf?hsLang=en ; https://www.shams.ae/supplier-terms-conditions ; https://startwith.shams.ae/partner-with-shams/ |
| SPC Free Zone | No logo guide found. Website terms: site materials are SPC intellectual property and may not be copied or redistributed without prior written consent. Referral terms: participants must not infringe SPC brand, logos or trademarks. Partner portal exists. | https://www.spcfz.ae/terms-conditions/ ; https://www.spcfz.ae/wp-content/uploads/2024/07/SPC-Free-Zone-Referral-TnCs-2024-2.pdf ; https://www.spcfz.ae/partner-portal/ |
| All other zones | No published brand or logo usage policy found. | – |

Working rule for the directory: use zone names as plain text; do not display any zone logo or imply an "authorised partner/agent" status without written permission or a signed channel-partner agreement with that zone.
