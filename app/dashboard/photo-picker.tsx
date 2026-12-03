"use client";
import { useEffect, useId, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export async function photoAction(id: string, file?: File) {
  const body = new FormData(); body.set("id", id);
  if (file) body.set("file", file); else body.set("action", "delete");
  const { data, error } = await getSupabaseBrowserClient().functions.invoke("bestari-work-photo", { body });
  if (error) {
    let message = "Pemrosesan foto gagal. Periksa koneksi lalu coba lagi.";
    try { message = (await error.context.json()).error ?? message; } catch { /* no response body */ }
    throw new Error(message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
export function PrivatePhoto({ id, label }: { id: string; label: string }) {
  const [url, setUrl] = useState(""); const [error, setError] = useState(""); const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true; let objectUrl = "";
    const load = async () => {
      setUrl(""); setError("");
      const client = getSupabaseBrowserClient();
      const { data: row, error: readError } = await client.from("work_photos").select("path,verified").eq("id", id).maybeSingle();
      if (readError || !row?.verified) { if (active) setError("Foto tidak tersedia atau akses ditolak."); return; }
      const { data, error: downloadError } = await client.storage.from("bestari-private-works").download(row.path);
      if (!active) return;
      if (downloadError || !data) { setError("Foto belum dapat dimuat."); return; }
      objectUrl = URL.createObjectURL(data); setUrl(objectUrl);
    };
    void load();
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, retry]);
  return <div className="private-photo">{url ? <>{/* Blob URL from authenticated private Storage download; never public. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={url} alt={label} /></> : error ? <p role="alert">{error} <button type="button" className="workspace-refresh" onClick={() => setRetry((n) => n + 1)}>Coba muat foto</button></p> : <p role="status">Memuat foto privat…</p>}</div>;
}
export default function PhotoPicker({ value, label, disabled, onChange, onBusy }: { value?: string; label: string; disabled: boolean; onChange: (id: string) => void; onBusy: (busy: boolean) => void }) {
  const inputId = useId(); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const upload = async (file?: File) => {
    if (!file) return;
    setError("");
    if (file.type !== "image/jpeg" || file.size > 5242880 || !file.size) { setError("Pilih JPG/JPEG maksimal 5 MB, bukan PNG/HEIC/PDF."); return; }
    setBusy(true); onBusy(true); let reserved = "";
    try {
      const { data, error } = await getSupabaseBrowserClient().rpc("reserve_work_photo");
      if (error || !data) throw new Error(error?.message ?? "Slot foto tidak tersedia.");
      reserved = data.id;
      await photoAction(reserved, file);
      onChange(reserved);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unggah gagal.");
      if (reserved) { try { await photoAction(reserved); } catch { setError((message) => message + " Slot belum terhapus; gunakan Kelola foto lepas."); } }
    } finally { setBusy(false); onBusy(false); }
  };
  return <div className="photo-picker">
    <label className="account-field" htmlFor={inputId}><span>{label}</span><small>JPG asli · maksimal 5 MB · minimal 600 × 600 piksel · maksimal 16 megapiksel. Batas teknis pilot, bukan jaminan kualitas cetak.</small><input id={inputId} type="file" accept="image/jpeg,.jpg,.jpeg" disabled={disabled || busy} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} /></label>
    {busy && <p role="status">Mengunggah dan memproses JPEG di server…</p>}
    {error && <p className="account-error" role="alert">{error}</p>}
    {value && <><PrivatePhoto key={value} id={value} label={label} /><p className="photo-ready">✓ Foto tersimpan privat</p><button type="button" className="button button-outline" disabled={disabled || busy} onClick={() => onChange("")}>Lepaskan foto</button><small>Foto lepas belum dihapus dari server. Gunakan Kelola foto lepas untuk menghapusnya.</small></>}
  </div>;
}
