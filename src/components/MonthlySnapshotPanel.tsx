"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import financeBudgetSnapshot from "@/data/financeBudgetSnapshot.json";
import { captureCurrentMetrics } from "@/lib/monthlySnapshot/captureCurrentMetrics";
import { listUpcomingRecSeminars } from "@/lib/monthlySnapshot/upcomingRecSeminars";
import {
  currentMonthKey,
  exportStoreJson,
  getSnapshotForMonth,
  loadMonthlySnapshotStore,
  monthLabelFromKey,
  priorMonthKey,
  saveMonthlySnapshotStore,
  upsertSnapshot,
} from "@/lib/monthlySnapshot/storage";
import type {
  BudgetLineInput,
  FundingOpportunityRow,
  MonthlySnapshot,
  OreEventUpcoming,
} from "@/lib/monthlySnapshot/types";

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function emptyOre(): OreEventUpcoming {
  return { date: "", title: "", location: "", notes: "" };
}

function emptyFunding(): FundingOpportunityRow {
  return { title: "", agency: "", dueDate: "", amountUsd: null, notes: "" };
}

export interface MonthlySnapshotPanelProps {
  onDraftChange: (draft: MonthlySnapshot | null, prior: MonthlySnapshot | null) => void;
}

export default function MonthlySnapshotPanel({ onDraftChange }: MonthlySnapshotPanelProps) {
  const [monthKey, setMonthKey] = useState(() => currentMonthKey());
  const [budgetNotes, setBudgetNotes] = useState("");
  const [budgetLines, setBudgetLines] = useState<BudgetLineInput[]>([
    { id: newId(), label: "ADRC / CPBH — budget (PG grand total)", amountUsd: null },
    { id: newId(), label: "ADRC / CPBH — actuals (PG grand total)", amountUsd: null },
    { id: newId(), label: "ADRC / CPBH — balance (PG grand total)", amountUsd: null },
  ]);
  const [oreRows, setOreRows] = useState<OreEventUpcoming[]>([]);
  const [fundingRows, setFundingRows] = useState<FundingOpportunityRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [savedMonths, setSavedMonths] = useState<string[]>([]);

  const buildDraft = useCallback((): MonthlySnapshot => {
    const upcomingRec = listUpcomingRecSeminars(new Date());
    return {
      monthKey,
      monthLabel: monthLabelFromKey(monthKey),
      capturedAt: new Date().toISOString(),
      metrics: captureCurrentMetrics(),
      upcomingRec,
      upcomingOre: oreRows.filter((r) => r.title.trim() || r.date.trim()),
      fundingOpportunities: fundingRows.filter((r) => r.title.trim()),
      budget: {
        notes: budgetNotes,
        lines: budgetLines.filter((l) => l.label.trim()),
      },
    };
  }, [monthKey, budgetNotes, budgetLines, oreRows, fundingRows]);

  const refreshSavedList = useCallback(() => {
    const store = loadMonthlySnapshotStore();
    setSavedMonths(store.snapshots.map((s) => s.monthKey));
  }, []);

  useEffect(() => {
    refreshSavedList();
  }, [refreshSavedList]);

  const prior = useMemo(() => {
    const store = loadMonthlySnapshotStore();
    const pk = priorMonthKey(monthKey);
    return pk ? getSnapshotForMonth(store, pk) ?? null : null;
  }, [monthKey]);

  const draft = useMemo(() => buildDraft(), [buildDraft]);

  useEffect(() => {
    onDraftChange(draft, prior);
  }, [draft, prior, onDraftChange]);

  const loadMonthFromStore = (key: string) => {
    const snap = getSnapshotForMonth(loadMonthlySnapshotStore(), key);
    if (!snap) return;
    setMonthKey(snap.monthKey);
    setBudgetNotes(snap.budget.notes);
    setBudgetLines(
      snap.budget.lines.length
        ? snap.budget.lines
        : [{ id: newId(), label: "Line item", amountUsd: null }],
    );
    setOreRows(snap.upcomingOre.length ? snap.upcomingOre : []);
    setFundingRows(
      snap.fundingOpportunities.length ? snap.fundingOpportunities : [],
    );
    setMessage(`Loaded saved snapshot for ${snap.monthLabel}.`);
  };

  const handleSave = () => {
    const snap = buildDraft();
    const store = upsertSnapshot(loadMonthlySnapshotStore(), snap);
    saveMonthlySnapshotStore(store);
    refreshSavedList();
    const pk = priorMonthKey(monthKey);
    const priorSnap = pk ? getSnapshotForMonth(store, pk) ?? null : null;
    onDraftChange(snap, priorSnap);
    setMessage(`Saved ${snap.monthLabel}. Metrics + REC upcoming are frozen for this month.`);
  };

  const handleLoadPgTemplate = () => {
    const pg = financeBudgetSnapshot.pgBudgetSummary.grandTotal;
    setBudgetLines([
      {
        id: newId(),
        label: "PG grand total · budget (finance snapshot Oct 9, 2026)",
        amountUsd: pg.budget,
      },
      {
        id: newId(),
        label: "PG grand total · actuals",
        amountUsd: pg.actuals,
      },
      {
        id: newId(),
        label: "PG grand total · obligations",
        amountUsd: pg.obligations,
      },
      {
        id: newId(),
        label: "PG grand total · balance",
        amountUsd: pg.balance,
      },
    ]);
    setBudgetNotes(financeBudgetSnapshot.note);
    setMessage("Loaded PG finance template — edit $ for this month.");
  };

  const handleImportJson: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { version?: number; snapshots?: MonthlySnapshot[] };
      if (parsed.version !== 1 || !Array.isArray(parsed.snapshots)) {
        throw new Error("Invalid snapshot file");
      }
      saveMonthlySnapshotStore({ version: 1, snapshots: parsed.snapshots });
      refreshSavedList();
      setMessage(`Imported ${parsed.snapshots.length} month(s).`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Import failed");
    }
    e.target.value = "";
  };

  const metricPreview = draft.metrics;

  return (
    <div className="space-y-6">
      <section className="dashboard-card border-cpbh-teal/30">
        <h2 className="font-display text-xl font-semibold text-cpbh-navy mb-2">
          Monthly snapshot (save each month)
        </h2>
        <p className="text-sm text-cpbh-navy/65 mb-4 max-w-3xl">
          Captures dashboard metrics for{" "}
          <strong>new participants, GeneScreen, SCAN, CLARiTI, autopsies</strong>,
          auto-lists <strong>upcoming REC</strong> seminars, and stores your{" "}
          <strong>ORE events</strong>, <strong>funding opportunities</strong>, and{" "}
          <strong>budget $</strong> inputs. Compares to the prior saved month in PDF
          exports. Data stays in this browser unless you export JSON for the team
          folder.
        </p>

        <div className="flex flex-wrap gap-3 items-end mb-4">
          <label className="text-sm">
            <span className="block text-cpbh-navy/60 mb-1">Snapshot month</span>
            <input
              type="month"
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className="rounded-lg border border-cpbh-mist px-3 py-2 text-cpbh-navy"
            />
          </label>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-cpbh-navy text-white px-4 py-2 text-sm font-medium hover:bg-cpbh-navy/90"
          >
            Save this month
          </button>
          <button
            type="button"
            onClick={() => exportStoreJson(loadMonthlySnapshotStore())}
            className="rounded-lg border border-cpbh-mist px-4 py-2 text-sm text-cpbh-navy hover:bg-cpbh-mist/40"
          >
            Export all snapshots (JSON)
          </button>
          <label className="rounded-lg border border-cpbh-mist px-4 py-2 text-sm text-cpbh-navy hover:bg-cpbh-mist/40 cursor-pointer">
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportJson}
            />
          </label>
        </div>

        {savedMonths.length > 0 && (
          <p className="text-xs text-cpbh-navy/55 mb-4">
            Saved months:{" "}
            {savedMonths.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => loadMonthFromStore(k)}
                className="underline text-cpbh-sky mr-2"
              >
                {k}
              </button>
            ))}
          </p>
        )}

        {message && (
          <p className="text-sm text-cpbh-teal font-medium mb-4" role="status">
            {message}
          </p>
        )}

        <div className="rounded-lg bg-cpbh-mist/40 p-4 text-sm text-cpbh-navy/80 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <p>UDS new initial evals: <strong>{metricPreview.newInitialEvaluations ?? "—"}</strong></p>
          <p>GeneScreen total: <strong>{metricPreview.geneScreenRegistryTotal ?? "—"}</strong></p>
          <p>GeneScreen new (YTD): <strong>{metricPreview.geneScreenNewMembersYtd ?? "—"}</strong></p>
          <p>SCAN admin YTD: <strong>{metricPreview.uscScanAdminYtd ?? "—"}</strong></p>
          <p>CLARiTI admin YTD: <strong>{metricPreview.claritiAdminYtd ?? "—"}</strong></p>
          <p>Autopsies w/ / w/o:{" "}
            <strong>
              {metricPreview.autopsiesDiedWith ?? "—"} / {metricPreview.autopsiesDiedWithout ?? "—"}
            </strong>
          </p>
          <p className="sm:col-span-2 text-xs text-cpbh-navy/55">
            Live preview from dashboard JSON · prior month for PDF:{" "}
            {prior ? prior.monthLabel : "none saved yet"}
          </p>
        </div>
      </section>

      <section className="dashboard-card">
        <h3 className="font-semibold text-cpbh-navy mb-2">Budget summary ($ input)</h3>
        <button
          type="button"
          onClick={handleLoadPgTemplate}
          className="text-sm text-cpbh-sky hover:underline mb-3"
        >
          Load PG finance template (Oct 2026 snapshot) as starting $
        </button>
        <ul className="space-y-2 mb-3">
          {budgetLines.map((line) => (
            <li key={line.id} className="flex flex-wrap gap-2 items-center">
              <input
                type="text"
                value={line.label}
                onChange={(e) =>
                  setBudgetLines((rows) =>
                    rows.map((r) =>
                      r.id === line.id ? { ...r, label: e.target.value } : r,
                    ),
                  )
                }
                className="flex-1 min-w-[200px] rounded border border-cpbh-mist px-2 py-1.5 text-sm"
                placeholder="Line label"
              />
              <input
                type="number"
                value={line.amountUsd ?? ""}
                onChange={(e) =>
                  setBudgetLines((rows) =>
                    rows.map((r) =>
                      r.id === line.id
                        ? {
                            ...r,
                            amountUsd:
                              e.target.value === ""
                                ? null
                                : Number(e.target.value),
                          }
                        : r,
                    ),
                  )
                }
                className="w-36 rounded border border-cpbh-mist px-2 py-1.5 text-sm"
                placeholder="USD"
              />
              <button
                type="button"
                aria-label="Remove budget line"
                onClick={() =>
                  setBudgetLines((rows) => rows.filter((r) => r.id !== line.id))
                }
                className="text-cpbh-navy/45 hover:text-red-600 text-sm"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() =>
            setBudgetLines((rows) => [
              ...rows,
              { id: newId(), label: "", amountUsd: null },
            ])
          }
          className="text-sm text-cpbh-sky hover:underline"
        >
          + Add budget line
        </button>
        <textarea
          value={budgetNotes}
          onChange={(e) => setBudgetNotes(e.target.value)}
          rows={2}
          className="mt-3 w-full rounded border border-cpbh-mist px-2 py-1.5 text-sm"
          placeholder="Budget notes (optional)"
        />
      </section>

      <section className="dashboard-card">
        <h3 className="font-semibold text-cpbh-navy mb-2">
          Upcoming REC seminars (auto at save)
        </h3>
        <p className="text-xs text-cpbh-navy/55 mb-2">
          Next sessions from recSpeakerSeries.json: {draft.upcomingRec.length} listed
        </p>
        <ul className="text-sm space-y-1 max-h-40 overflow-y-auto">
          {draft.upcomingRec.slice(0, 8).map((r) => (
            <li key={`${r.date}-${r.speaker}`}>
              {r.date} · {r.speaker} · {r.title}
            </li>
          ))}
        </ul>
      </section>

      <section className="dashboard-card">
        <h3 className="font-semibold text-cpbh-navy mb-2">
          Upcoming ORE community events (manual)
        </h3>
        {oreRows.map((row, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2">
            <input
              type="date"
              value={row.date}
              onChange={(e) => {
                const v = e.target.value;
                setOreRows((rows) =>
                  rows.map((r, j) => (j === i ? { ...r, date: v } : r)),
                );
              }}
              className="rounded border border-cpbh-mist px-2 py-1.5 text-sm"
            />
            <input
              type="text"
              value={row.title}
              placeholder="Event title"
              onChange={(e) => {
                const v = e.target.value;
                setOreRows((rows) =>
                  rows.map((r, j) => (j === i ? { ...r, title: v } : r)),
                );
              }}
              className="rounded border border-cpbh-mist px-2 py-1.5 text-sm"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => setOreRows((r) => [...r, emptyOre()])}
          className="text-sm text-cpbh-sky hover:underline"
        >
          + Add ORE event
        </button>
      </section>

      <section className="dashboard-card">
        <h3 className="font-semibold text-cpbh-navy mb-2">
          Upcoming funding opportunities (manual)
        </h3>
        {fundingRows.map((row, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-2">
            <input
              type="text"
              value={row.title}
              placeholder="Title"
              onChange={(e) => {
                const v = e.target.value;
                setFundingRows((rows) =>
                  rows.map((r, j) => (j === i ? { ...r, title: v } : r)),
                );
              }}
              className="rounded border border-cpbh-mist px-2 py-1.5 text-sm sm:col-span-2"
            />
            <input
              type="date"
              value={row.dueDate ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                setFundingRows((rows) =>
                  rows.map((r, j) => (j === i ? { ...r, dueDate: v } : r)),
                );
              }}
              className="rounded border border-cpbh-mist px-2 py-1.5 text-sm"
            />
            <input
              type="number"
              value={row.amountUsd ?? ""}
              placeholder="Amount USD"
              onChange={(e) => {
                const v = e.target.value === "" ? null : Number(e.target.value);
                setFundingRows((rows) =>
                  rows.map((r, j) => (j === i ? { ...r, amountUsd: v } : r)),
                );
              }}
              className="rounded border border-cpbh-mist px-2 py-1.5 text-sm"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => setFundingRows((r) => [...r, emptyFunding()])}
          className="text-sm text-cpbh-sky hover:underline"
        >
          + Add funding row
        </button>
      </section>
    </div>
  );
}