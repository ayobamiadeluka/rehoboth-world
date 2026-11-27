import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect("/login");
  return { supabase, claims: data.claims };
}

export async function requireAdmin() {
  const { supabase, claims } = await requireUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", claims.sub)
    .maybeSingle();

  const appMetadata = (claims.app_metadata ?? {}) as Record<string, unknown>;
  if (profile?.role !== "admin" || appMetadata.role !== "admin") {
    redirect("/dashboard");
  }
  return { supabase, claims, profile };
}
