"use client";

import "../../dashboard.css";
import { PrivatePhoto } from "../../photo-picker";
import type { WorkPackage } from "@/lib/work-package";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { ParticipantApplication, Database } from "@/lib/supabase/database.types";

type Work = Database["public"]["Tables"]["submissions"]["Row"];
type Notice = Database["public"]["Tables"]["notifications"]["Row"];
export default function WorkDetail() {
  const { id } = useParams<{ id: string }>();
  const [work, setWork] = useState<Work | null>(null);
  const [participant,setParticipant]=useState<ParticipantApplication|null>(null);
  const [history, setHistory] = useState<Notice[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError(""); setWork(null); setParticipant(null); setHistory([]);
    try {
      if (!isSupabaseConfigured()) throw new Error("Backend belum dikonfigurasi.");
      const client = getSupabaseBrowserClient();
      const { data, error: readError } = await client.from("submissions").select("*").eq("id", id).maybeSingle();
      if (readError || !data) { setWork(null); throw new Error("Kiriman tidak ditemukan atau Anda tidak memiliki akses. Silakan masuk sebagai pemilik atau admin."); }
      setWork(data);
      if(data.participant_id){const p=await client.from("participant_applications").select("*").eq("id",data.participant_id).maybeSingle();if(p.error)throw Error("Profil peserta belum dapat dimuat.");setParticipant(p.data);}

      const { data: events, error: historyError } = await client.from("notifications").select("*").eq("submission_id", id).eq("user_id", data.user_id).order("created_at", { ascending: false }).order("id").limit(50);
      if (historyError) throw new Error("Riwayat belum dapat dimuat. Coba lagi.");
      setHistory(events ?? []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Gagal memuat kiriman."); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { void Promise.resolve().then(load); }, [load]);
  const pack = work?.work_package as unknown as WorkPackage | null;
  return <main className="published-page work-detail-page">
    <header className="published-header"><Link href="/dashboard">← Dashboard saya</Link><Link href="/admin">Panel admin</Link><button className="workspace-refresh" disabled={loading} onClick={() => void load()}>Muat ulang</button></header>
    {loading && <p role="status">Memuat detail…</p>}
    {error && <p className="workspace-alert workspace-alert-error" role="alert">{error}</p>}
    {work && <><section className="workspace-panel"><span className="small-label">DETAIL PRIVAT · PEMILIK & ADMIN</span><h1>{work.title}</h1><p>{work.category} · {work.is_public ? "Tayang publik" : work.status === "approved" ? "Disetujui—belum tayang" : work.status === "rejected" ? "Perlu revisi" : "Menunggu moderasi"}</p>{participant&&<div className="workspace-review-note"><strong>Identitas privat untuk pemeriksaan</strong><p>{participant.full_name} · {participant.school} · {participant.school_level} · kelas {participant.grade}</p><p>Pendamping: {participant.guardian_name} · persetujuan {participant.status}. Data ini tidak masuk ke galeri publik.</p></div>}<div className="published-work-content">{work.content}</div>{pack && <section className="private-package"><h2>Foto paket</h2><p>Foto hanya untuk pemilik dan admin sampai karya disetujui dan ditayangkan. Foto paket ikut tampil di galeri saat karya tayang publik.</p>{pack.items.map((item, index) => <article className="package-fieldset" key={index}><h3>{item.title}</h3>{pack.category === "Jurnalistik" && <p>{pack.news_type}</p>}{item.size && <p>{item.size} · {item.medium} · {item.year}</p>}<div className="package-photo-pair">{item.photos.map((id, i) => <figure key={id}><figcaption>{pack.category === "Komik" ? `Halaman ${i+1}` : pack.category === "Gambar Mewarnai" ? i === 0 ? "Before" : "After" : "Foto / ilustrasi sendiri"}</figcaption><PrivatePhoto id={id} label={`${item.title} · ${pack.category === "Gambar Mewarnai" ? i === 0 ? "Before" : "After" : "ilustrasi"}`} /></figure>)}</div></article>)}</section>}
    <p>{Array.from(work.content).length} karakter, termasuk spasi dan baris baru.</p>{work.reviewer_note && <div className="workspace-review-note"><strong>Catatan admin:</strong> {work.reviewer_note}</div>}{work.status === "rejected" && <p><Link className="button button-primary" href={pack ? `/dashboard/unggah?revisi=${work.id}` : `/dashboard#work-${work.id}`}>Ke tombol revisi di dashboard</Link></p>}</section>
    <section className="workspace-panel"><h2>Riwayat moderasi</h2><p>Maksimal 50 peristiwa terbaru. Riwayat tersedia sejak fitur notifikasi aktif. Kiriman lama memiliki ringkasan status, bukan rekonstruksi seluruh kejadian sebelumnya.</p>{history.length ? history.map((item) => <article className="workspace-submission-card" key={item.id}><strong>{item.title}</strong><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString("id-ID")}</small></article>) : <p>Belum ada riwayat tercatat.</p>}</section></>}
  </main>;
}
