import Dexie, { type Table } from "dexie";
import type { Tables } from "../integrations/supabase/database.types";
import type { EncryptedPayload } from "../domain/encrypted-payload";

export interface EncryptedChildRow {
  id: string;
  family_id: string;
  updated_at: string;
  deleted_at: string | null;
  encrypted: EncryptedPayload;
}

export type LocalChildRow = Tables<"children"> | EncryptedChildRow;

export type SyncTable =
  | "children"
  | "weight_entries"
  | "illness_episodes"
  | "temperature_entries"
  | "symptom_entries"
  | "medications"
  | "medication_administrations"
  | "care_notes";

export interface SyncOperation {
  id: string;
  userId: string;
  table: SyncTable;
  recordId: string;
  operation: "upsert" | "delete";
  payload: EncryptedPayload | Record<string, unknown>;
  queuedAt: string;
  status: "pending" | "conflict" | "failed";
  attempts: number;
}

class KidsCareDatabase extends Dexie {
  families!: Table<Tables<"families">, string>;
  familyMembers!: Table<Tables<"family_members">, string>;
  children!: Table<LocalChildRow, string>;
  weightEntries!: Table<Tables<"weight_entries">, string>;
  illnessEpisodes!: Table<Tables<"illness_episodes">, string>;
  temperatureEntries!: Table<Tables<"temperature_entries">, string>;
  symptomEntries!: Table<Tables<"symptom_entries">, string>;
  medications!: Table<Tables<"medications">, string>;
  medicationAdministrations!: Table<Tables<"medication_administrations">, string>;
  careNotes!: Table<Tables<"care_notes">, string>;
  syncQueue!: Table<SyncOperation, string>;
  cryptoKeys!: Table<{ id: "device"; key: CryptoKey }, string>;

  constructor() {
    super("kidscare-local");
    this.version(1).stores({
      families: "id, updated_at",
      familyMembers: "id, family_id, user_id",
      children: "id, family_id, updated_at, deleted_at",
      weightEntries: "id, family_id, child_id, measured_at, updated_at, deleted_at",
      illnessEpisodes: "id, family_id, child_id, started_at, updated_at, deleted_at",
      temperatureEntries: "id, family_id, child_id, measured_at, updated_at, deleted_at",
      symptomEntries: "id, family_id, child_id, observed_at, updated_at, deleted_at",
      medications: "id, family_id, child_id, updated_at, deleted_at",
      medicationAdministrations: "id, family_id, child_id, administered_at, updated_at, deleted_at",
      careNotes: "id, family_id, child_id, recorded_at, updated_at, deleted_at",
      syncQueue: "id, table, recordId, status, queuedAt",
    });
    this.version(2).stores({
      syncQueue: "id, table, recordId, status, queuedAt, userId",
    });
    this.version(3).stores({
      cryptoKeys: "id",
    });
  }
}

export const localDb = new KidsCareDatabase();

export async function queueSyncOperation(
  operation: Omit<SyncOperation, "queuedAt" | "status" | "attempts">,
): Promise<void> {
  await localDb.syncQueue.put({
    ...operation,
    queuedAt: new Date().toISOString(),
    status: "pending",
    attempts: 0,
  });
}
