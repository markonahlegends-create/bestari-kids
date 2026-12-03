import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

export type PilotErrorCode = "data_load" | "submission_write" | "moderation_write" | "unexpected_ui";
export type PilotPage = "dashboard" | "admin" | "gallery" | "other";
const lastSent = new Map<string, number>();

// Deliberately accepts no raw Error, URL, stack, work text, email or token.
export async function reportPilotError(code: PilotErrorCode, path: PilotPage) {
  const key = `${code}:${path}`;
  if (!isSupabaseConfigured() || Date.now() - (lastSent.get(key) ?? 0) < 60000) return;
  lastSent.set(key, Date.now());
  try {
    const client = getSupabaseBrowserClient();
    const { data } = await client.auth.getSession();
    if (!data.session) return; // No anonymous telemetry.
    await client.rpc("report_pilot_error", { error_code: code, page_path: path });
  } catch { /* Monitoring must never break the user's workflow or recurse. */ }
}

export function submissionFailure(message: string | undefined, fallback: string) {
  if (message?.startsWith("PILOT_RATE_LIMIT:")) return message.slice("PILOT_RATE_LIMIT:".length).trim();
  return fallback;
}
