/**
 * Ask GitHub Actions to run the NIH sync (shared feed for all users).
 * Requires NEXT_PUBLIC_ADRC_SYNC_WORKFLOW_URL — a small proxy you control that
 * calls workflow_dispatch with a secret token (never embed the token in the dashboard).
 */
export async function triggerAdrcPubsGrantsGithubSync(): Promise<boolean> {
  const url = process.env.NEXT_PUBLIC_ADRC_SYNC_WORKFLOW_URL?.trim();
  if (!url) return false;
  try {
    const res = await fetch(url, { method: "POST", cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}