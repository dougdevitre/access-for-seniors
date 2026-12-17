/** "2026-10-18" -> "October 2026". Parsed as UTC so the month never shifts by time zone. */
export function formatMonthYear(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
