// The industry records name approval bodies for Dubai. A business in another emirate deals with that emirate's own
// bodies, so Dubai names are swapped for the ones listed in mainland.json (approvalsNote) or left out. Federal bodies stay.
import type { Emirate } from "@/data";

type Topic = "municipality" | "food" | "civil" | "health" | "education" | "transport" | "tourism" | "customs" | "police";
const LOCAL: Record<Exclude<Emirate, "Dubai">, Partial<Record<Topic, string>>> = {
  "Abu Dhabi": { municipality: "Department of Municipalities and Transport", food: "Abu Dhabi Agriculture and Food Safety Authority (ADAFSA)", civil: "Abu Dhabi Civil Defence Authority", health: "Department of Health, Abu Dhabi", education: "Department of Education and Knowledge (ADEK)", transport: "Abu Dhabi Mobility", tourism: "Department of Culture and Tourism", customs: "Abu Dhabi Customs" },
  Sharjah: { municipality: "Sharjah Municipality (public health)", food: "Sharjah Municipality (food control)", civil: "Sharjah Civil Defence", health: "Sharjah Health Authority or MOHAP", education: "Sharjah Private Education Authority (SPEA)", transport: "Sharjah Roads and Transport Authority", tourism: "Sharjah Commerce and Tourism Development Authority", customs: "Sharjah Customs", police: "Sharjah Police" },
  Ajman: { municipality: "Ajman Municipality and Planning Department", food: "Ajman Municipality and Planning Department (food)", civil: "Ajman Civil Defence", health: "MOHAP", education: "Ministry of Education", transport: "Ajman Transport Authority", tourism: "Ajman Department of Tourism Development", police: "Ajman Police" },
  "Ras Al Khaimah": { municipality: "RAK Municipality", food: "RAK Municipality (food)", civil: "RAK Civil Defence", health: "MOHAP", education: "Ministry of Education", transport: "RAK Transport Authority", tourism: "RAK Tourism Development Authority", police: "RAK Police" },
  "Umm Al Quwain": { municipality: "Umm Al Quwain Municipality", food: "Umm Al Quwain Municipality (food)", civil: "UAQ Civil Defence", health: "MOHAP", education: "Ministry of Education", tourism: "UAQ Tourism and Archaeology Department", police: "UAQ Police" },
  Fujairah: { municipality: "Fujairah Municipality", food: "Fujairah Municipality (food)", civil: "Fujairah Civil Defence", health: "MOHAP", education: "Ministry of Education", tourism: "Fujairah Tourism and Antiquities Department", police: "Fujairah Police" },
};
const topicOf = (b: string): Topic | null =>
  /food/i.test(b) && /municipality/i.test(b) ? "food" : /municipality/i.test(b) ? "municipality" : /civil defence/i.test(b) ? "civil" : /health authority/i.test(b) ? "health" : /KHDA|knowledge and human/i.test(b) ? "education"
  : /roads and transport|\bRTA\b/i.test(b) ? "transport" : /DET \(.*(tour|hotel|event)/i.test(b) ? "tourism" : /dubai customs/i.test(b) ? "customs" : /dubai police/i.test(b) ? "police" : null;
const OTHER = /equivalent|^abu dhabi\b|^other emirates|^northern emirates|^sharjah/i;
/** The licence itself is not an outside approval, and generic lines help nobody. */
const LICENCE = /trade licence|\(licence\)|free zone authority|emirate DED|^sector regulators|^product regulators|only for controlled|registrar/i;
const DUBAI_ONLY = /dubai|\bDET\b|\bDLD\b|RERA|trakhees|SIRA/i;

export function approvalsFor(bodies: string[], emirate: string | null): string[] {
  const mine = bodies.filter((b) => !OTHER.test(b) && !LICENCE.test(b));
  if (!emirate || emirate === "Dubai") return mine.map((b) => b.replace(/ - (Industrial|Dubai|Health Reg|where).*$/, (m) => (/Industrial/.test(m) ? " for the industrial production licence" : "")));
  const local = LOCAL[emirate as Exclude<Emirate, "Dubai">];
  const out: string[] = [];
  for (const b of mine) {
    const t = topicOf(b);
    const v = t && /dubai|DET|RTA|KHDA/i.test(b) ? local[t] : DUBAI_ONLY.test(b) ? undefined : b.replace(/ - Industrial.*$/, " for the industrial production licence");
    if (v && !out.includes(v)) out.push(v);
  }
  return out;
}
