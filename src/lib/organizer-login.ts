import { organizerDestination } from "@/lib/organizer-role";
import { supabase } from "@/lib/supabase";

export async function getOrganizerDestination(userId: string) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("organizer_mode")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return organizerDestination(profile?.organizer_mode);
}

export async function clearRejectedOrganizerSession() {
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) throw error;
}
