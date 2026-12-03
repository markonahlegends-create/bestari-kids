"use client";

import "../dashboard/dashboard.css";
import SponsorStrip from "../components/sponsor-strip";
import "./reading.css";
import PublishedPhoto, { type PublishedPhotoRow } from "./published-photo";
import { workExcerpt, readingMinutes } from "@/lib/reading";
import { useEffect, useState } from "react";
import ListControls, { PAGE_SIZE, searchPattern } from "../dashboard/list-controls";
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
  const [photos, setPhotos] = useState<PublishedPhotoRow[]>([]);
  const [photoError, setPhotoError] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [listPage, setListPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [works, setWorks] = useState<PublishedWork[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      setWorks([]); setPhotos([]); setPhotoError(false);
      if (!isSupabaseConfigured()) {
        setError("Halaman karya live belum dikonfigurasi.");
        setLoading(false);
        return;
      }
      const supabase = getSupabaseBrowserClient();
      let listQuery = supabase.from("published_works").select("id,category,title,content,published_at,author_alias", { count: "exact" });
      if (query) listQuery = listQuery.ilike("title", searchPattern(query));
      if (category !== "all") listQuery = listQuery.eq("category", category as PublishedWork["category"]);
      const { data, error: worksError, count } = await listQuery.order("published_at", { ascending: false }).order("id", { ascending: false }).range(listPage * PAGE_SIZE, (listPage + 1) * PAGE_SIZE - 1);
      if (worksError?.code === "PGRST103" && listPage > 0) { if (active) setListPage(0); return; }
      if (worksError) {
        void reportPilotError("data_load", "gallery");
        if (active) {
          setTotal(0);
          setError("Karya publik belum dapat dimuat. Coba lagi sebentar.");
          setLoading(false);
        }
        return;
      }
      if (data?.length) {
        const media = await supabase.from("published_work_photos").select("*").in("work_id", data.map(work => work.id)).order("item_order").order("photo_order");
        if (active) { setPhotos(media.data ?? []); setPhotoError(Boolean(media.error)); }
      }
      if (active) {
        setTotal(count ?? 0);
        if (listPage > 0 && listPage * PAGE_SIZE >= (count ?? 0)) { setListPage(Math.max(0, Math.ceil((count ?? 0) / PAGE_SIZE) - 1)); return; }
        setWorks(data ?? []);
        setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [refreshKey, query, category, listPage]);

  const leaderboard = [...works.reduce((map, work) => {
    const existing = map.get(work.author_alias) ?? { alias: work.author_alias, count: 0 };
    existing.count += 1;
    map.set(work.author_alias, existing);
    return map;
  }, new Map<string, { alias: string; count: number }>()).values()].sort((a, b) => b.count - a.count || a.alias.localeCompare(b.alias, "id"));

  return (
    <main className="published-page">
      <header className="published-header"><Link className="workspace-brand" href="/"><span className="workspace-brand-icon"><BookOpen size={17} /></span><span><strong>bestari<span>kids</span></strong><small>KARYA TERBIT</small></span></Link><div><Link href="/auth?mode=login">Masuk</Link><Link className="button button-primary" href="/">Ke beranda <ArrowLeft size={15} /></Link></div></header>
      <section className="published-intro"><span className="eyebrow"><span className="eyebrow-line" /> KARYA YANG DISETUJUI</span><h1>Cerita kecil,<br /><em>imajinasi besar.</em></h1><p>Temukan cerita, puisi, dan warna dari imajinasi. Nikmati cuplikannya, lalu buka karya lengkap untuk membaca dengan nyaman. Hanya karya dan foto yang disetujui serta ditayangkan admin yang muncul; identitas pribadi tidak ditampilkan.</p><div className="published-safety"><ShieldCheck size={16} /><span>Karya peserta dampingan memerlukan persetujuan wali dan review admin. Identitas pribadi tidak ditayangkan.</span></div></section>
      <SponsorStrip placement="Galeri · sebelum daftar karya"/><div className="published-grid">
        <section className="published-works" aria-labelledby="published-list-title"><div className="published-section-heading"><div><span className="small-label">KARYA PUBLIK</span><h2 id="published-list-title">Pilihan kurator</h2></div><button className="workspace-refresh" type="button" disabled={loading} onClick={() => setRefreshKey((key) => key + 1)}><RefreshCw size={15} /> Muat ulang</button><span className="published-count">{loading ? "…" : total} karya</span></div>
          <ListControls id="gallery" query={query} onSearch={(value) => { setQuery(value); setListPage(0); }} page={listPage} total={total} busy={loading} onPage={setListPage}>
            <label className="account-field" htmlFor="gallery-category"><span>Rubrik karya</span><select id="gallery-category" value={category} onChange={(event) => { setCategory(event.target.value); setListPage(0); }}><option value="all">Semua rubrik</option><option value="Puisi">Puisi</option><option value="Cerpen">Cerpen</option><option value="Jurnalistik">Jurnalistik</option><option value="Visual Art">Visual Art</option><option value="Gambar Mewarnai">Gambar Mewarnai</option><option value="Komik">Komik</option><option value="Poster">Poster</option></select></label>
          </ListControls>
          {photoError && <p className="workspace-alert" role="status">Sebagian ilustrasi belum dapat dimuat. Gunakan Muat ulang untuk mencoba lagi.</p>}
          {loading ? <div className="workspace-loading published-loading"><LoaderCircle size={23} className="auth-spinner" /><p>Memuat karya terbit…</p></div> : error ? <div className="workspace-alert workspace-alert-error" role="alert">{error}</div> : works.length === 0 ? <div className="workspace-empty"><span><Sparkles size={20} /></span><strong>Tidak ada karya yang cocok</strong><p>Ubah pencarian atau rubrik. Karya uji tampil setelah admin menyetujui dan menayangkannya.</p></div> : <div className="published-work-list">{works.map((work) => <article className="published-work-card" key={work.id}>{photos.find(photo => photo.work_id === work.id) ? <PublishedPhoto photo={photos.find(photo => photo.work_id === work.id)!} cover /> : <div className="reading-art" aria-hidden="true"><BookOpen size={32} /><span>{work.category}</span></div>}<div className="reading-card-body"><div className="published-work-meta"><span className="workspace-category-tag">{work.category}</span><span>{work.published_at ? formatDate(work.published_at) : ""}</span></div><h3><Link href={`/karya/${work.id}`}>{work.title}</Link></h3><p className="published-work-author">oleh <strong>{work.author_alias}</strong></p><p className="reading-excerpt">{workExcerpt(work.content)}</p><div className="reading-card-footer"><span>{readingMinutes(work.content)} menit baca</span><Link href={`/karya/${work.id}`} className="reading-more" aria-label={`Baca Selanjutnya: ${work.title}`}>Baca Selanjutnya <span aria-hidden="true">↗</span></Link></div></div></article>)}</div>}
        </section>
        <div className="gallery-side-column"><SponsorStrip placement="Sidebar galeri" variant="sidebar"/><aside className="published-leaderboard" aria-labelledby="published-rank-title"><div className="published-section-heading"><div><span className="small-label">ALIAS SAJA</span><h2 id="published-rank-title">Peserta di halaman ini</h2></div><span className="workspace-panel-icon"><Sparkles size={17} /></span></div><p className="published-leaderboard-copy">Rekap hanya dari hasil pada halaman ini, mengikuti pencarian dan rubrik. Bukan peringkat keseluruhan, penilaian kualitas atau penentu hadiah.</p>{loading ? <p className="published-muted">Memuat…</p> : leaderboard.length === 0 ? <p className="published-muted">Belum ada peserta dengan karya yang ditayangkan.</p> : <ol className="published-rank-list">{leaderboard.map((participant, index) => <li key={participant.alias}><span className="published-rank-number">{String(index + 1).padStart(2, "0")}</span><span className="published-rank-alias">{participant.alias}</span><span className="published-rank-count">{participant.count} <small>{participant.count === 1 ? "karya" : "karya"}</small></span></li>)}</ol>}<div className="published-leaderboard-note"><ShieldCheck size={15} /><span>Hanya alias peserta dewasa yang karyanya telah dipublikasikan admin.</span></div></aside></div>
      </div>
      <footer className="published-footer"><span>Bestari Kids · galeri karya terbit</span><Link href="/">Tentang Bestari Kids</Link></footer>
    </main>
  );
}
