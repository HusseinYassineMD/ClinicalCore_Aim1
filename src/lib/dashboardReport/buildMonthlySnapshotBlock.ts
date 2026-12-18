import type { ReportBlock, ReportDeltaRow, ReportRow } from "./types";
import type { MonthlySnapshot, MonthlySnapshotMetrics } from "@/lib/monthlySnapshot/types";
import {
  defaultMonthlySnapshotParts,
  type MonthlySnapshotPartsSelection,
} from "./monthlySnapshotParts";

const METRIC_LABELS: { key: keyof MonthlySnapshotMetrics; label: string }[] = [
  { key: "newInitialEvaluations", label: "New initial evaluations (UDS YTD)" },
  { key: "participantsWithUdsVisit", label: "Participants with ≥1 UDS visit" },
  { key: "geneScreenRegistryTotal", label: "GeneScreen registry total" },
  { key: "geneScreenNewMembersYtd", label: "GeneScreen new members (YTD)" },
  { key: "uscScanAdminYtd", label: "USC SCAN · admin YTD participants" },
  { key: "claritiAdminYtd", label: "CLARiTI · admin YTD participants" },
  { key: "autopsiesDiedWith", label: "Deaths with autopsy (YTD)" },
  { key: "autopsiesDiedWithout", label: "Deaths without autopsy (YTD)" },
  { key: "brsNewConsents", label: "BRS new consents (YTD)" },
  { key: "brsCurrentEnrollment", label: "BRS current enrollment" },
];

function fmt(n: number | null | undefined): string {
  if (n == null) return "—";
  return String(n);
}

function delta(current: number | null, prior: number | null): string {
  if (current == null || prior == null) return "—";
  const d = current - prior;
  if (d === 0) return "0";
  return d > 0 ? `+${d}` : String(d);
}

export function buildMonthlySnapshotReportBlock(
  current: MonthlySnapshot,
  prior: MonthlySnapshot | null,
  parts: MonthlySnapshotPartsSelection = defaultMonthlySnapshotParts(),
): ReportBlock {
  const deltas: ReportDeltaRow[] = parts["mom-metrics"]
    ? METRIC_LABELS.map(({ key, label }) => ({
        metric: label,
        current: fmt(current.metrics[key]),
        prior: prior ? fmt(prior.metrics[key]) : "—",
        change: prior ? delta(current.metrics[key], prior.metrics[key]) : "—",
      }))
    : [];

  const rows: ReportRow[] = [
    {
      label: "Snapshot month",
      value: `${current.monthLabel} (${current.monthKey})`,
    },
    {
      label: "Captured at",
      value: current.capturedAt.slice(0, 19).replace("T", " "),
    },
    {
      label: "Compare to",
      value: prior ? `${prior.monthLabel} (${prior.monthKey})` : "No prior month saved",
    },
  ];

  const budgetRows: ReportRow[] = !parts.budget
    ? []
    : current.budget.lines.map((line) => ({
    label: line.label,
    value:
      line.amountUsd == null
        ? "—"
        : line.amountUsd.toLocaleString("en-US", {
            style: "currency",
            currency: "USD",
            maximumFractionDigits: 0,
          }),
  }));

  if (parts.budget && current.budget.notes.trim()) {
    budgetRows.push({ label: "Budget notes", value: current.budget.notes.trim() });
  }

  const listTables: ReportBlock["listTables"] = [];

  if (parts["rec-upcoming"] && current.upcomingRec.length > 0) {
    listTables.push({
      heading: "Upcoming REC seminars",
      headers: ["Date", "Speaker", "Title", "Status"],
      rows: current.upcomingRec.map((r) => ({
        cols: [r.date, r.speaker, r.title, r.status],
      })),
    });
  }
  if (parts["ore-upcoming"] && current.upcomingOre.length > 0) {
    listTables.push({
      heading: "Upcoming ORE community events (manual)",
      headers: ["Date", "Title", "Location", "Notes"],
      rows: current.upcomingOre.map((r) => ({
        cols: [r.date, r.title, r.location ?? "—", r.notes ?? "—"],
      })),
    });
  }
  if (parts["funding-upcoming"] && current.fundingOpportunities.length > 0) {
    listTables.push({
      heading: "Upcoming funding opportunities (manual)",
      headers: ["Title", "Agency", "Due", "Amount", "Notes"],
      rows: current.fundingOpportunities.map((r) => ({
        cols: [
          r.title,
          r.agency ?? "—",
          r.dueDate ?? "—",
          r.amountUsd != null ? `$${r.amountUsd.toLocaleString()}` : "—",
          r.notes ?? "—",
        ],
      })),
    });
  }

  return {
    id: "monthly-snapshot",
    title: "Monthly meeting snapshot",
    periodLabel: prior
      ? `Change since ${prior.monthLabel} → ${current.monthLabel}`
      : current.monthLabel,
    rows: [
      ...rows,
      ...budgetRows.length
        ? [{ label: "— Budget summary —", value: "" }, ...budgetRows]
        : [],
    ],
    deltas,
    publications: undefined,
    listTables,
    footnote:
      "Metrics are frozen when you save the month (dashboard JSON). REC upcoming seminars refresh from recSpeakerSeries.json at save time. ORE events and funding rows are manual. Budget $ lines are your inputs. Prior month comes from saved snapshots (browser storage + seed file).",
  };
}