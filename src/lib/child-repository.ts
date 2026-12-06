import type { Tables, TablesInsert } from "../integrations/supabase/database.types";
import { childInputSchema, type ChildInput } from "../domain/models";
import { summarizeSyncStatuses, type SyncStatusSummary } from "../domain/sync-status";
import { localDb, queueSyncOperation } from "./local-db";
import { supabase } from "./supabase";

export type ChildRecord = Tables<"children">;

export async function listChildren(familyId: string): Promise<ChildRecord[]> {
  const { data: sessionData } = await supabase?.auth.getSession() ?? { data: { session: null } };
  const userId = sessionData.session?.user.id;
  if (!userId) return [];

  // Cached profiles are only available through a membership cached for this
  // signed-in account. The family ID alone is not an authorization boundary.
  const membership = await localDb.familyMembers
    .where("user_id")
    .equals(userId)
    .and((member) => member.family_id === familyId)
    .first();
  if (!membership) return [];

  const localRows = await localDb.children
    .where("family_id")
    .equals(familyId)
    .and((child) => child.deleted_at === null)
    .toArray();

  if (!supabase || !navigator.onLine) return localRows;

  const pending = await localDb.syncQueue.where("userId").equals(userId).toArray();
  const pendingIds = new Set(pending.filter((item) => item.table === "children").map((item) => item.recordId));

  const { data, error } = await supabase
    .from("children")
    .select("*")
    .eq("family_id", familyId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error || !data) return localRows;

  await localDb.children.bulkPut(data);
  const localPending = localRows.filter((child) => pendingIds.has(child.id));
  const remoteRows = data.filter((child) => !pendingIds.has(child.id));
  return [...remoteRows, ...localPending].sort((a, b) => a.first_name.localeCompare(b.first_name));
}

export async function createChild(input: ChildInput): Promise<{
  child: ChildRecord;
  synced: boolean;
  syncStatus?: "pending" | "failed" | "conflict";
}> {
  const parsed = childInputSchema.parse(input);
  if (!supabase) throw new Error("Supabase ist noch nicht konfiguriert.");

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) throw new Error("Bitte melde dich erneut an.");

  const now = new Date().toISOString();
  const child: ChildRecord = {
    id: crypto.randomUUID(),
    family_id: parsed.family_id,
    first_name: parsed.first_name,
    last_name: parsed.last_name ?? null,
    date_of_birth: parsed.date_of_birth ?? null,
    profile_image_path: null,
    notes: parsed.notes ?? null,
    created_by: userId,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };

  await localDb.transaction("rw", localDb.children, localDb.syncQueue, async () => {
    await localDb.children.put(child);
    await queueSyncOperation({
      id: crypto.randomUUID(),
      userId,
      table: "children",
      recordId: child.id,
      operation: "upsert",
      payload: child as unknown as Record<string, unknown>,
    });
  });

  await syncPendingChildren();
  const pending = await localDb.syncQueue
    .where("userId")
    .equals(userId)
    .and((operation) => operation.recordId === child.id)
    .first();
  return { child, synced: !pending, syncStatus: pending?.status };
}

/** Retries pending child-profile writes without logging any profile data. */
export async function syncPendingChildren(): Promise<void> {
  if (!supabase || !navigator.onLine) return;

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return;

  const pending = (await localDb.syncQueue.where("userId").equals(userId).toArray())
    .filter((operation) => operation.table === "children" && operation.status !== "conflict");

  for (const operation of pending) {
    const payload = operation.payload as TablesInsert<"children">;
    let error: { code?: string } | null = null;
    try {
      const result = await supabase.from("children").insert(payload);
      error = result.error;
    } catch {
      // Keep local data queued; network error details may contain user data.
      error = {};
    }

    if (error) {
      await localDb.syncQueue.update(operation.id, {
        status: error.code === "23505" ? "conflict" : "failed",
        attempts: operation.attempts + 1,
      });
    } else {
      await localDb.syncQueue.delete(operation.id);
    }
  }
}

export async function countPendingForCurrentUser(): Promise<number> {
  const status = await getSyncStatusForCurrentUser();
  return status.pending + status.failed + status.conflicts;
}

export async function getSyncStatusForCurrentUser(): Promise<SyncStatusSummary> {
  if (!supabase) return { pending: 0, failed: 0, conflicts: 0 };
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (!userId) return { pending: 0, failed: 0, conflicts: 0 };
  const operations = await localDb.syncQueue.where("userId").equals(userId).toArray();
  return summarizeSyncStatuses(operations.map((operation) => operation.status));
}
