import { createLocalEncryptionKey, decryptJson, encryptJson, isEncryptedPayload, type EncryptedPayload } from "../domain/encrypted-payload";
import type { Tables } from "../integrations/supabase/database.types";
import { localDb, type EncryptedChildRow, type LocalChildRow } from "./local-db";

async function getDeviceKey(): Promise<CryptoKey> {
  const existing = await localDb.cryptoKeys.get("device");
  if (existing) return existing.key;

  const key = await createLocalEncryptionKey();
  try {
    await localDb.cryptoKeys.add({ id: "device", key });
    return key;
  } catch (error) {
    // Another tab may have created the key between the read and insert.
    const concurrentKey = await localDb.cryptoKeys.get("device");
    if (concurrentKey) return concurrentKey.key;
    throw error;
  }
}

export async function protectLocalPayload<T>(value: T) {
  return encryptJson(await getDeviceKey(), value);
}

export async function revealLocalPayload<T>(payload: EncryptedPayload): Promise<T> {
  return decryptJson<T>(await getDeviceKey(), payload);
}

function isEncryptedChild(row: LocalChildRow): row is EncryptedChildRow {
  return "encrypted" in row && isEncryptedPayload(row.encrypted);
}

export async function readLocalChild(row: LocalChildRow): Promise<Tables<"children">> {
  if (isEncryptedChild(row)) {
    const child = await revealLocalPayload<Tables<"children">>(row.encrypted);
    if (child.id !== row.id || child.family_id !== row.family_id) {
      throw new Error("Das lokale Kinderprofil konnte nicht verifiziert werden.");
    }
    return child;
  }

  // Encrypt profile rows created by earlier KidsCare versions before exposing them.
  await writeLocalChild(row);
  return row;
}

export async function encryptLocalChild(child: Tables<"children">): Promise<EncryptedChildRow> {
  const encrypted = await protectLocalPayload(child);
  return {
    id: child.id,
    family_id: child.family_id,
    updated_at: child.updated_at,
    deleted_at: child.deleted_at,
    encrypted,
  };
}

export async function writeLocalChild(child: Tables<"children">): Promise<void> {
  await localDb.children.put(await encryptLocalChild(child));
}

/** Encrypt older unprotected IndexedDB rows before opening the private app area. */
export async function protectExistingLocalData(): Promise<void> {
  const children = await localDb.children.toArray();
  for (const row of children) {
    if (!isEncryptedChild(row)) await writeLocalChild(row as Tables<"children">);
  }

  const operations = await localDb.syncQueue.toArray();
  for (const operation of operations) {
    if (!isEncryptedPayload(operation.payload)) {
      await localDb.syncQueue.update(operation.id, {
        payload: await protectLocalPayload(operation.payload),
      });
    }
  }
}
