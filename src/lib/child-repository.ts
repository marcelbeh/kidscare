import type { Tables, TablesInsert } from "../integrations/supabase/database.types";
import { isEncryptedPayload } from "../domain/encrypted-payload";
import { childInputSchema, type ChildInput } from "../domain/models";
import { defaultChildAvatar, type ChildAvatarKey } from "../domain/child-avatar";
import { summarizeSyncStatuses, type SyncStatusSummary } from "../domain/sync-status";
import { localDb, type SyncOperation } from "./local-db";
import { encryptLocalChild, protectLocalPayload, readLocalChild, revealLocalPayload } from "./local-crypto";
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

  const cachedRows = await Promise.all(localRows.map(readLocalChild));
  if (!supabase || !navigator.onLine) return cachedRows;

  const pending = await localDb.syncQueue.where("userId").equals(userId).toArray();
  const pendingIds = new Set(pending.filter((item) => item.table === "children").map((item) => item.recordId));

  const { data, error } = await supabase
    .from("children")
    .select("*")
    .eq("family_id", familyId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  if (error || !data) return cachedRows;

  const remoteToCache = data.filter((child) => !pendingIds.has(child.id));
  await localDb.children.bulkPut(await Promise.all(remoteToCache.map(encryptLocalChild)));
  const localPending = cachedRows.filter((child) => pendingIds.has(child.id));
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
    avatar_key: parsed.avatar_key ?? defaultChildAvatar(parsed.first_name),
    profile_image_path: null,
    notes: parsed.notes ?? null,
    created_by: userId,
    created_at: now,
    updated_at: now,
    deleted_at: null,
  };

  const encryptedChild = await encryptLocalChild(child);
  const encryptedPayload = await protectLocalPayload(child);
  const syncOperation: SyncOperation = {
      id: crypto.randomUUID(),
      userId,
      table: "children",
      recordId: child.id,
      operation: "upsert",
      payload: encryptedPayload,
      queuedAt: now,
      status: "pending",
      attempts: 0,
  };

  await localDb.transaction("rw", localDb.children, localDb.syncQueue, async () => {
    await localDb.children.put(encryptedChild);
    await localDb.syncQueue.put(syncOperation);
  });

  await syncPendingChildren();
  const pending = await localDb.syncQueue
    .where("userId")
    .equals(userId)
    .and((operation) => operation.recordId === child.id)
    .first();
  return { child, synced: !pending, syncStatus: pending?.status };
}

export async function updateChildAvatar(child: ChildRecord, avatarKey: ChildAvatarKey): Promise<ChildRecord> {
  if (!supabase || !navigator.onLine) throw new Error("Avatar können nur mit aktiver Internetverbindung gespeichert werden.");
  const { data, error } = await supabase.from("children")
    .update({ avatar_key: avatarKey })
    .eq("id", child.id)
    .eq("family_id", child.family_id)
    .select("*")
    .maybeSingle();
  if (error || !data) throw new Error("Das Tier-Avatar konnte nicht gespeichert werden.");
  await localDb.children.put(await encryptLocalChild(data));
  return data;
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
    let payload: TablesInsert<"children">;
    try {
      payload = (isEncryptedPayload(operation.payload)
        ? await revealLocalPayload<TablesInsert<"children">>(operation.payload)
        : operation.payload) as TablesInsert<"children">;
    } catch {
      // Keep unrecoverable local data private and visible as a failed operation.
      await localDb.syncQueue.update(operation.id, {
        status: "failed",
        attempts: operation.attempts + 1,
      });
      continue;
    }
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
