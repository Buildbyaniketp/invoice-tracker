import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export interface AuthedUser {
  userId: string;
  email: string | null;
  profile: Profile;
}

/** Returns the current user + profile, or null if not signed in. */
export async function getAuthedUser(): Promise<AuthedUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  return {
    userId: user.id,
    email: user.email ?? null,
    profile:
      (profile as Profile) ?? {
        id: user.id,
        full_name: user.email ?? null,
        role: "staff",
      },
  };
}

/** Like getAuthedUser but redirects to /login when not signed in. */
export async function requireUser(): Promise<AuthedUser> {
  const authed = await getAuthedUser();
  if (!authed) redirect("/login");
  return authed;
}

/** Throws when the current user is not a manager (use inside server actions). */
export async function assertManager(): Promise<AuthedUser> {
  const authed = await requireUser();
  if (authed.profile.role !== "manager") {
    throw new Error("Forbidden: manager role required.");
  }
  return authed;
}
