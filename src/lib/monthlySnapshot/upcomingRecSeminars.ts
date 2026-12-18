import { getRecSessionCounts, type RecSpeakerEntry } from "@/lib/recSpeakerMetrics";

function parseDay(value: string): Date | null {
  const d = new Date(`${value}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function countsAsSession(entry: RecSpeakerEntry): boolean {
  if (entry.status === "Open" || entry.status === "Canceled") return false;
  if (entry.status === "Holiday" || entry.name.startsWith("Holiday")) return false;
  if (entry.name === "Open slot" || !entry.name.trim()) return false;
  return true;
}

/** Booked / scheduled REC seminars on or after referenceDate (from recSpeakerSeries.json). */
export function listUpcomingRecSeminars(
  referenceDate: Date = new Date(),
  limit = 24,
): { date: string; speaker: string; title: string; status: string }[] {
  const today = parseDay(referenceDate.toISOString().slice(0, 10))!;
  const { entries } = getRecSessionCounts(referenceDate, "2026-01-01");
  return entries
    .filter((entry) => {
      const d = parseDay(entry.date);
      return d != null && d >= today && countsAsSession(entry);
    })
    .slice(0, limit)
    .map((entry) => ({
      date: entry.date,
      speaker: entry.name,
      title: entry.title?.trim() || "—",
      status: entry.status,
    }));
}