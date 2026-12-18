import seedStore from "@/data/monthlyMeetingSnapshots.seed.json";
import type { MonthlySnapshot, MonthlySnapshotStore } from "./types";

const STORAGE_KEY = "usc-adrc-monthly-meeting-snapshots-v1";

function isStore(value: unknown): value is MonthlySnapshotStore {
  return (
    typeof value === "object" &&
    value != null &&
    (value as MonthlySnapshotStore).version === 1 &&
    Array.isArray((value as MonthlySnapshotStore).snapshots)
  );
}

export function loadMonthlySnapshotStore(): MonthlySnapshotStore {
  if (typeof window === "undefined") {
    return seedStore as MonthlySnapshotStore;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return structuredClone(seedStore as MonthlySnapshotStore);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isStore(parsed)) {
      return structuredClone(seedStore as MonthlySnapshotStore);
    }
    const merged = new Map<string, MonthlySnapshot>();
    for (const s of (seedStore as MonthlySnapshotStore).snapshots) {
      merged.set(s.monthKey, s);
    }
    for (const s of parsed.snapshots) {
      merged.set(s.monthKey, s);
    }
    return {
      version: 1,
      snapshots: Array.from(merged.values()).sort((a, b) =>
        a.monthKey.localeCompare(b.monthKey),
      ),
    };
  } catch {
    return structuredClone(seedStore as MonthlySnapshotStore);
  }
}

export function saveMonthlySnapshotStore(store: MonthlySnapshotStore): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function upsertSnapshot(
  store: MonthlySnapshotStore,
  snapshot: MonthlySnapshot,
): MonthlySnapshotStore {
  const next = store.snapshots.filter((s) => s.monthKey !== snapshot.monthKey);
  next.push(snapshot);
  next.sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  return { version: 1, snapshots: next };
}

export function getSnapshotForMonth(
  store: MonthlySnapshotStore,
  monthKey: string,
): MonthlySnapshot | undefined {
  return store.snapshots.find((s) => s.monthKey === monthKey);
}

export function priorMonthKey(monthKey: string): string | null {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!m) return null;
  let y = Number(m[1]);
  let mo = Number(m[2]) - 1;
  if (mo < 1) {
    mo = 12;
    y -= 1;
  }
  return `${y}-${String(mo).padStart(2, "0")}`;
}

export function currentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function monthLabelFromKey(monthKey: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!m) return monthKey;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function exportStoreJson(store: MonthlySnapshotStore): void {
  const blob = new Blob([JSON.stringify(store, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `USC_ADRC_Monthly_Snapshots_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}