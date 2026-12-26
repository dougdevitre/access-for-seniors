import type { IconName } from "../components/Icon";

/**
 * The pages on how we handle information and AI, in reading order. The routes, the phone menu, the list on
 * /trust and the "Next" link at the end of each page but the last all come from here. Each id is the page's
 * address (/trust/website), its text in strings.ts (`trust.website`) and its content in TrustPages.tsx.
 *
 * No lock, shield or check mark on these pages: they could read as a promise that information is secure.
 * The two pages about the platform share a drawing, because both are plans. A speech bubble would read as
 * someone to talk to, which is what it means on the rest of the site.
 */
export const TRUST_PAGES = [
  { id: "website", icon: "globe" },
  { id: "clear", icon: "trash" },
  { id: "platform", icon: "clipboard" },
  { id: "ai", icon: "clipboard" },
  { id: "gaps", icon: "clock" },
  { id: "questions", icon: "question" },
] as const satisfies readonly { id: string; icon: IconName }[];

export type TrustPageId = (typeof TRUST_PAGES)[number]["id"];
