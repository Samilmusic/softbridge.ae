import aliImg from "@/assets/team/ali-round.webp";
import samilImg from "@/assets/team/samil-round.webp";
import chaiImg from "@/assets/team/chai-round.webp";
import mahiImg from "@/assets/team/mahi-round.webp";

/** `languages` is filled only where the owner confirmed it. `meets` means clients can book a consultation with them. */
export interface TeamMember { photo: string; name: string; role: string; text: string; does: string[]; languages?: string[]; meets?: boolean }
export const TEAM: TeamMember[] = [
  { photo: chaiImg, name: "Chai", role: "Chief executive", text: "Leads the company, its operations and its growth.", does: ["Company leadership", "Operations"] },
  { photo: samilImg, name: "Samil", role: "Manager", text: "Runs client experience, operations and project coordination.", does: ["Client consultations", "Project coordination"], languages: ["English"], meets: true },
  { photo: aliImg, name: "Ali", role: "Sales", text: "Helps clients find the right structure and jurisdiction.", does: ["Client consultations", "Choosing a jurisdiction"], languages: ["Urdu"], meets: true },
  { photo: mahiImg, name: "Mahi", role: "Documents processing", text: "Manages documents, applications and processing.", does: ["Document checks", "Applications"] },
];
/** Who holds consultations in each language (the booking calendar uses the same people). */
export const CONSULTATION_LANGUAGES = [["English", "Samil"], ["Filipino", "Junji"], ["Urdu", "Ali"]] as const;
