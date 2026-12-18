/** USC ADRC report template — cardinal/gold (USC / Keck LinkedIn palette). No CPBH. */
export const ADRC_BRAND = {
  name: "USC Alzheimer's Disease Research Center",
  short: "USC ADRC",
  school: "Keck School of Medicine of USC",
  clinicalCore: "Clinical Core · Aim 1 metrics dashboard",
  cardinal: "#990000",
  cardinalDark: "#6e0000",
  gold: "#FFCC00",
  goldMuted: "#e6b800",
  ink: "#1a1a1a",
} as const;

export const ADRC_RGB = {
  cardinal: [153, 0, 0] as const,
  cardinalDark: [110, 0, 0] as const,
  gold: [255, 204, 0] as const,
  white: [255, 255, 255] as const,
  ink: [26, 26, 26] as const,
};

export const ADRC_LOGO_PATH = "/branding/usc-adrc-logo.png";

export function adrcLogoUrl(): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}${ADRC_LOGO_PATH}`;
}

export function formatReportBannerDate(iso: string): string {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}