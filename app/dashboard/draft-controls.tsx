"use client";

import { useEffect, useState } from "react";
import { DRAFT_TTL, draftKey, parseDraft, type LocalDraft } from "@/lib/local-drafts";
import type { SubmissionCategory } from "@/lib/supabase/database.types";

type Props = {
  userId: string; workId: string | null; title: string; content: string; category: SubmissionCategory;
  disabled: boolean;
  onRestore: (draft: Pick<LocalDraft, "title" | "content" | "category">) => void;
  onBlocked: (blocked: boolean) => void;
};
export default function DraftControls({ userId, workId, title, content, category, disabled, onRestore, onBlocked }: Props) {
  const key = draftKey(userId, workId);
  const [mode, setMode] = useState<"loading" | "choose" | "active" | "unavailable">("loading");
  const [stored, setStored] = useState<LocalDraft | null>(null);
  const [message, setMessage] = useState("Memeriksa draft perangkat…");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(key);
        const draft = raw ? parseDraft(raw, userId, workId) : null;
        if (draft && Date.now() - Date.parse(draft.savedAt) >= DRAFT_TTL) {
          localStorage.removeItem(key);
          setMessage("Draft perangkat yang melewati 7 hari dihapus saat dibuka."); setMode("active");
        } else if (draft) { setStored(draft); setMode("choose"); setMessage("Draft tersimpan ditemukan. Pilih pulihkan atau hapus sebelum melanjutkan."); }
        else { setMode("active"); setMessage("Belum ada draft perangkat untuk formulir ini."); }
      } catch { setMode("unavailable"); setError("Draft tidak dapat dibaca atau penyimpanan browser diblokir. Teks di formulir tidak dihapus; autosave tidak aktif."); }
    });
    const changed = (event: StorageEvent) => {
      if (event.storageArea === localStorage && (event.key === key || event.key === null)) {
        setMode("unavailable"); setError("Draft berubah di tab lain. Autosave tab ini dihentikan agar tidak saling menimpa. Salin teks yang ingin dipertahankan sebelum memuat ulang.");
      }
    };
    window.addEventListener("storage", changed);
    return () => { active = false; window.removeEventListener("storage", changed); };
  }, [key, userId, workId]);

  useEffect(() => { onBlocked(mode === "loading" || mode === "choose"); }, [mode, onBlocked]);

  useEffect(() => {
    if (mode !== "active" || disabled) return;
    try {
      if (!title && !content) { localStorage.removeItem(key); return; }
      const draft: LocalDraft = { version: 1, userId, workId, category, title, content, savedAt: new Date().toISOString() };
      localStorage.setItem(key, JSON.stringify(draft));
      // Use a microtask for status updates; values are saved immediately without a debounce timer.
      void Promise.resolve().then(() => setMessage("Draft tersimpan otomatis di perangkat ini."));
    } catch {
      void Promise.resolve().then(() => { setMode("unavailable"); setError("Draft gagal disimpan: penyimpanan penuh atau diblokir. Teks masih ada di formulir. Salin sebelum meninggalkan halaman."); });
    }
  }, [mode, key, userId, workId, title, content, category, disabled]);

  const discard = () => {
    if (!window.confirm("Hapus draft perangkat dan kosongkan formulir? Kiriman yang sudah tersimpan di server tidak diubah.")) return;
    try {
      localStorage.removeItem(key); onRestore({ title: "", content: "", category: "Cerpen" });
      setStored(null); setError(""); setMessage("Draft perangkat dihapus."); setMode("active");
    } catch { setError("Draft belum dapat dihapus dari perangkat. Periksa pengaturan penyimpanan browser."); }
  };
  return <aside className="workspace-draft-box" aria-labelledby="draft-label">
    <strong id="draft-label">Draft lokal {workId ? "revisi" : "kiriman baru"}</strong>
    <p>Disimpan otomatis di browser/perangkat ini, dipisahkan per akun dan kiriman. Bukan backup server dan tidak dienkripsi. Orang yang mengakses browser ini dapat membacanya. Jangan simpan identitas peserta dalam draft; hapus draft pada perangkat bersama. Draft tetap ada setelah keluar akun; draft lewat 7 hari dihapus saat dibuka.</p>
    {error ? <p role="alert" className="account-error">{error}</p> : <p role="status">{message}</p>}
    {mode === "choose" && stored && <p>Disimpan: {new Date(stored.savedAt).toLocaleString("id-ID")}. Isi belum dimasukkan ke formulir.</p>}
    <div className="workspace-review-actions">
      {mode === "choose" && stored && <button type="button" className="button button-primary" disabled={disabled} onClick={() => { onRestore(stored); setStored(null); setMode("active"); setMessage("Draft dipulihkan ke formulir. Belum dikirim ke server."); }}>Pulihkan draft</button>}
      <button type="button" className="button button-outline" disabled={disabled || mode === "loading"} onClick={discard}>Hapus draft & kosongkan formulir</button>
      {mode === "unavailable" && <button type="button" className="button button-outline" onClick={() => window.location.reload()}>Muat ulang (salin teks dahulu)</button>}
    </div>
  </aside>;
}
