import type { AdrcGrant, AdrcPublication } from "@/lib/adrcPublicationsGrantsTypes";

export type AdrcReportingWindow = {
  start: string;
  end: string;
};

const STORAGE_KEY = "adrc-pubs-grants-reporting-window";

export function parseIsoDay(iso: string): Date | null {
  if (!iso || iso.length < 10) return null;
  const d = new Date(`${iso.slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function parsePubmedDate(pubdate: string): Date | null {
  if (!pubdate) return null;
  const yearM = pubdate.match(/(\d{4})/);
  if (!yearM) return null;
  const year = Number(yearM[1]);
  const months = [
    "jan",
    "feb",
    "mar",
    "apr",
    "may",
    "jun",
    "jul",
    "aug",
    "sep",
    "oct",
    "nov",
    "dec",
  ];
  let month = 0;
  const rest = pubdate.toLowerCase();
  for (let i = 0; i < months.length; i++) {
    if (rest.includes(months[i])) {
      month = i;
      break;
    }
  }
  return new Date(Date.UTC(year, month, 1, 12));
}

export function isDateInWindow(
  d: Date | null,
  window: AdrcReportingWindow,
): boolean {
  if (!d) return false;
  const start = parseIsoDay(window.start);
  const end = parseIsoDay(window.end);
  if (!start || !end) return false;
  const t = d.getTime();
  return t >= start.getTime() && t <= end.getTime();
}

export function publicationInReportingWindow(
  pub: AdrcPublication,
  window: AdrcReportingWindow,
): boolean {
  return isDateInWindow(parsePubmedDate(pub.pubDate), window);
}

export function grantInReportingWindow(
  grant: AdrcGrant,
  window: AdrcReportingWindow,
): boolean {
  return isDateInWindow(parseIsoDay(grant.projectStartDate ?? ""), window);
}

export function formatReportingWindowLabel(window: AdrcReportingWindow): string {
  const start = parseIsoDay(window.start);
  const end = parseIsoDay(window.end);
  if (!start || !end) return `${window.start} – ${window.end}`;
  const sameMonth =
    start.getUTCFullYear() === end.getUTCFullYear() &&
    start.getUTCMonth() === end.getUTCMonth();
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    });
  if (sameMonth && window.start.endsWith("-01")) {
    const monthLong = start.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const endDay = end.getUTCDate();
    const lastDay = new Date(
      Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0),
    ).getUTCDate();
    if (endDay === lastDay) return monthLong;
  }
  return `${fmt(start)} – ${fmt(end)}`;
}

export function isValidReportingWindow(window: AdrcReportingWindow): boolean {
  const start = parseIsoDay(window.start);
  const end = parseIsoDay(window.end);
  if (!start || !end) return false;
  return start.getTime() <= end.getTime();
}

export function windowsEqual(
  a: AdrcReportingWindow,
  b: AdrcReportingWindow,
): boolean {
  return a.start === b.start && a.end === b.end;
}

export function loadStoredReportingWindow(): AdrcReportingWindow | null {
  if (typeof globalThis.window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdrcReportingWindow;
    if (
      parsed?.start?.length >= 10 &&
      parsed?.end?.length >= 10 &&
      isValidReportingWindow(parsed)
    ) {
      return { start: parsed.start.slice(0, 10), end: parsed.end.slice(0, 10) };
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function saveReportingWindow(range: AdrcReportingWindow): void {
  if (typeof globalThis.window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(range));
  } catch {
    /* ignore */
  }
}

export type ReportingWindowPresetId =
  | "feedDefault"
  | "previousMonth"
  | "calendarYtd"
  | "last90"
  | "custom";

export function feedDefaultWindow(meta: {
  windowStart: string;
  windowEnd: string;
}): AdrcReportingWindow {
  return {
    start: meta.windowStart.slice(0, 10),
    end: meta.windowEnd.slice(0, 10),
  };
}

export function presetReportingWindow(
  preset: Exclude<ReportingWindowPresetId, "custom">,
  meta: { windowStart: string; windowEnd: string },
  today = new Date(),
): AdrcReportingWindow {
  if (preset === "feedDefault") return feedDefaultWindow(meta);

  const y = today.getFullYear();
  const m = today.getMonth();
  const localIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  if (preset === "previousMonth") {
    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0);
    return { start: localIso(start), end: localIso(end) };
  }

  if (preset === "calendarYtd") {
    return { start: `${y}-01-01`, end: localIso(today) };
  }

  const start = new Date(today);
  start.setDate(start.getDate() - 89);
  return { start: localIso(start), end: localIso(today) };
}