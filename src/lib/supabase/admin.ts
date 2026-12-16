import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";

/**
 * Privileged Supabase client using the service role key. It bypasses database
 * access rules, so only call it from server code AFTER checking that the
 * current user is allowed to do the action (see requireAdmin / requireStaff).
 */
export function createAdminClient() {
  return createClient(env.supabaseUrl(), env.serviceRoleKey(), {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
