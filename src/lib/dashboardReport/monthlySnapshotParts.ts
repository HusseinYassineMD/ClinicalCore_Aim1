/** Sub-sections of the monthly meeting document (independent PDF checkboxes). */
export type MonthlySnapshotPartId =
  | "mom-metrics"
  | "budget"
  | "rec-upcoming"
  | "ore-upcoming"
  | "funding-upcoming";

export interface MonthlySnapshotPartDef {
  id: MonthlySnapshotPartId;
  label: string;
  description: string;
  defaultSelected: boolean;
}

/** What Tiffany asked for in the monthly doc — pick any combination for the PDF. */
export const MONTHLY_SNAPSHOT_PARTS: MonthlySnapshotPartDef[] = [
  {
    id: "mom-metrics",
    label: "Changes since prior month · core metrics",
    description:
      "New participants (UDS), GeneScreen total & new, USC SCAN & CLARiTI, autopsies, BRS consents vs last saved month.",
    defaultSelected: true,
  },
  {
    id: "budget",
    label: "Budget summary ($ you entered)",
    description: "Labeled budget lines and notes from the monthly snapshot form.",
    defaultSelected: true,
  },
  {
    id: "rec-upcoming",
    label: "Upcoming REC seminars",
    description: "Booked sessions from the speaker series schedule (frozen when you save the month).",
    defaultSelected: true,
  },
  {
    id: "ore-upcoming",
    label: "Upcoming ORE community events",
    description: "Manual rows you add on the monthly snapshot form.",
    defaultSelected: true,
  },
  {
    id: "funding-upcoming",
    label: "Upcoming funding opportunities",
    description: "Manual grant / opportunity rows (title, due date, $).",
    defaultSelected: true,
  },
];

export type MonthlySnapshotPartsSelection = Record<
  MonthlySnapshotPartId,
  boolean
>;

export function defaultMonthlySnapshotParts(): MonthlySnapshotPartsSelection {
  return Object.fromEntries(
    MONTHLY_SNAPSHOT_PARTS.map((p) => [p.id, p.defaultSelected]),
  ) as MonthlySnapshotPartsSelection;
}

export function allMonthlySnapshotPartIds(): MonthlySnapshotPartId[] {
  return MONTHLY_SNAPSHOT_PARTS.map((p) => p.id);
}

export function countSelectedParts(parts: MonthlySnapshotPartsSelection): number {
  return allMonthlySnapshotPartIds().filter((id) => parts[id]).length;
}