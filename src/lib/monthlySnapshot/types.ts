export interface MonthlySnapshotMetrics {
  newInitialEvaluations: number | null;
  participantsWithUdsVisit: number | null;
  geneScreenRegistryTotal: number | null;
  geneScreenNewMembersYtd: number | null;
  uscScanAdminYtd: number | null;
  claritiAdminYtd: number | null;
  autopsiesDiedWith: number | null;
  autopsiesDiedWithout: number | null;
  brsNewConsents: number | null;
  brsCurrentEnrollment: number | null;
}

export interface RecSeminarUpcoming {
  date: string;
  speaker: string;
  title: string;
  status: string;
}

export interface OreEventUpcoming {
  date: string;
  title: string;
  location?: string;
  notes?: string;
}

export interface FundingOpportunityRow {
  title: string;
  agency?: string;
  dueDate?: string;
  amountUsd?: number | null;
  notes?: string;
}

export interface BudgetLineInput {
  id: string;
  label: string;
  amountUsd: number | null;
}

export interface MonthlyBudgetSummary {
  notes: string;
  lines: BudgetLineInput[];
}

export interface MonthlySnapshot {
  monthKey: string;
  monthLabel: string;
  capturedAt: string;
  metrics: MonthlySnapshotMetrics;
  upcomingRec: RecSeminarUpcoming[];
  upcomingOre: OreEventUpcoming[];
  fundingOpportunities: FundingOpportunityRow[];
  budget: MonthlyBudgetSummary;
}

export interface MonthlySnapshotStore {
  version: 1;
  snapshots: MonthlySnapshot[];
}