import type { Lang } from "../i18n/strings";

/** "2026-10-18" -> "October 2026" / "octubre de 2026". Parsed as UTC so the month never shifts by time zone. */
export function formatMonthYear(isoDate: string, lang: Lang = "en"): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.toLocaleDateString(lang === "es" ? "es-US" : "en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
