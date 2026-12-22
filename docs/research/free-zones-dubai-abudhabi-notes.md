# Free zones in Dubai and Abu Dhabi: research notes

Companion to `free-zones-dubai-abudhabi.json` (29 zones: 24 Dubai, 5 Abu Dhabi). Researched 2026-12-22.

## How the data was gathered (read this first)

- Direct page fetches to the zones' websites were blocked by this session's network allowlist. Every figure was therefore read from **search-engine extracts of the official pages**, restricted to each zone's own domain, not from the rendered page itself.
- Consequence: each `publishedPricing` row names the official URL the figure was attributed to, but **nobody has opened that page and seen the number in place**. Click through every `sourceUrl` before any price goes on the public site.
- Several official pages were flagged as old by the search tool (for example the DUQE pricing page, Jafza fee guides, the Expo Multi page). Prices may have changed.
- `established` years come from general knowledge and were not re-verified this session. Where I was not confident the value is `null` (DUQE, Masdar City Free Zone, ADAFZ).
- No third-party (consultancy) prices were recorded anywhere.

## Zones dropped, and why

| Candidate | Decision | Reason |
|---|---|---|
| Dubai Multi Commodities Centre vs DMCC | Merged | Same entity; one entry, slug `dmcc`. |
| Dubai Gold & Diamond Park | Dropped as a stand-alone zone | Not a free zone authority in its own right. Since a September 2020 agreement between Jafza and Emaar Malls, businesses there are licensed by Jafza. Mentioned inside the `jafza` entry. Source: https://www.jafza.ae/resource-centre/media/news/jafza-signs-agreement-with-emaar-malls-to-extend-its-expertise-beyond-jebel-ali/ |
| Dubai Textile City | Dropped | No official website or licensing authority of its own could be found. Secondary sources describe it as a TEXMAS / PCFC joint venture administered through Jafza. Could not confirm it issues new licences. |
| Dubai Auto Zone / DUCAMZ (Dubai Cars and Automotive Zone) | Dropped | No official site or current primary source found; searches returned nothing on its present status. Historically a PCFC/Jafza-administered re-export car zone at Ras Al Khor / Al Aweer. Re-check before listing. |
| KIZAD and ZonesCorp | Merged | Both now sit under KEZAD Group (AD Ports Group); one entry, slug `kezad`. Most former ZonesCorp industrial cities are non-free-zone (mainland) areas. |
| Creative Media Authority vs twofour54 | Merged | CMA is the regulator (successor to the Media Zone Authority - Abu Dhabi); twofour54 is the campus/operator brand. One entry, slug `twofour54`. |
| Dubai Industrial City | Not included | TECOM district but not a free zone (mainland licensing). |
| Free zone under Dubai Decree No. 52 of 2025 (Al Aweer First) | Not included | Created 17 November 2025 on a single plot, apparently for markets that Dubai Municipality may outsource to DP World; Jafza legislation applies. The decree gives it no name and no licensing channel was found. Source: https://dlp.dubai.gov.ae/Legislation%20Reference/2025/Decree%20No.%20(52)%20of%202025%20Establishing%20a%20Free%20Zone.html |
| Al Selmiyyah Defence Industrial Free Zone (Abu Dhabi) | Not included | Announced 6 May 2026 by Tawazun Council and AD Ports Group; still at development stage, no licensing process published. Source: https://www.adportsgroup.com/en/news-and-media/2026/05/06/ad-ports-group-to-develop-al-selmiyyah-defence-industrial-free-zone |

## Zone added beyond the candidate list

- **Expo City Dubai Free Zone** (`expo-city-dubai`), regulated by Expo City Dubai Authority, with published package prices.

## Naming and duplicate clarifications

- **IFZA** is in **Dubai**, inside Dubai Silicon Oasis (addresses given as Dubai Digital Park and IFZA Business Park). It began as a Fujairah zone and relocated to Dubai (move date from general knowledge, about 2020, not re-verified). It is a separate licensing brand from DSO itself, even though both sit in the same district.
- **DIEZ** (Dubai Integrated Economic Zones Authority) is the parent of DAFZ, Dubai Silicon Oasis and Dubai CommerCity. Each keeps its own entry.
- **TECOM / DDA**: nine districts (Internet City, Media City, Knowledge Park, d3, Science Park, Production City, Studio City, International Academic City, Outsource City) share one regulator, the Dubai Development Authority, and one fee framework. TECOM Group is the commercial operator. Dubai Production City was formerly IMPZ; Dubai Science Park merged DuBiotech and Enpark.
- **International Humanitarian City** now brands itself **Dubai Humanitarian** (authority: Dubai Humanitarian Authority). The rename date was not found. Slug is `dubai-humanitarian`.
- **Dubai South** entities carry the DWC suffix (Dubai World Central). Its digital start-up platform is Dubai South Business Hub (DSBH).
- **DWTC**: the authority is the Dubai World Trade Centre Authority; the zone covers the DWTC complex and One Central, and sells home-business packages tied to Expo Village. Expo City Dubai is a separate authority.
- **Two "DMC"s**: Dubai Media City and Dubai Maritime City. Use full names in the UI.

