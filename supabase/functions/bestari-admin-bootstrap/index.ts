import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://bestari-kids.vercel.app",
  "https://bestari-kids-git-arena-2f-ea846b-markonahlegends-2875s-projects.vercel.app",
  "https://bestari-kids-qp5txet85-markonahlegends-2875s-projects.vercel.app",
  "http://localhost:3000",
  "http://localhost:3001",
]);

function jsonResponse(origin: string, body: Record<string, unknown>, status = 200) {
  const corsOrigin = allowedOrigins.has(origin) ? origin : "https://bestari-kids.vercel.app";
  return new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": corsOrigin,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin") ?? "";
  if (request.method === "OPTIONS") return jsonResponse(origin, {}, 204);
  if (request.method !== "POST") return jsonResponse(origin, { error: "Metode tidak diizinkan." }, 405);
  if (!allowedOrigins.has(origin)) return jsonResponse(origin, { error: "Origin tidak diizinkan." }, 403);

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const adminEmail = Deno.env.get("BESTARI_ADMIN_EMAIL")?.trim().toLowerCase();
  if (!projectUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(origin, { error: "Konfigurasi server Supabase belum lengkap." }, 503);
  }
  if (!adminEmail) {
    return jsonResponse(origin, { error: "Admin awal belum disetel. Minta pemilik proyek menetapkan email admin." }, 503);
  }

  const authorization = request.headers.get("Authorization") ?? "";
  const token = authorization.toLowerCase().startsWith("bearer ") ? authorization.slice(7).trim() : "";
  if (!token) return jsonResponse(origin, { error: "Silakan masuk terlebih dahulu." }, 401);

  const authClient = createClient(projectUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: userResult, error: authError } = await authClient.auth.getUser(token);
  if (authError || !userResult.user) return jsonResponse(origin, { error: "Sesi tidak valid. Silakan masuk kembali." }, 401);
  const user = userResult.user;
  if (!user.email_confirmed_at) return jsonResponse(origin, { error: "Konfirmasi email terlebih dahulu sebelum aktivasi admin." }, 403);
  if (user.email?.trim().toLowerCase() !== adminEmail) {
    return jsonResponse(origin, { error: "Akun ini tidak termasuk admin awal yang diizinkan." }, 403);
  }

  const adminClient = createClient(projectUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: admins, error: listError } = await adminClient
    .from("profiles")
    .select("id")
    .eq("role", "admin")
    .limit(1);
  if (listError) return jsonResponse(origin, { error: "Tidak dapat memeriksa status admin." }, 500);
  if (admins?.some((admin) => admin.id === user.id)) {
    return jsonResponse(origin, { message: "Akun ini sudah menjadi admin Bestari Kids." });
  }
  if (admins && admins.length > 0) {
    return jsonResponse(origin, { error: "Admin awal sudah diaktifkan; bootstrap tidak dapat digunakan lagi." }, 409);
  }

  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) return jsonResponse(origin, { error: "Tidak dapat memeriksa profil akun." }, 500);
  if (!profile) return jsonResponse(origin, { error: "Profil belum siap. Muat ulang halaman lalu coba kembali." }, 409);
  if (profile.role !== "member") return jsonResponse(origin, { error: "Peran akun tidak dapat diubah melalui bootstrap." }, 409);

  const { data: promoted, error: promoteError } = await adminClient
    .from("profiles")
    .update({ role: "admin" })
    .eq("id", user.id)
    .eq("role", "member")
    .select("id")
    .maybeSingle();
  if (promoteError) {
    if (promoteError.code === "23505") return jsonResponse(origin, { error: "Admin awal sudah diaktifkan." }, 409);
    return jsonResponse(origin, { error: "Aktivasi admin gagal." }, 500);
  }
  if (!promoted) return jsonResponse(origin, { error: "Admin awal sudah diaktifkan." }, 409);

  return jsonResponse(origin, { message: "Akun admin awal berhasil diaktifkan. Muat dashboard kembali." });
});
