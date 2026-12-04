"use client";
import {RUBRICS} from "@/lib/rubrics";
import {useRubricFilter} from "@/lib/use-rubric-filter";
import RubricWorkspace from "../components/rubric-workspace";

import "./dashboard.css";
import ListControls, { PAGE_SIZE, searchPattern } from "./list-controls";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Bell, RefreshCw, BookOpen, Check, Clock3, ExternalLink, LoaderCircle, LogOut, PenLine, ShieldCheck, Trash2, UsersRound } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Database, SubmissionCategory } from "@/lib/supabase/database.types";

import {useWorkspaceView} from "@/lib/use-workspace-view";
import PointsPanel from "./points-panel";
import DraftControls from "./draft-controls";
import { removeDraft } from "@/lib/local-drafts";

import { reportPilotError, submissionFailure } from "@/lib/pilot-monitoring";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Submission = Database["public"]["Tables"]["submissions"]["Row"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function statusLabel(status: Submission["status"]) {
  if (status === "approved") return "Disetujui";
  if (status === "rejected") return "Perlu revisi";
  return "Menunggu moderasi";
}

export default function UserDashboardPage() {
  const router = useRouter();
  const [view,setView]=useWorkspaceView("ringkasan",["ringkasan","kiriman","pesan","teks"]);
  useEffect(()=>{const sync=()=>{const h=window.location.hash;if(h.startsWith('#work-'))setView('kiriman');if(h==='#kirim-karya')setView('teks');};window.addEventListener('hashchange',sync);void Promise.resolve().then(sync);return()=>window.removeEventListener('hashchange',sync);},[setView]);
  const [query, setQuery] = useState("");
  const [rubricFilter,setRubricFilter]=useRubricFilter();
  const [listFilter, setListFilter] = useState("all");
  const [listPage, setListPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [listBusy, setListBusy] = useState(true);
  const listRequest = useRef(0);
  const draftOwner = useRef<string | null>(null);
  const authGeneration = useRef(0);
  const [draftBlocked, setDraftBlocked] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Database["public"]["Tables"]["notifications"]["Row"][]>([]);
  const [notificationPage,setNotificationPage]=useState(0);
  const [notificationTotal,setNotificationTotal]=useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");
  const [category, setCategory] = useState<SubmissionCategory>("Cerpen");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const loadDashboard = useCallback(async () => {
    const generation = authGeneration.current;
    const request = ++listRequest.current;
    setListBusy(true);
    if (!isSupabaseConfigured()) {
      setPageError("Backend belum dikonfigurasi pada deployment ini.");
      setLoading(false);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (generation !== authGeneration.current || request !== listRequest.current) return;
    if (authError || !authData.user) {
      router.replace("/auth?mode=login");
      return;
    }
    if (draftOwner.current && draftOwner.current !== authData.user.id) {
      setTitle(""); setContent(""); setCategory("Cerpen"); setEditingId(null); setDraftBlocked(true);
    }
    draftOwner.current = authData.user.id;
    setUserId(authData.user.id);
    let listQuery = supabase.from("submissions").select("id,user_id,category,title,content,status,is_public,reviewer_note,reviewer_id,reviewed_at,created_at,published_at,work_package", { count: "exact" }).eq("user_id", authData.user.id);
    if(rubricFilter!=="all")listQuery=listQuery.eq("category",rubricFilter);
    if (query) listQuery = listQuery.ilike("title", searchPattern(query));
    if (listFilter !== "all") listQuery = listQuery.eq("status", listFilter as Submission["status"]);
    const [{ data: profileData, error: profileError }, { data: submissionData, error: submissionError, count }] = await Promise.all([
      supabase.from("profiles").select("id,alias,role,created_at").eq("id", authData.user.id).maybeSingle(),
      listQuery.order("created_at", { ascending: false }).order("id", { ascending: false }).range(listPage * PAGE_SIZE, (listPage + 1) * PAGE_SIZE - 1),
    ]);
    if (generation !== authGeneration.current || request !== listRequest.current) return;
    setListBusy(false);
    if (submissionError?.code === "PGRST103" && listPage > 0) { setListPage(0); return; }
    if (profileError || submissionError) {
      setSubmissions([]); setTotal(0);
      void reportPilotError("data_load", "dashboard");
      setPageError(profileError?.message ?? submissionError?.message ?? "Data dashboard belum dapat dimuat.");
      setLoading(false);
      return;
    }
    if (!profileData) {
      setPageError("Profil belum siap. Coba muat ulang halaman setelah beberapa detik.");
      setLoading(false);
      return;
    }
    const { data: updates, error: updatesError, count: noticeCount } = await supabase.from("notifications").select("*",{count:"exact"}).eq("user_id", authData.user.id).order("created_at", { ascending: false }).order("id").range(notificationPage*10,notificationPage*10+9);
    if (generation !== authGeneration.current || request !== listRequest.current) return;
    if (updatesError) setNotificationError("Notifikasi belum dapat dimuat. Coba muat ulang.");
    else { setNotifications(updates ?? []); setNotificationTotal(noticeCount??0); setNotificationError(""); }
    setProfile(profileData);
    setTotal(count ?? 0);
    if (listPage > 0 && listPage * PAGE_SIZE >= (count ?? 0)) { setListPage(Math.max(0, Math.ceil((count ?? 0) / PAGE_SIZE) - 1)); return; }
    setSubmissions(submissionData ?? []);
    setPageError("");
    setLoading(false);
  }, [router, query, listFilter, listPage, notificationPage, rubricFilter]);

  useEffect(() => {
    void Promise.resolve().then(() => loadDashboard());
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") { authGeneration.current++; draftOwner.current = null; setLoading(true); setTitle(""); setContent(""); setEditingId(null); setProfile(null); setUserId(null); setSubmissions([]); router.replace("/auth?mode=login"); }
      if (event === "SIGNED_IN") { authGeneration.current++; window.setTimeout(() => void loadDashboard(), 0); }
    });
    const refresh = () => { if (document.visibilityState === "visible") void loadDashboard(); };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { listener.subscription.unsubscribe(); window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [loadDashboard, router]);

  const submitWork = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setSuccess("");
    if (draftBlocked || saving) return;
    if (!userId) {
      setFormError("Sesi belum siap. Muat ulang lalu masuk kembali.");
      return;
    }
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (!cleanTitle || !cleanContent) {
      setFormError("Isi judul dan teks karya sebelum mengirim.");
      return;
    }
    const clearSentDraft = () => {
      try { removeDraft(userId, editingId); return ""; }
      catch { return " Namun draft perangkat belum dapat dihapus; hapus manual sebelum meninggalkan perangkat bersama."; }
    };
    setSaving(true);
    const supabase = getSupabaseBrowserClient();
    if (editingId) {
      const { error } = await supabase.rpc("resubmit_revision", { work_id: editingId, new_title: cleanTitle, new_content: cleanContent, new_category: category });
      if (error) { if (!error.message.startsWith("PILOT_RATE_LIMIT:")) void reportPilotError("submission_write", "dashboard"); setFormError(submissionFailure(error.message, "Revisi gagal dikirim. Pastikan status masih perlu revisi, lalu muat ulang dan coba lagi.")); }
      else {
        setEditingId(null); setTitle(""); setContent("");
        setSuccess("Revisi terkirim. Kiriman kembali privat dan menunggu moderasi ulang." + clearSentDraft());
        await loadDashboard();
      }
      setSaving(false);
      return;
    }
    const { data, error } = await supabase
      .from("submissions")
      .insert({ user_id: userId, category, title: cleanTitle, content: cleanContent })
      .select("id,user_id,category,title,content,status,is_public,reviewer_note,reviewer_id,reviewed_at,created_at,published_at,work_package")
      .single();
    if (error) {
      if (!error.message.startsWith("PILOT_RATE_LIMIT:")) void reportPilotError("submission_write", "dashboard");
      setFormError(submissionFailure(error.message, "Kiriman belum tersimpan. Periksa koneksi dan coba lagi."));
    } else if (data) {
      await loadDashboard();
      setTitle("");
      setContent("");
      setSuccess("Teks contoh terkirim ke antrean moderasi. Kiriman tersimpan di backend dan belum ditayangkan." + clearSentDraft());
    }
    setSaving(false);
  };

  const deletePending = async (submissionId: string) => {
    if (!window.confirm("Hapus kiriman contoh yang masih menunggu moderasi?")) return;
    setDeleting(submissionId);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("submissions").delete().eq("id", submissionId).eq("status", "pending").eq("is_public", false).select("id").single();
    if (error) {
      setPageError("Kiriman belum dapat dihapus. Muat ulang dan coba lagi.");
    } else {
      await loadDashboard();
    }
    setDeleting(null);
  };

  const markRead = async (id: string) => {
    const readAt = new Date().toISOString();
    const { error } = await getSupabaseBrowserClient().from("notifications").update({ read_at: readAt }).eq("id", id).select("id").single();
    if (error) setNotificationError("Gagal menandai notifikasi dibaca. Coba lagi.");
    else setNotifications((current) => current.map((item) => item.id === id ? { ...item, read_at: readAt } : item));
  };

  const signOut = async () => {
    const { error } = await getSupabaseBrowserClient().auth.signOut();
    if (error) setPageError("Sesi belum dapat ditutup. Coba lagi.");
    else router.replace("/auth?mode=login");
  };

  if (loading) {
    return <main className="workspace-loading"><LoaderCircle size={24} className="auth-spinner" /><p>Memuat dashboard aman…</p></main>;
  }

  return (
    <div className="workspace-page">
      <a className="skip-link" href="#ringkasan">Lewati ke konten utama</a>
      <header className="workspace-header">
        <Link className="workspace-brand" href="/"><span className="workspace-brand-icon"><PenLine size={17} /></span><span><strong>bestari<span>kids</span></strong><small>RUANG APRESIASI</small></span></Link>
        <div className="workspace-header-actions">
          {profile?.role === "admin" && <Link className="workspace-admin-link" href="/admin"><UsersRound size={15} /> Panel admin</Link>}
          <span className="workspace-user-pill"><span className="workspace-online-dot" />{profile?.alias ?? "Akun"}</span>
          <button className="workspace-logout" aria-label="Keluar dari akun" type="button" onClick={signOut}><LogOut size={15} /><span>Keluar</span></button>
        </div>
      </header>

      <div className="workspace-layout">
        <aside className="workspace-sidebar" aria-label="Navigasi dashboard">
          <span className="workspace-sidebar-label">MENU AKUN</span><Link className="workspace-side-link" href="/dashboard/profil">Profil & peserta dampingan</Link><Link className="workspace-side-link" href="/dashboard/unggah">Kirim paket karya</Link>
          <button className="workspace-side-link" onClick={()=>setView("ringkasan")}><BookOpen size={17} />Ringkasan</button>
          <button className="workspace-side-link" onClick={()=>setView("kiriman")}><BookOpen size={17}/>Kiriman saya</button><button className="workspace-side-link" onClick={()=>setView("pesan")}><Bell size={17}/>Notifikasi</button>
          {profile?.role === "admin" && <Link className="workspace-side-link" href="/admin"><UsersRound size={17} />Panel admin</Link>}
          <Link className="workspace-side-link" href="/"><ArrowLeft size={17} />Kembali ke galeri</Link>
          <div className="workspace-sidebar-note"><ShieldCheck size={17} /><p>Gunakan alias publik. Data peserta dampingan dan surat tetap privat.</p></div>
        </aside>

        <main className="workspace-main" id="ringkasan" data-view={view}>
          <div className="workspace-page-heading">
            <div><span className="eyebrow"><span className="eyebrow-line" /> DASHBOARD PENGGUNA</span><h1>Halo, {profile?.alias ?? "teman berkarya"}.</h1><p>Kelola karya dan progres Anda. Karya hanya terlihat oleh akun ini dan admin sampai dimoderasi.</p></div>
            <span className="workspace-live-badge"><span className="workspace-online-dot" /> Terhubung ke akun</span>
          </div>

          <section hidden={view!=="ringkasan"}><RubricWorkspace/></section><nav className="workspace-view-tabs" aria-label="Bagian dashboard">{[['ringkasan','Ringkasan'],['kiriman','Kiriman saya'],['pesan','Notifikasi']].map(([key,label])=><button key={key} type="button" aria-pressed={view===key} onClick={()=>setView(key)}>{label}</button>)}<Link href="/dashboard/unggah">＋ Kirim karya</Link></nav>
          {pageError && <div className="workspace-alert workspace-alert-error" role="alert">{pageError}<button type="button" onClick={() => void loadDashboard()}>Coba muat ulang</button></div>}

          <section hidden={view!=="pesan"} className="workspace-panel" aria-labelledby="notifications-title">
            <div className="workspace-panel-heading"><div><h2 id="notifications-title"><Bell size={18} /> Notifikasi ({notifications.filter((item) => !item.read_at).length} belum dibaca di halaman ini)</h2><p>Pembaruan di dalam aplikasi, diperiksa setiap 15 detik saat dashboard terbuka. Bukan email atau push browser.</p></div><button type="button" className="workspace-refresh" onClick={() => void loadDashboard()}><RefreshCw size={15} /> Muat ulang</button></div>
            {notificationError && <p role="alert" className="account-error">{notificationError}</p>}
            <div className="compact-inbox" aria-live="polite" aria-relevant="additions text">
              {notifications.length === 0 ? <p>Belum ada pembaruan moderasi.</p> : notifications.map((item) => <article className="workspace-submission-card" key={item.id}>
                <strong>{!item.read_at ? "Baru · " : ""}{item.title}</strong><p>{item.message}</p><small>{formatDate(item.created_at)}</small>
                {item.submission_id && <p><Link href={`/dashboard/karya/${item.submission_id}`}>Lihat kiriman</Link></p>}
                {!item.read_at && <button type="button" className="button button-outline" onClick={() => void markRead(item.id)}>Tandai dibaca</button>}
              </article>)}
            </div>
            <nav className="points-live-pagination" aria-label="Halaman notifikasi"><button className="button button-outline" disabled={!notificationPage} onClick={()=>setNotificationPage(n=>n-1)}>Pesan sebelumnya</button><span>{notificationTotal} pesan · Halaman {notificationPage+1}</span><button className="button button-outline" disabled={(notificationPage+1)*10>=notificationTotal} onClick={()=>setNotificationPage(n=>n+1)}>Pesan berikutnya</button></nav>
          </section>

          <div hidden={view!=="ringkasan"}>{profile && <PointsPanel key={profile.id} />}
          <p className="list-scope-note">Ringkasan hasil pada halaman ini, bukan total seluruh kiriman.</p>
          <div className="workspace-stat-grid">
            <article className="workspace-stat-card"><span className="workspace-stat-icon"><BookOpen size={18} /></span><span className="workspace-stat-number">{submissions.length}</span><span className="workspace-stat-label">Kiriman saya</span></article>
            <article className="workspace-stat-card"><span className="workspace-stat-icon workspace-stat-icon-gold"><Clock3 size={18} /></span><span className="workspace-stat-number">{submissions.filter((submission) => submission.status === "pending").length}</span><span className="workspace-stat-label">Menunggu moderasi</span></article>
            <article className="workspace-stat-card"><span className="workspace-stat-icon workspace-stat-icon-green"><Check size={18} /></span><span className="workspace-stat-number">{submissions.filter((submission) => submission.status === "approved").length}</span><span className="workspace-stat-label">Disetujui admin</span></article>
          </div>

          </div><section hidden={view!=="ringkasan"} className="workspace-panel dashboard-next-step"><h2>Mulai dari sini</h2><p>Lengkapi profil peserta, kirim karya, lalu pantau statusnya di Kiriman saya.</p><div className="dashboard-next-links"><Link href="/dashboard/profil">1 · Profil peserta →</Link><Link href="/dashboard/unggah">2 · Kirim karya →</Link><button onClick={()=>setView('kiriman')}>3 · Pantau kiriman →</button></div></section>
          <section hidden={view!=="teks"} className="workspace-panel" id="kirim-karya" aria-labelledby="submit-title">
            <div className="workspace-panel-heading"><div><span className="small-label">KARYA TEKS AKUN DEWASA</span><h2 id="submit-title">{editingId ? "Perbaiki dan kirim ulang karya" : "Form teks lama · tanpa foto"}</h2><p>Kiriman tersimpan di database privat dan menunggu moderasi. Antispam: jeda 60 detik, maksimal 10 kiriman/revisi per 24 jam berjalan.</p></div><span className="workspace-panel-icon"><PenLine size={18} /></span></div>
            <div className="workspace-preview-warning"><ShieldCheck size={16} /><span>Form teks lama hanya untuk karya pribadi akun dewasa. Untuk peserta dampingan, gunakan form paket dan pilih profil yang disetujui. Jangan masukkan identitas pribadi ke teks publik.</span></div>
            {editingId && <div className="workspace-review-note"><strong>Catatan admin:</strong> {submissions.find((item) => item.id === editingId)?.reviewer_note ?? "Periksa isi karya sebelum mengirim ulang."}<p>Setelah dikirim ulang, status kembali menunggu moderasi dan karya tetap privat.</p><button type="button" className="button button-outline" disabled={saving} onClick={() => { setEditingId(null); setTitle(""); setContent(""); setFormError(""); }}>Batal revisi</button></div>}
            {userId && <DraftControls key={`${userId}:${editingId ?? "new"}`} userId={userId} workId={editingId} title={title} content={content} category={category} disabled={saving} onBlocked={setDraftBlocked} onRestore={(draft) => { setTitle(draft.title); setContent(draft.content); setCategory(draft.category); setSuccess(""); setFormError(""); }} />}
            <form className="workspace-work-form" onSubmit={submitWork}>
              <div className="workspace-form-row">
                <label className="account-field" htmlFor="submission-category"><span>Rubrik teks</span><select id="submission-category" disabled={saving || draftBlocked} value={category} onChange={(event) => setCategory(event.target.value as SubmissionCategory)}><option value="Cerpen">Cerpen</option><option value="Puisi">Puisi</option><option value="Jurnalistik">Jurnalistik</option></select></label>
                <label className="account-field" htmlFor="submission-title"><span>Judul</span><input id="submission-title" disabled={saving || draftBlocked} type="text" maxLength={160} placeholder="Judul karya" value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
              </div>
              <label className="account-field" htmlFor="submission-content"><span>Teks contoh</span><textarea id="submission-content" disabled={saving || draftBlocked} rows={7} placeholder="Tuliskan karya Anda tanpa data pribadi…" value={content} onChange={(event) => setContent(event.target.value)} required /></label>
              {formError && <p className="account-error" role="alert">{formError}</p>}
              {success && <p className="auth-success" role="status">{success}</p>}
              <div className="workspace-form-footer"><span>{Array.from(content.trim()).length} karakter termasuk spasi dan baris baru. Spasi/baris kosong di awal dan akhir dirapikan saat disimpan. Belum ada batas panjang pilot.</span><button className="button button-primary" type="submit" disabled={saving || draftBlocked}>{saving ? <><LoaderCircle size={16} className="auth-spinner" /> Mengirim…</> : <>{editingId ? "Kirim ulang revisi" : "Kirim ke moderasi"} <ArrowRight size={16} /></>}</button></div>
            </form>
          </section>

          <section hidden={view!=="kiriman"} className="workspace-panel" aria-labelledby="works-title">
            <div className="workspace-panel-heading"><div><span className="small-label">HANYA TERLIHAT UNTUK ANDA & ADMIN</span><h2 id="works-title">Kiriman saya</h2><p>Status diperbarui setelah admin meninjau.</p></div><span className="workspace-panel-icon"><BookOpen size={18} /></span></div>
            <ListControls id="member" query={query} onSearch={(value) => { setQuery(value); setListPage(0); }} page={listPage} total={total} busy={listBusy} onPage={setListPage}>
              <label className="account-field" htmlFor="user-rubric"><span>Rubrik karya</span><select id="user-rubric" value={rubricFilter} onChange={e=>{setRubricFilter(e.target.value);setListPage(0);}}><option value="all">Semua rubrik</option>{RUBRICS.map(r=><option key={r} value={r}>{r}</option>)}</select></label><label className="account-field" htmlFor="member-filter"><span>Status kiriman</span><select id="member-filter" value={listFilter} onChange={(event) => { setListFilter(event.target.value); setListPage(0); }}><option value="all">Semua status</option><option value="pending">Menunggu</option><option value="rejected">Perlu revisi</option><option value="approved">Disetujui</option></select></label>
            </ListControls>
            {listBusy ? <p role="status">Memuat kiriman…</p> : submissions.length === 0 ? (
              <div className="workspace-empty"><span><BookOpen size={20} /></span><strong>Tidak ada kiriman yang cocok</strong><p>Ubah pencarian/filter, atau pilih Kirim karya untuk memulai.</p></div>
            ) : (
              <div className="workspace-submission-list">
                {submissions.map((submission) => (
                  <article className="workspace-submission-card" id={`work-${submission.id}`} key={submission.id}>
                    <div className="workspace-submission-top"><div><span className="workspace-category-tag">{submission.category}</span><h3>{submission.title}</h3><small>Dikirim {formatDate(submission.created_at)}</small></div><span className={`workspace-status workspace-status-${submission.status}`}>{submission.status === "pending" ? <Clock3 size={13} /> : submission.status === "approved" ? <Check size={13} /> : <ArrowLeft size={13} />}{submission.is_public ? "Tayang publik" : submission.status === "approved" ? "Disetujui—belum tayang" : statusLabel(submission.status)}</span></div>
                    <p><Link href={`/dashboard/karya/${submission.id}`}>Buka detail & riwayat moderasi</Link></p><p className="workspace-submission-preview">{submission.content}</p>
                    {submission.reviewer_note && <div className="workspace-review-note"><strong>Catatan admin:</strong> {submission.reviewer_note}</div>}
                    {submission.is_public && submission.published_at && <p className="workspace-published-note"><ExternalLink size={14} /> Tayang publik di galeri karya terbit.</p>}
                    {submission.work_package && <p><Link href={`/dashboard/karya/${submission.id}`}>Lihat foto paket privat</Link> · {submission.status === "rejected" && <Link href={`/dashboard/unggah?revisi=${submission.id}`}>Revisi paket & foto</Link>}</p>}
                    {submission.status === "rejected" && !submission.work_package && <button className="button button-primary" type="button" disabled={saving} onClick={() => { setView("teks"); setEditingId(submission.id); setTitle(submission.title); setContent(submission.content); setCategory(submission.category); setFormError(""); setSuccess(""); window.requestAnimationFrame(()=>document.getElementById("kirim-karya")?.scrollIntoView({ behavior: "smooth" })); }}><PenLine size={15} /> Edit & kirim ulang revisi</button>}
                    {submission.status === "pending" && <button className="workspace-delete-link" type="button" disabled={deleting === submission.id} onClick={() => void deletePending(submission.id)}><Trash2 size={14} />{deleting === submission.id ? "Menghapus…" : "Tarik kiriman"}</button>}
                  </article>
                ))}
              </div>
            )}
          </section>
          <p className="workspace-footer-note"><ShieldCheck size={15} /> Identitas peserta dan dokumen persetujuan tetap privat. <Link href="/">Kembali ke Bestari Kids</Link></p>
        </main>
      </div>
    </div>
  );
}
