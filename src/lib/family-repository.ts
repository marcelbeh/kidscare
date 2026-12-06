import { supabase } from "./supabase";

export interface FamilySummary {
  id: string;
  name: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

/**
 * Creates the family and its owner membership in one database transaction.
 * Requires an authenticated Supabase session.
 */
export async function createFamily(name: string): Promise<string> {
  const client = supabase;
  if (!client) {
    throw new Error("Supabase ist noch nicht konfiguriert.");
  }

  const normalizedName = name.trim();
  if (normalizedName.length < 1 || normalizedName.length > 120) {
    throw new Error("Der Familienname muss zwischen 1 und 120 Zeichen lang sein.");
  }

  const { data, error } = await client.rpc("create_family_with_owner", {
    family_name: normalizedName,
  });

  if (error) {
    throw new Error("Die Familie konnte nicht angelegt werden.");
  }

  return data;
}

export async function listMyFamilies(): Promise<FamilySummary[]> {
  const client = supabase;
  if (!client) {
    throw new Error("Supabase ist noch nicht konfiguriert.");
  }

  const { data, error } = await client
    .from("families")
    .select("id,name,created_by,created_at,updated_at")
    .order("created_at", { ascending: true });

  if (error) {
    throw new Error("Die Familienübersicht konnte nicht geladen werden.");
  }

  return data ?? [];
}
