import type { Tables } from "../integrations/supabase/database.types";
import { localDb } from "./local-db";
import { supabase } from "./supabase";

export type FamilySummary = Pick<
  Tables<"families">,
  "id" | "name" | "created_by" | "created_at" | "updated_at"
>;

export class FamilyCreationError extends Error {
  constructor(message: string, readonly kind: "auth" | "permission" | "network" | "invalid" | "unknown") {
    super(message);
    this.name = "FamilyCreationError";
  }
}

/**
 * Creates the family and its owner membership in one database transaction.
 * Requires an authenticated Supabase session.
 */
export async function createFamily(name: string): Promise<string> {
  const client = supabase;
  if (!client) throw new FamilyCreationError("Der Familiendienst ist nicht konfiguriert. Bitte später erneut versuchen.", "unknown");

  const normalizedName = name.trim();
  if (normalizedName.length < 1 || normalizedName.length > 120) {
    throw new FamilyCreationError("Der Familienname muss zwischen 1 und 120 Zeichen lang sein.", "invalid");
  }

  let sessionResult;
  try {
    sessionResult = await client.auth.getSession();
  } catch (cause) {
    console.error("Family creation session check failed", { type: cause instanceof Error ? cause.name : typeof cause });
    throw new FamilyCreationError("Der Server ist gerade nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.", "network");
  }
  if (sessionResult.error && sessionResult.error.message.toLowerCase().includes("fetch")) {
    throw new FamilyCreationError("Der Server ist gerade nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.", "network");
  }
  if (sessionResult.error || !sessionResult.data.session) {
    throw new FamilyCreationError("Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an.", "auth");
  }

  let result;
  try {
    result = await client.rpc("create_family_with_owner", { family_name: normalizedName });
  } catch (cause) {
    console.error("Family creation RPC request failed", { type: cause instanceof Error ? cause.name : typeof cause });
    throw new FamilyCreationError("Der Server ist gerade nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.", "network");
  }
  const { data, error } = result;

  if (error) {
    // Keep diagnostics useful without logging names, JWTs, or database details.
    console.error("Family creation RPC failed", { code: error.code });
    if (!error.code || error.message.toLowerCase().includes("fetch")) {
      throw new FamilyCreationError("Der Server ist gerade nicht erreichbar. Prüfe deine Internetverbindung und versuche es erneut.", "network");
    }
    if (error.code === "PGRST301" || error.code === "PGRST302") {
      throw new FamilyCreationError("Deine Anmeldung ist abgelaufen. Bitte melde dich erneut an.", "auth");
    }
    if (error.code === "42501") {
      throw new FamilyCreationError("Dein Konto darf diese Familie nicht anlegen. Bitte melde dich erneut an oder wende dich an den Support.", "permission");
    }
    if (error.code === "22023" || error.code === "23514") {
      throw new FamilyCreationError("Der Familienname muss zwischen 1 und 120 Zeichen lang sein.", "invalid");
    }
    throw new FamilyCreationError("Die Familie konnte wegen eines Serverfehlers nicht angelegt werden. Bitte später erneut versuchen.", "unknown");
  }
  if (!data) throw new FamilyCreationError("Der Server hat keine Familien-ID zurückgegeben. Bitte später erneut versuchen.", "unknown");
  return data;
}

export async function listMyFamilies(): Promise<FamilySummary[]> {
  if (!supabase) return [];

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user.id;
  if (!userId) return [];

  if (!navigator.onLine) {
    const memberships = await localDb.familyMembers.where("user_id").equals(userId).toArray();
    const cachedFamilies = await localDb.families.bulkGet(memberships.map((member) => member.family_id));
    return cachedFamilies.filter((family): family is FamilySummary => Boolean(family));
  }

  const [familyResult, memberResult] = await Promise.all([
    supabase.from("families").select("id,name,created_by,created_at,updated_at").order("created_at", { ascending: true }),
    supabase.from("family_members").select("*").eq("user_id", userId),
  ]);

  if (!memberResult.error && memberResult.data) {
    const activeIds = new Set(memberResult.data.map((member) => member.id));
    const cachedMemberships = await localDb.familyMembers.where("user_id").equals(userId).toArray();
    const revokedIds = cachedMemberships.filter((member) => !activeIds.has(member.id)).map((member) => member.id);
    await localDb.transaction("rw", localDb.familyMembers, async () => {
      if (revokedIds.length) await localDb.familyMembers.bulkDelete(revokedIds);
      if (memberResult.data.length) await localDb.familyMembers.bulkPut(memberResult.data);
    });
  }
  if (familyResult.error || !familyResult.data) {
    const memberships = await localDb.familyMembers.where("user_id").equals(userId).toArray();
    const cachedFamilies = await localDb.families.bulkGet(memberships.map((member) => member.family_id));
    return cachedFamilies.filter((family): family is FamilySummary => Boolean(family));
  }

  await localDb.families.bulkPut(familyResult.data);
  return familyResult.data;
}