## Uncertain items

- **Dubai Maritime City** (confidence low). Its own website says in one place that licence registration is managed by Jafza and in another that Dubai Maritime City Authority manages it. The former authority is now the Dubai Maritime Authority under PCFC, which issues maritime permits/NOCs. One third-party analysis argues the district is a special development zone, not a free zone. Consider hiding this entry until confirmed by phone/email.
- **DWTC prices**: the on-demand licensing page shows activity-based figures (12,000 and either 24,000 or 34,000 depending on the extract) that could not be matched to items or a currency. Nothing recorded.
- **ADAFZ prices**: homepage shows four annual tiers (6,000 / 8,000 / 12,000 / 16,000) without a visible currency label in the extracts and with inconsistent visa inclusions. Nothing recorded.
- **IFZA prices**: no price found on ifza.com. The widely quoted AED 12,900 comes only from consultancies, so it was excluded.
- **Meydan Fawri licence** (from AED 15,000) appeared in an official-domain extract but I could not pin the exact page, so it is not recorded.
- **DMCC Prime Plus** package appears at two prices (AED 40,145 and AED 38,025) on official pages; excluded.
- **Expo City freelance permit**: AED 7,020 on one official page, AED 9,020 on another; excluded.
- **Share capital conflicts on official pages**: DAFZ (AED 1 vs AED 1,000 per shareholder), Dubai CommerCity (AED 1 vs AED 1,000), DSO (AED 100,000 FZE vs lower Dtec figures), IFZA (no paid-up capital vs AED 10,000 proposed capital on the form).
- **TECOM zones**: only two DDA-wide fees are recorded (branch registration AED 3,500; freelancer permit AED 7,500). The freelancer permit is listed only for the five districts where I saw GoFreelance evidence; it probably applies to other media/education districts too. Segment licence fees come from a 2021 DDA decision (examples: Internet and Multimedia AED 15,000; Advertising and Communication AED 20,000) and were left out because of age. Official pages disagree on whether the freelance fee includes a visa.
- **twofour54 / CMA**: the AED 15,000 licence fee is published as waived for new licences (first two years per twofour54). Confirm the waiver is still running.
- **Masdar City Free Zone**: the "from AED 7,000" and "from AED 12,500" tiers come from an advertising landing page; blog posts on the main site quote different package names and prices (12,000 / 17,500 / 27,000).
- **Dubai Humanitarian location** was not confirmed from the official site.
- **Mainland access**: the Dubai note relies on Executive Council Resolution No. 11 of 2025 and the Free Zone Mainland Operating Permit (October 2025). Permit fee, eligible activities and participating zones were not verified, and DIFC is excluded. The Abu Dhabi note is general and unverified per zone.

## USD-denominated fees (not placed in `publishedPricing`, which is AED only)

Not converted, to avoid deriving figures.

- **DIFC** (official pages and handbooks): Prescribed Company / SPV application USD 100 and annual licence USD 1,000; Innovation licence registration USD 100 and USD 1,500 per year (subsidised period, rising later with headcount); non-retail public or recognised company USD 8,000 incorporation and USD 12,000 annual licence; retail USD 3,400 and USD 5,100; foundation operating licence USD 350; establishment card USD 618. Sources: https://www.difc.com/business/establish-a-business/special-purpose-vehicles , https://landing.difc.ae/innovation-license-offer
- **ADGM** (Registration Authority schedule of fees, 2025 version; no 2026 version found): non-financial Category B initial registration total USD 5,300; name reservation USD 200. Source: https://assets.adgm.com/download/assets/ADGM-Schedule-of-Fees.pdf/6c5c6ff4b0a911ef9bb96218d165befe

## Brand / logo usage policies

Only the following published material was found. For every other zone no public logo policy was located: assume written permission is required before showing a zone's logo, and use plain-text names until then.

| Zone | What is published | URL |
|---|---|---|
| Meydan Free Zone | Brand guidelines (logo variations, backgrounds, misuse) | https://www.meydanfz.ae/brand-guidelines |
| ADGM | Brand Book 2025 (logo rules, minimum size, unedited supplied files only); written for marketing/PR use, does not grant third-party permission | https://assets.adgm.com/download/assets/ADGM+Brand+Book_2025.pdf/8dcd54d6356111f0aef28a0f7419fcea |
| DMCC | Signage and advertising guidelines for tenants (2014); not a third-party logo licence | https://restaurant.dmcc.ae/application/files/6514/8411/5429/DMCC_Signage_and_Advertising_Guidelines.pdf |
| Dubai South (DSBH) | No official policy found. A third-party blog says channel partners need written approval before using the name or logo | not official |
| Dubai government marks generally | DET brand usage page | https://www.dubaidet.gov.ae/en/brand-usage |

Having guidelines published does not amount to permission. Authorised-partner status with each zone normally governs logo use.

## To unblock better verification

Allow these hosts in the session network settings and re-run: ifza.com, www.meydanfz.ae, www.duqe.ae, www.dmcc.ae, www.dubaisouth.ae, www.dwtc.com (and the other official domains listed in each entry's `sources`).
