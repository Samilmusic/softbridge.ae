export const OFFICE = {
  line1: "Office 1017, Park Lane Tower",
  area: "Business Bay",
  city: "Dubai",
  country: "United Arab Emirates",
  full: "Office 1017, Park Lane Tower, Business Bay, Dubai, United Arab Emirates",
  short: "Office 1017, Park Lane Tower, Business Bay, Dubai",
  /** First day the Business Bay office receives visitors (Asia/Dubai). */
  openingDate: "2026-12-25",
  timezone: "Asia/Dubai",
  // Search-based map links. Replace with the Google Business Profile place link once the listing is verified.
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Park+Lane+Tower%2C+Business+Bay%2C+Dubai",
  mapsEmbedUrl: "https://www.google.com/maps?q=Park+Lane+Tower%2C+Business+Bay%2C+Dubai&z=16&output=embed",
  directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=Park+Lane+Tower%2C+Business+Bay%2C+Dubai",
};

export const SITE = {
  name: "Soft Bridge FZE LLC",
  shortName: "Soft Bridge",
  tagline: "Bridge to Your Success",
  phone: "+971 50 242 9035",
  phoneRaw: "971502429035",
  email: "info@softbridge.ae",
  website: "https://softbridge.ae",
  /** Customer-facing office (consultations, onboarding, meetings). */
  address: OFFICE.short,
  /**
   * Address shown next to the company registration number. This is the address the
   * site carried before the Business Bay office opened and is NOT changed here:
   * registered legal details must only be edited with explicit approval.
   */
  registeredAddress: "26, Amber Gem Tower, Ajman, UAE",
  hours: "Mon–Fri: 9:00am–7:00pm",
  registrationNumber: "262524808888",
};

/** True once the Business Bay office has opened (evaluated in Dubai time). */
export function officeIsOpen(now: Date = new Date()): boolean {
  const dubaiDate = new Date(now.getTime() + 4 * 3600_000).toISOString().slice(0, 10);
  return dubaiDate >= OFFICE.openingDate;
}

export const WA_MESSAGE = encodeURIComponent(
  "Hello Soft Bridge, I'd like to book a consultation about setting up my business in the UAE."
);
export const WA_LINK = `https://wa.me/${SITE.phoneRaw}?text=${WA_MESSAGE}`;
export function waLink(message: string) {
  return `https://wa.me/${SITE.phoneRaw}?text=${encodeURIComponent(message)}`;
}

/** Stated by the owner on 23 December 2026. Order is by number of companies registered. */
export const TRACK_RECORD = {
  headline: "More than 100 companies registered",
  most: [
    { name: "IFZA", place: "Free zone in Dubai", to: "/free-zones/ifza" },
    { name: "Dubai mainland", place: "Mainland licence", to: "/mainland/dubai" },
    { name: "Ajman Free Zone", place: "Free zone in Ajman", to: "/free-zones/ajman-free-zone" },
    { name: "SPC Free Zone", place: "Free zone in Sharjah", to: "/free-zones/spc-free-zone" },
  ],
} as const;
