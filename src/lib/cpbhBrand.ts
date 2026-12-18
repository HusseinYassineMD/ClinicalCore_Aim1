/** CPBH palette — shared by web banners and PDF export. */
export const CPBH_BRAND = {
  name: "USC Center for Personalized Brain Health",
  school: "Keck School of Medicine of USC",
  program: "USC Alzheimer's Disease Research Center",
  clinicalCore: "Clinical Core · Aim 1 metrics",
  navy: "#1a2744",
  deep: "#2d3a6e",
  purple: "#5b4b8a",
  teal: "#3d8b8b",
  mist: "#e8e4f3",
} as const;

export const CPBH_RGB = {
  navy: [26, 39, 68] as const,
  deep: [45, 58, 110] as const,
  purple: [91, 75, 138] as const,
  teal: [61, 139, 139] as const,
  white: [255, 255, 255] as const,
};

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