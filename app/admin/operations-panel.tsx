"use client";
import { useCallback, useEffect, useState } from "react";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Summary = Database["public"]["Functions"]["pilot_error_summary"]["Returns"];
export default function OperationsPanel() {
  const [rows, setRows] = useState<Summary>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await getSupabaseBrowserClient().rpc("pilot_error_summary");
      if (error) setError("Ringkasan operasional belum dapat dimuat. Periksa backend dan muat ulang.");
      else { setRows(data ?? []); setError(""); }
    } catch { setError("Koneksi pemantauan tidak tersedia."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void Promise.resolve().then(load); const timer = window.setInterval(() => { if (document.visibilityState === "visible") void load(); }, 60000); return () => window.clearInterval(timer); }, [load]);
  return <section className="workspace-panel" aria-labelledby="operations-title"><h2 id="operations-title">Kesehatan pilot · 24 jam terakhir</h2><p>Laporan error dari sesi login, bukan pemeriksaan uptime. Tanpa isi karya, email, URL atau stack trace. Diperbarui setiap menit saat panel terbuka.</p><button className="workspace-refresh" disabled={loading} onClick={() => void load()}>{loading ? "Memuat…" : "Muat ulang pemantauan"}</button>{error ? <p role="alert" className="account-error">{error}</p> : !loading && rows.length === 0 ? <p>Belum ada laporan error tersimpan; ini bukan jaminan semua layanan sehat.</p> : <ul>{rows.map((row) => <li key={`${row.code}-${row.path}`}><strong>{row.code}</strong> · {row.path} · {row.occurrences} laporan · terakhir {new Date(row.last_seen).toLocaleString("id-ID")}</li>)}</ul>}<p>Batas antispam: jeda 60 detik dan maksimal 10 kiriman/revisi per akun dalam 24 jam berjalan. Moderasi admin tidak terkena batas kiriman.</p></section>;
}
