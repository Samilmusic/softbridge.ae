import aliImg from "@/assets/team/ali-round.webp";
import samilImg from "@/assets/team/samil-round.webp";
import chaiImg from "@/assets/team/chai-round.webp";
import mahiImg from "@/assets/team/mahi-round.webp";
import aliCutout from "@/assets/team/ali-cutout.webp";
import aliPortrait from "@/assets/team/ali-portrait.webp";
import samilCutout from "@/assets/team/samil-cutout.webp";
import samilPortrait from "@/assets/team/samil-portrait.webp";
import chaiCutout from "@/assets/team/chai-cutout.webp";
import chaiPortrait from "@/assets/team/chai-portrait.webp";
import mahiCutout from "@/assets/team/mahi-cutout.webp";
import mahiPortrait from "@/assets/team/mahi-portrait.webp";

/** `portrait` is the same photograph on one plain studio background, 720 by 932; `cutout` has no background, 1254 by 1254. `languages` is filled only where the owner confirmed it. `meets` means clients can book a consultation with them. */
export interface TeamMember { photo: string; portrait: string; cutout: string; name: string; role: string; text: string; does: string[]; languages?: string[]; meets?: boolean }
export const TEAM: TeamMember[] = [
  { photo: chaiImg, portrait: chaiPortrait, cutout: chaiCutout, name: "Chai", role: "Chief executive", text: "Leads the company, its operations and its growth.", does: ["Company leadership", "Operations"] },
  { photo: samilImg, portrait: samilPortrait, cutout: samilCutout, name: "Samil", role: "Manager", text: "Runs client experience, operations and project coordination.", does: ["Client consultations", "Project coordination"], languages: ["English"], meets: true },
  { photo: aliImg, portrait: aliPortrait, cutout: aliCutout, name: "Ali", role: "Sales", text: "Helps clients find the right structure and jurisdiction.", does: ["Client consultations", "Choosing a jurisdiction"], languages: ["Urdu"], meets: true },
  { photo: mahiImg, portrait: mahiPortrait, cutout: mahiCutout, name: "Mahi", role: "Documents processing", text: "Manages documents, applications and processing.", does: ["Document checks", "Applications"] },
];
/** Who holds consultations in each language (the booking calendar uses the same people). */
export const CONSULTATION_LANGUAGES = [["English", "Samil"], ["Filipino", "Junji"], ["Urdu", "Ali"]] as const;
