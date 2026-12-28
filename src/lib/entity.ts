// How the site describes Soft Bridge to search engines and AI assistants (schema.org).
// One organisation, one id: every page refers to ORG_ID instead of describing the company again.
// State only facts that are visible on the site.
import { OFFICE, SITE } from "@/lib/site";
import { aed, zonePrice, type ZonePrice } from "@/data/packages";

export const ORG_ID = `${SITE.website}/#organization`;
export const ORG_REF = { "@id": ORG_ID };
export const UAE = { "@type": "Country", name: "United Arab Emirates", sameAs: "https://www.wikidata.org/wiki/Q878" };

export const jsonLd = (data: object) => ({ type: "application/ld+json", children: JSON.stringify({ "@context": "https://schema.org", ...data }) });

export const organizationJsonLd = () => jsonLd({
  "@graph": [
    {
      "@type": "ProfessionalService", "@id": ORG_ID,
      name: SITE.shortName, legalName: SITE.name, url: SITE.website,
      description: "Independent consultancy that sets up mainland and free zone companies in the United Arab Emirates and handles licences, residence visas, tax registration and bank account applications. It also helps owners who live abroad to set up US LLCs, UK limited companies and Singapore private limited companies.",
      logo: `${SITE.website}/logo-sb.png`, image: `${SITE.website}/og.jpg`,
      telephone: `+${SITE.phoneRaw}`, email: SITE.email,
      identifier: { "@type": "PropertyValue", name: "Company registration number", value: SITE.registrationNumber },
      address: { "@type": "PostalAddress", streetAddress: `${OFFICE.line1}, ${OFFICE.area}`, addressLocality: OFFICE.city, addressRegion: "Dubai", addressCountry: "AE" },
      hasMap: OFFICE.mapsUrl,
      openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "09:00", closes: "19:00" }],
      areaServed: [UAE, { "@type": "Country", name: "United States" }, { "@type": "Country", name: "United Kingdom" }, { "@type": "Country", name: "Singapore" }],
      knowsAbout: ["US LLC formation for non-residents", "UK limited company formation for non-residents", "Singapore company formation from the UAE", "Company formation in the United Arab Emirates", "UAE free zones", "Dubai mainland company formation", "UAE residence visas", "UAE corporate tax", "Business bank accounts in the UAE"],
    },
    { "@type": "WebSite", "@id": `${SITE.website}/#website`, url: SITE.website, name: SITE.shortName, inLanguage: "en", publisher: ORG_REF },
  ],
});

/** Our confirmed prices for one free zone, as schema.org offers. */
function zoneOffers(z: ZonePrice) {
  const rows: [string, number | undefined][] = [
    ["Licence only", z.licence], ["Licence only, set up from abroad", z.licenceFromAbroad],
    ["One person with a residence visa", z.one], ["One person with a residence visa, applying from abroad", z.oneAbroad],
    ["Two people with residence visas", z.two], ["Two people with residence visas, applying from abroad", z.twoAbroad],
  ];
  return rows.flatMap(([name, price]) => (price === undefined ? [] : [{ "@type": "Offer", name: `${z.name}: ${name}`, description: aed(price), price, priceCurrency: "AED" }]));
}

export function zoneServiceJsonLd(z: { slug: string; name: string; shortName: string; emirate: string; officialUrl: string | null }) {
  const price = zonePrice(z.slug);
  return jsonLd({
    "@type": "Service", name: `${z.shortName || z.name} company formation`, serviceType: "Company formation",
    url: `${SITE.website}/free-zones/${z.slug}`, provider: ORG_REF,
    areaServed: { "@type": "AdministrativeArea", name: z.emirate, containedInPlace: UAE },
    about: { "@type": "Organization", name: z.name, ...(z.shortName && z.shortName !== z.name ? { alternateName: z.shortName } : {}), ...(z.officialUrl ? { url: z.officialUrl } : {}) },
    ...(price ? { offers: zoneOffers(price) } : {}),
  });
}

export function mainlandServiceJsonLd(m: { slug: string; emirate: string }, from: number) {
  return jsonLd({
    "@type": "Service", name: `${m.emirate} mainland company formation`, serviceType: "Company formation",
    url: `${SITE.website}/mainland/${m.slug}`, provider: ORG_REF,
    areaServed: { "@type": "AdministrativeArea", name: m.emirate, containedInPlace: UAE },
    offers: { "@type": "AggregateOffer", lowPrice: from, priceCurrency: "AED" },
  });
}
