import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Vendor } from "@/lib/types";

/** All vendors, alphabetical. */
export async function getVendors(): Promise<Vendor[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendors")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Vendor[];
}
