export type QueuedSyncStatus = "pending" | "failed" | "conflict";

export interface SyncStatusSummary {
  pending: number;
  failed: number;
  conflicts: number;
}

export function summarizeSyncStatuses(statuses: readonly QueuedSyncStatus[]): SyncStatusSummary {
  return statuses.reduce<SyncStatusSummary>((summary, status) => {
    summary[status === "pending" ? "pending" : status === "failed" ? "failed" : "conflicts"] += 1;
    return summary;
  }, { pending: 0, failed: 0, conflicts: 0 });
}
