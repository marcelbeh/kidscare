import type { Tables } from "../integrations/supabase/database.types";
import { localDb } from "./local-db";
import { supabase } from "./supabase";

export type FamilySummary = Pick<
  Tables<"families">,
  "id" | "name" | "created_by" | "created_at" | "updated_at"
>;

/**
 * Creates the family and its owner membership in one database transaction.
 * Requires an authenticated Supabase session.
 */
export async function createFamily(name: string): Promise<string> {
  const client = supabase;
  if (!client) throw new Error("Supabase ist noch nicht konfiguriert.");

  const normalizedName = name.trim();
  if (normalizedName.length < 1 || normalizedName.length > 120) {
    throw new Error("Der Familienname muss zwischen 1 und 120 Zeichen lang sein.");
  }

  const { data, error } = await client.rpc("create_family_with_owner", {
    family_name: normalizedName,
  });

  if (error) throw new Error("Die Familie konnte nicht angelegt werden.");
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
