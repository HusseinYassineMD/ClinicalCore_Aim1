import type { ReportSectionId } from "./types";
import {
  allMonthlySnapshotPartIds,
  defaultMonthlySnapshotParts,
  type MonthlySnapshotPartsSelection,
} from "./monthlySnapshotParts";
import { selectAllSectionIds } from "./buildReportBlocks";

export interface ReportPreset {
  id: string;
  label: string;
  description: string;
  sectionIds: ReportSectionId[];
  monthlyParts: MonthlySnapshotPartsSelection;
}

function allPartsOn(): MonthlySnapshotPartsSelection {
  return Object.fromEntries(
    allMonthlySnapshotPartIds().map((id) => [id, true]),
  ) as MonthlySnapshotPartsSelection;
}

export const REPORT_PRESETS: ReportPreset[] = [
  {
    id: "exec-jan-5",
    label: "Jan 5 exec · RPPR metrics only",
    description:
      "Same one-page RPPR headline block as the Jan 5 exec tab — for attaching to the meeting packet.",
    sectionIds: ["meeting-template"],
    monthlyParts: defaultMonthlySnapshotParts(),
  },
  {
    id: "tiffany-monthly-board",
    label: "Monthly board doc (recommended)",
    description:
      "Monthly snapshot (all 5 parts) plus RPPR comparison table and new publications list.",
    sectionIds: ["monthly-snapshot", "meeting-template"],
    monthlyParts: allPartsOn(),
  },
  {
    id: "monthly-doc-only",
    label: "Monthly doc only",
    description:
      "Just the monthly packet: metrics vs prior month, budget $, REC, ORE, funding — no RPPR block.",
    sectionIds: ["monthly-snapshot"],
    monthlyParts: allPartsOn(),
  },
  {
    id: "rppr-meeting",
    label: "RPPR comparison only",
    description: "GeneScreen, ADRC, autopsies, scans, pubs vs last RPPR extract.",
    sectionIds: ["meeting-template"],
    monthlyParts: defaultMonthlySnapshotParts(),
  },
  {
    id: "full",
    label: "Full combined report",
    description: "Every dashboard section plus monthly doc (all parts).",
    sectionIds: selectAllSectionIds(),
    monthlyParts: allPartsOn(),
  },
];