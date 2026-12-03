"use client";

import "../dashboard/dashboard.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, LoaderCircle, RefreshCw, ShieldCheck, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

import { reportPilotError } from "@/lib/pilot-monitoring";

type PublishedWork = Database["public"]["Views"]["published_works"]["Row"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date(value));
}

export default function PublishedWorksPage() {
  const [works, setWorks] = useState<PublishedWork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      setWorks([]);
      if (!isSupabaseConfigured()) {
        setError("Halaman karya live belum dikonfigurasi.");
        setLoading(false);
        return;
      }
      const supabase = getSupabaseBrowserClient();
      const { data, error: worksError } = await supabase
        .from("published_works")
        .select("id,category,title,content,published_at,author_alias")
        .order("published_at", { ascending: false });
      if (worksError) {
        void reportPilotError("data_load", "gallery");
        if (active) {
          setError("Karya publik belum dapat dimuat. Coba lagi sebentar.");
          setLoading(false);
        }
        return;
      }
      if (active) {
        setWorks(data ?? []);
        setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [refreshKey]);

  const leaderboard = [...works.reduce((map, work) => {
    const existing = map.get(work.author_alias) ?? { alias: work.author_alias, count: 0 };
    existing.count += 1;
    map.set(work.author_alias, existing);
    return map;
  }, new Map<string, { alias: string; count: number }>()).values()].sort((a, b) => b.count - a.count || a.alias.localeCompare(b.alias, "id"));

  return (
    <main className="published-page">
      <header className="published-header"><Link className="workspace-brand" href="/"><span className="workspace-brand-icon"><BookOpen size={17} /></span><span><strong>bestari<span>kids</span></strong><small>KARYA TERBIT</small></span></Link><div><Link href="/auth?mode=login">Masuk</Link><Link className="button button-primary" href="/">Ke beranda <ArrowLeft size={15} /></Link></div></header>
      <section className="published-intro"><span className="eyebrow"><span className="eyebrow-line" /> KARYA YANG DISETUJUI</span><h1>Ruang pamer <em>terbit.</em></h1><p>Hanya teks yang ditinjau dan secara khusus ditayangkan admin muncul di sini. Alias dan jumlah karya saja yang terlihat—email, sekolah, serta identitas pribadi tidak ditampilkan.</p><div className="published-safety"><ShieldCheck size={16} /><span>Pilot ini hanya untuk tester dewasa dengan data fiktif; belum dibuka untuk karya siswa.</span></div></section>
      <div className="published-grid">
        <section className="published-works" aria-labelledby="published-list-title"><div className="published-section-heading"><div><span className="small-label">KARYA PUBLIK</span><h2 id="published-list-title">Pilihan kurator</h2></div><button className="workspace-refresh" type="button" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)}><RefreshCw size={15} /> Muat ulang</button><span className="published-count">{loading ? "…" : works.length} karya</span></div>
          {loading ? <div className="workspace-loading published-loading"><LoaderCircle size={23} className="auth-spinner" /><p>Memuat karya terbit…</p></div> : error ? <div className="workspace-alert workspace-alert-error" role="alert">{error}</div> : works.length === 0 ? <div className="workspace-empty"><span><Sparkles size={20} /></span><strong>Belum ada karya terbit</strong><p>Karya uji tampil setelah akun admin menyetujui dan menayangkannya.</p></div> : <div className="published-work-list">{works.map((work) => <article className="published-work-card" key={work.id}><div className="published-work-meta"><span className="workspace-category-tag">{work.category}</span><span>{work.published_at ? formatDate(work.published_at) : ""}</span></div><h3>{work.title}</h3><p className="published-work-author">oleh <strong>{work.author_alias}</strong></p><div className="published-work-content">{work.content}</div></article>)}</div>}
        </section>
        <aside className="published-leaderboard" aria-labelledby="published-rank-title"><div className="published-section-heading"><div><span className="small-label">ALIAS SAJA</span><h2 id="published-rank-title">Peserta terbit</h2></div><span className="workspace-panel-icon"><Sparkles size={17} /></span></div><p className="published-leaderboard-copy">Urutan berdasarkan jumlah karya yang admin tayangkan. Ini rekap pameran, bukan penilaian kualitas atau penentu hadiah.</p>{loading ? <p className="published-muted">Memuat…</p> : leaderboard.length === 0 ? <p className="published-muted">Belum ada peserta dengan karya yang ditayangkan.</p> : <ol className="published-rank-list">{leaderboard.map((participant, index) => <li key={participant.alias}><span className="published-rank-number">{String(index + 1).padStart(2, "0")}</span><span className="published-rank-alias">{participant.alias}</span><span className="published-rank-count">{participant.count} <small>{participant.count === 1 ? "karya" : "karya"}</small></span></li>)}</ol>}<div className="published-leaderboard-note"><ShieldCheck size={15} /><span>Hanya alias peserta dewasa yang karyanya telah dipublikasikan admin.</span></div></aside>
      </div>
      <footer className="published-footer"><span>Bestari Kids · galeri karya terbit</span><Link href="/">Tentang pilot data fiktif</Link></footer>
    </main>
  );
}
