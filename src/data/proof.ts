// Genuine proof only. Every list below starts empty and its section stays hidden from visitors until real,
// owner-supplied entries are added. Never add examples, placeholders or paraphrased quotes here.

/** Photographs of the real Business Bay office. Put files in public/office/. Shown on /dubai-office and /about. */
export interface OfficePhoto { src: string; alt: string; width: number; height: number }
export const OFFICE_PHOTOS: OfficePhoto[] = [];

/** Reviews copied word for word from the company's own Google Business Profile, with the link to that profile. */
export interface GoogleReviews { profileUrl: string; rating: number; count: number; checkedOn: string; reviews: { author: string; date: string; stars: number; text: string; url?: string }[] }
export const GOOGLE_REVIEWS: GoogleReviews | null = null;

/** Finished cases the client agreed to publish. `consentOn` is the date of the client's written consent. */
export interface ClientStory { business: string; jurisdiction: string; timeline: string; outcome: string; quote?: string; client?: string; consentOn: string }
export const CLIENT_STORIES: ClientStory[] = [];

/** Partnerships with a document issued to Soft Bridge itself (name on the certificate must match). */
export interface Partnership { authority: string; status: string; documentUrl: string; validUntil?: string }
export const PARTNERSHIPS: Partnership[] = [];
