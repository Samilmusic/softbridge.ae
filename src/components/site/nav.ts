// The one public menu, the same on every page. Keep data imports out of this file: it is loaded with every page.
import { PRICE } from "@/data/global";

export interface NavLink { label: string; href: string; hint?: string }

/** One entry for each country. */
export const NAV_COUNTRIES: NavLink[] = [
  { label: "UAE", href: "/uae-company-formation", hint: "United Arab Emirates" },
  { label: "USA", href: "/usa-company-formation", hint: "United States" },
  { label: "UK", href: "/uk-company-formation", hint: "United Kingdom" },
  { label: "Singapore", href: "/singapore-company-formation", hint: "Gateway to Asia" },
];
/** The Company Formation panel. */
export const NAV_FORMATION: { title: string; links: NavLink[] }[] = [
  { title: "Countries", links: [
    { label: "UAE company", href: "/uae-company-formation", hint: "Dubai and all seven emirates" },
    { label: "US LLC", href: "/usa-company-formation", hint: `${PRICE.usa.text}, first year` },
    { label: "UK limited company", href: "/uk-company-formation", hint: `${PRICE.uk.text}, first year` },
    { label: "Singapore Pte. Ltd.", href: "/singapore-company-formation", hint: "Quoted in writing" },
  ] },
  { title: "In the UAE", links: [
    { label: "Free zones", href: "/free-zones" },
    { label: "Mainland", href: "/mainland" },
    { label: "Dubai mainland", href: "/mainland/dubai" },
    { label: "Setup from abroad", href: "/remote-company-setup" },
  ] },
  { title: "Plan it", links: [
    { label: "Business setup calculator", href: "/calculator" },
    { label: "Compare jurisdictions", href: "/compare" },
    { label: "Official activities", href: "/activities" },
    { label: "Industries", href: "/industries" },
    { label: "Map of the UAE", href: "/atlas" },
  ] },
];
export const NAV_MAIN: NavLink[] = [
  { label: "Services", href: "/services" },
  { label: "Pricing", href: "/pricing" },
];
export const NAV_MORE: NavLink[] = [
  { label: "About Soft Bridge", href: "/about" },
  { label: "Dubai office", href: "/dubai-office" },
  { label: "Guides", href: "/insights" },
  { label: "Questions", href: "/faq" },
  { label: "Contact", href: "/contact" },
];
