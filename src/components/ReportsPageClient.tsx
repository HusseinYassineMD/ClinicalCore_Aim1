"use client";

import { useCallback, useState } from "react";
import type { MonthlySnapshot } from "@/lib/monthlySnapshot/types";
import MonthlySnapshotPanel from "@/components/MonthlySnapshotPanel";
import DashboardReportBuilder from "@/components/DashboardReportBuilder";

export default function ReportsPageClient() {
  const [monthlyDraft, setMonthlyDraft] = useState<MonthlySnapshot | null>(null);
  const [monthlyPrior, setMonthlyPrior] = useState<MonthlySnapshot | null>(null);

  const onDraftChange = useCallback(
    (draft: MonthlySnapshot | null, prior: MonthlySnapshot | null) => {
      setMonthlyDraft(draft);
      setMonthlyPrior(prior);
    },
    [],
  );

  return (
    <div className="space-y-10">
      <MonthlySnapshotPanel onDraftChange={onDraftChange} />
      <DashboardReportBuilder
        monthlySnapshot={
          monthlyDraft
            ? { current: monthlyDraft, prior: monthlyPrior }
            : undefined
        }
      />
    </div>
  );
}