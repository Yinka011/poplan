import type { SupabaseClient } from "@supabase/supabase-js";

export async function getBrandDestination(supabase: SupabaseClient, email: string) {
  const [brands, memberships] = await Promise.all([
    supabase.from("brands").select("id").eq("email", email).limit(1),
    supabase.from("brand_members").select("brand_email").eq("member_email", email).limit(1),
  ]);
  if (brands.error) throw brands.error;
  if (memberships.error) throw memberships.error;
  return brands.data?.length || memberships.data?.length ? "/brand" : null;
}
