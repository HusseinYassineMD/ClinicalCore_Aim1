/** Report timeline: black YTD lock vs last RPPR PDF extract (green reference). */
export type ReportTimeline = "blackYtd" | "priorRppr" | "both";

export type ReportSectionId =
  | "meeting-template"
  | "monthly-snapshot"
  | "recruitment-genescreen"
  | "recruitment-adrc"
  | "demographics-active"
  | "neuropath"
  | "imaging"
  | "biomarkers"
  | "publications"
  | "specimen-sharing"
  | "rec";

export interface ReportSectionDef {
  id: ReportSectionId;
  label: string;
  description: string;
  defaultSelected: boolean;
}

export interface ReportRow {
  label: string;
  value: string;
  note?: string;
}

export interface ReportDeltaRow {
  metric: string;
  current: string;
  prior: string;
  change: string;
  note?: string;
}

export interface PublicationReportRow {
  title: string;
  journal: string;
  pubDate: string;
  authors: string;
}

export interface MonthlySnapshotListRow {
  cols: string[];
}

export interface ReportBlock {
  id: ReportSectionId;
  title: string;
  periodLabel: string;
  rows: ReportRow[];
  deltas?: ReportDeltaRow[];
  publications?: PublicationReportRow[];
  footnote?: string;
  listTables?: { heading: string; headers: string[]; rows: MonthlySnapshotListRow[] }[];
}

export interface ReportBuildOptions {
  timeline: ReportTimeline;
  sectionIds: ReportSectionId[];
  monthlySnapshot?: {
    current: import("@/lib/monthlySnapshot/types").MonthlySnapshot;
    prior: import("@/lib/monthlySnapshot/types").MonthlySnapshot | null;
  };
  monthlySnapshotParts?: import("./monthlySnapshotParts").MonthlySnapshotPartsSelection;
}