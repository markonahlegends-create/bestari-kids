"use client";
import {RUBRICS} from "@/lib/rubrics";
import {useRubricFilter} from "@/lib/use-rubric-filter";
import RubricWorkspace from "../components/rubric-workspace";

import "../dashboard/dashboard.css";
import { useCallback, useEffect, useRef, useState } from "react";
import {useWorkspaceView} from "@/lib/use-workspace-view";
import AdminAnalytics from "../components/admin-analytics";
import CommentModeration from "./comment-moderation";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Clock3, ExternalLink, LoaderCircle, LogOut, RefreshCw, ShieldCheck, UsersRound, X } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

import ListControls, { PAGE_SIZE, searchPattern } from "../dashboard/list-controls";

import OperationsPanel from "./operations-panel";
import { reportPilotError } from "@/lib/pilot-monitoring";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Submission = Database["public"]["Tables"]["submissions"]["Row"];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [adminView,setAdminView]=useWorkspaceView("queue",["queue","comments","messages","stats"]);
  const [query, setQuery] = useState("");
  const [rubricFilter,setRubricFilter]=useRubricFilter();
  const [searchField, setSearchField] = useState("title");
  const [listPage, setListPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [listBusy, setListBusy] = useState(true);
  const listRequest = useRef(0);
  const [filter, setFilter] = useState("all");
  const [inbox, setInbox] = useState<Database["public"]["Tables"]["notifications"]["Row"][]>([]);
  const [inboxPage,setInboxPage]=useState(0);
  const [inboxTotal,setInboxTotal]=useState(0);
  const [inboxError, setInboxError] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [aliases, setAliases] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadAdminData = useCallback(async () => {
    const request = ++listRequest.current;
    setListBusy(true);
    if (!isSupabaseConfigured()) {
      setError("Backend belum dikonfigurasi pada deployment ini.");
      setLoading(false);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    if (authError || !authData.user) {
      router.replace("/auth?mode=login&next=admin");
      return;
    }
    if (request !== listRequest.current) return;
    setUserId(authData.user.id);
    const { data: profileData, error: profileError } = await supabase.from("profiles").select("id,alias,role,created_at").eq("id", authData.user.id).maybeSingle();
    if (profileError || !profileData) {
      setError("Profil akun belum siap atau tidak dapat dibaca. Muat ulang halaman.");
      setLoading(false);
      return;
    }
    if (request !== listRequest.current) return;
    setProfile(profileData);
    if (profileData.role !== "admin") {
      setLoading(false);
      return;
    }
    let listQuery = supabase.from("submissions").select("id,user_id,category,title,content,status,is_public,reviewer_note,reviewer_id,reviewed_at,created_at,published_at,work_package", { count: "exact" });
    if(rubricFilter!=="all")listQuery=listQuery.eq("category",rubricFilter);
    if (query && searchField === "alias") {
      const { data: matches, error: aliasError } = await supabase.from("profiles").select("id").ilike("alias", searchPattern(query)).order("id").limit(101);
      if (request !== listRequest.current) return;
      if (aliasError || (matches?.length ?? 0) > 100) {
        setError(aliasError ? "Pencarian alias gagal. Coba lagi." : "Alias terlalu umum. Persempit pencarian (maksimal 100 akun cocok).");
        setSubmissions([]); setTotal(0); setListBusy(false); setLoading(false); return;
      }
      listQuery = listQuery.in("user_id", (matches ?? []).map((row) => row.id));
    } else if (query) listQuery = listQuery.ilike("title", searchPattern(query));
    if (filter === "public") listQuery = listQuery.eq("is_public", true);
    else if (filter === "private") listQuery = listQuery.eq("status", "approved").eq("is_public", false);
    else if (filter !== "all") listQuery = listQuery.eq("status", filter as Submission["status"]);
    const { data: submissionData, error: submissionError, count } = await listQuery
      .order("created_at", { ascending: false }).order("id", { ascending: false })
      .range(listPage * PAGE_SIZE, (listPage + 1) * PAGE_SIZE - 1);
    if (request !== listRequest.current) return;
    setListBusy(false);
    if (submissionError?.code === "PGRST103" && listPage > 0) { setListPage(0); return; }
    if (submissionError) {
      setSubmissions([]); setTotal(0);
      void reportPilotError("data_load", "admin");
      setError("Antrean moderasi belum dapat dimuat. Pastikan skema database sudah siap.");
      setLoading(false);
      return;
    }
    const { data: notifications, error: noticeError, count: notificationCount } = await supabase.from("notifications").select("*",{count:"exact"}).eq("user_id", authData.user.id).order("created_at", { ascending: false }).order("id").range(inboxPage*10,inboxPage*10+9);
    if (request !== listRequest.current) return;
    setInboxError(noticeError ? "Notifikasi admin belum dapat dimuat." : "");
    if (!noticeError) {setInbox(notifications ?? []);setInboxTotal(notificationCount??0);}
    setTotal(count ?? 0);
    if (listPage > 0 && listPage * PAGE_SIZE >= (count ?? 0)) { setListPage(Math.max(0, Math.ceil((count ?? 0) / PAGE_SIZE) - 1)); return; }
    const rows = submissionData ?? [];
    setSubmissions(rows);
    setNotes((current) => ({ ...current, ...Object.fromEntries(rows.map((row) => [row.id, current[row.id] ?? row.reviewer_note ?? ""])) }));
    const userIds = [...new Set(rows.map((row) => row.user_id))];
    if (userIds.length) {
      const { data: profileRows } = await supabase.from("profiles").select("id,alias").in("id", userIds);
      if (request !== listRequest.current) return;
      setAliases(Object.fromEntries((profileRows ?? []).map((row) => [row.id, row.alias])));
    } else {
      setAliases({});
    }
    setError("");
    setLoading(false);
  }, [router, query, searchField, filter, listPage, inboxPage, rubricFilter]);

  useEffect(() => {
    void Promise.resolve().then(() => loadAdminData());
    if (!isSupabaseConfigured()) return;
    const supabase = getSupabaseBrowserClient();
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") { listRequest.current++; setSubmissions([]); setNotes({}); setAliases({}); setProfile(null); router.replace("/auth?mode=login&next=admin"); }
    });
    const refresh = () => { if (document.visibilityState === "visible") void loadAdminData(); };
    const timer = window.setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => { listener.subscription.unsubscribe(); window.clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, [loadAdminData, router]);

  const activateAdmin = async () => {
    setError("");
    setNotice("");
    setBusy("bootstrap");
    const { data, error: invokeError } = await getSupabaseBrowserClient().functions.invoke<{ message?: string; error?: string }>("bestari-admin-bootstrap", { body: {} });
    if (invokeError) {
      const context = invokeError.context;
      if (context instanceof Response) {
        try {
          const result = await context.json() as { error?: string };
          setError(result.error ?? invokeError.message);
        } catch {
          setError(invokeError.message);
        }
      } else {
        setError(invokeError.message);
      }
    } else if (data?.error) {
      setError(data.error);
    } else {
      setNotice(data?.message ?? "Permintaan aktivasi selesai.");
      await loadAdminData();
    }
    setBusy(null);
  };

  const updateReview = async (submission: Submission, status: "approved" | "rejected") => {
    setError("");
    setNotice("");
    setBusy(submission.id);
    const supabase = getSupabaseBrowserClient();
    const { data, error: updateError } = await supabase.from("submissions").update({
      status,
      is_public: false,
      published_at: null,
      reviewer_note: notes[submission.id]?.trim() || null,
      reviewer_id: userId,
      reviewed_at: new Date().toISOString(),
    }).eq("id", submission.id).select("id,user_id,category,title,content,status,is_public,reviewer_note,reviewer_id,reviewed_at,created_at,published_at,work_package").single();
    if (updateError) { void reportPilotError("moderation_write", "admin"); setError("Perubahan status gagal. Periksa izin admin dan coba lagi."); }
    else if (data) {
      setSubmissions((current) => current.map((row) => row.id === data.id ? data : row));
      setNotes((current) => ({ ...current, [data.id]: data.reviewer_note ?? "" }));
      setNotice(status === "approved" ? "Disetujui tetapi tetap privat. Gunakan tombol publikasi jika aman untuk contoh." : "Kiriman ditandai perlu revisi; tetap privat.");
    }
    if (!updateError) await loadAdminData();
    setBusy(null);
  };

  const togglePublication = async (submission: Submission) => {
    if (submission.status !== "approved") return;
    if (!submission.is_public && !window.confirm("Publikasikan alias dan teks ini ke halaman karya contoh yang dapat dilihat umum? Pastikan isinya hanya fiktif dan tanpa data pribadi. Foto paket yang telah Anda tinjau juga akan tampil publik. Jangan tayangkan foto berisi identitas, wajah, atau data siswa.")) return;
    setError("");
    setNotice("");
    setBusy(submission.id);
    const nextPublic = !submission.is_public;
    const { data, error: updateError } = await getSupabaseBrowserClient().from("submissions").update({
      is_public: nextPublic,
      published_at: nextPublic ? new Date().toISOString() : null,
      reviewer_id: userId,
      reviewed_at: new Date().toISOString(),
    }).eq("id", submission.id).select("id,user_id,category,title,content,status,is_public,reviewer_note,reviewer_id,reviewed_at,created_at,published_at,work_package").single();
    if (updateError) { void reportPilotError("moderation_write", "admin"); setError("Status publikasi gagal diperbarui."); }
    else if (data) {
      setSubmissions((current) => current.map((row) => row.id === data.id ? data : row));
      setNotice(nextPublic ? "Kiriman contoh ditayangkan; alias dan teks dapat dilihat publik." : "Kiriman ditarik dari halaman publik.");
    }
    if (!updateError) await loadAdminData();
    setBusy(null);
  };

  const markRead = async (id: string) => {
    const readAt = new Date().toISOString();
    const { error } = await getSupabaseBrowserClient().from("notifications").update({ read_at: readAt }).eq("id", id).select("id").single();
    if (error) setInboxError("Gagal menandai notifikasi dibaca.");
    else setInbox((items) => items.map((item) => item.id === id ? { ...item, read_at: readAt } : item));
  };

  const visibleSubmissions = submissions.filter((row) => filter === "all" || (filter === "public" ? row.is_public : filter === "private" ? row.status === "approved" && !row.is_public : row.status === filter));

  const signOut = async () => {
    await getSupabaseBrowserClient().auth.signOut();
    router.replace("/auth?mode=login&next=admin");
  };

  if (loading) return <main className="workspace-loading"><LoaderCircle size={24} className="auth-spinner" /><p>Memeriksa peran admin…</p></main>;

  return (
    <div className="workspace-page">
      <a className="skip-link" href="#antrean">Lewati ke konten utama</a>
      <header className="workspace-header">
        <Link className="workspace-brand" href="/"><span className="workspace-brand-icon"><ShieldCheck size={17} /></span><span><strong>bestari<span>kids</span></strong><small>PANEL ADMIN</small></span></Link>
        <div className="workspace-header-actions"><Link className="workspace-admin-link" href="/dashboard">Dashboard pengguna</Link><span className="workspace-user-pill"><span className="workspace-online-dot" />{profile?.alias ?? "Akun"}</span><button className="workspace-logout" aria-label="Keluar dari akun" type="button" onClick={signOut}><LogOut size={15} /><span>Keluar</span></button></div>
      </header>

      <div className="workspace-layout">
        <aside className="workspace-sidebar" aria-label="Navigasi admin"><span className="workspace-sidebar-label">MENU ADMIN</span><Link className="workspace-side-link" href="/admin/kelola">Redaksi · pengguna · iklan · statistik</Link><Link className="workspace-side-link" href="/dashboard/profil">Profil admin</Link><Link className="workspace-side-link" href="/admin/peserta">Review peserta & surat</Link><a className="workspace-side-link active" href="#antrean"><Clock3 size={17} />Antrean moderasi</a><Link className="workspace-side-link" href="/dashboard"><UsersRound size={17} />Akun saya</Link><Link className="workspace-side-link" href="/karya"><ExternalLink size={17} />Halaman publik</Link><Link className="workspace-side-link" href="/"><ArrowLeft size={17} />Kembali ke galeri</Link><div className="workspace-sidebar-note"><ShieldCheck size={17} /><p>Admin dapat meninjau kiriman. Publikasi harus dilakukan satu per satu.</p></div></aside>

        <main className="workspace-main" id="antrean">
          <div className="workspace-page-heading"><div><span className="eyebrow"><span className="eyebrow-line" /> KURASI · AKSES TERBATAS</span><h1>Panel admin.</h1><p>Antrean karya dan revisi untuk ditinjau redaksi. Hanya admin yang diizinkan dapat mengubah status.</p></div><button className="workspace-refresh" type="button" onClick={() => { setLoading(true); void loadAdminData(); }}><RefreshCw size={15} /> Muat ulang</button></div>

          {profile?.role === "admin" && <><nav className="workspace-view-tabs" aria-label="Bagian admin">{[['queue','Antrean karya'],['comments','Komentar'],['messages','Notifikasi'],['stats','Statistik']].map(([key,label])=><button key={key} aria-pressed={adminView===key} onClick={()=>setAdminView(key)}>{label}</button>)}<Link href="/admin/kelola?tab=editorial">Kelola konten →</Link></nav><div hidden={adminView!=='stats'}><AdminAnalytics/><OperationsPanel/></div><div hidden={adminView!=='comments'}><CommentModeration/></div></>}
          {error && <div className="workspace-alert workspace-alert-error" role="alert">{error}{profile?.role !== "admin" && <button type="button" onClick={activateAdmin} disabled={busy === "bootstrap"}>Coba aktivasi lagi</button>}</div>}
          {notice && <div className="workspace-alert workspace-alert-success" role="status">{notice}</div>}

          {profile?.role !== "admin" ? (
            <section className="workspace-panel workspace-admin-gate">
              <div className="workspace-panel-icon"><ShieldCheck size={20} /></div>
              <span className="small-label">PERLU DISETEL SEKALI</span>
              <h2>Aktivasi admin awal</h2>
              <p>Akun ini belum memiliki peran admin. Tombol ini hanya akan berhasil setelah email akun dikonfirmasi dan cocok dengan allowlist pemilik proyek. Aktivasi pertama saja yang diizinkan.</p>
              <button className="button button-primary" type="button" onClick={activateAdmin} disabled={busy === "bootstrap"}>{busy === "bootstrap" ? <><LoaderCircle size={16} className="auth-spinner" /> Memeriksa…</> : <>Aktifkan admin awal <ArrowRight size={16} /></>}</button>
              <small>Email admin belum disetel? Minta pemilik proyek mengonfigurasi allowlist lalu coba kembali.</small>
            </section>
          ) : (
            <>

              <section hidden={adminView!=="messages"} className="workspace-panel"><h2>Notifikasi admin ({inbox.filter((item) => !item.read_at).length} belum dibaca di halaman ini)</h2><p>Kiriman baru dan revisi masuk diperiksa setiap 15 detik saat panel terbuka.</p>{inboxError && <p role="alert">{inboxError}</p>}<div className="compact-inbox" aria-live="polite">{!inbox.length && <p>Belum ada notifikasi.</p>}{inbox.map((item) => <article className="workspace-submission-card" key={item.id}><strong>{!item.read_at && "Baru · "}{item.title}</strong><p>{item.message}</p><small>{formatDate(item.created_at)}</small>{item.submission_id && <p><Link href={`/dashboard/karya/${item.submission_id}`}>Buka detail & riwayat</Link></p>}{!item.read_at && <button className="button button-outline" onClick={() => void markRead(item.id)}>Tandai dibaca</button>}</article>)}</div><nav className="points-live-pagination" aria-label="Halaman inbox admin"><button className="button button-outline" disabled={!inboxPage} onClick={()=>setInboxPage(n=>n-1)}>Pesan sebelumnya</button><span>{inboxTotal} pesan · Halaman {inboxPage+1}</span><button className="button button-outline" disabled={(inboxPage+1)*10>=inboxTotal} onClick={()=>setInboxPage(n=>n+1)}>Pesan berikutnya</button></nav></section>
              <div hidden={adminView!=="queue"}><RubricWorkspace admin/><p className="list-scope-note">Ringkasan hasil pada halaman ini, bukan total seluruh antrean.</p>
              <div className="workspace-stat-grid">
                <article className="workspace-stat-card"><span className="workspace-stat-icon"><Clock3 size={18} /></span><span className="workspace-stat-number">{submissions.filter((row) => row.status === "pending").length}</span><span className="workspace-stat-label">Menunggu moderasi</span></article>
                <article className="workspace-stat-card"><span className="workspace-stat-icon workspace-stat-icon-green"><Check size={18} /></span><span className="workspace-stat-number">{submissions.filter((row) => row.status === "approved" && !row.is_public).length}</span><span className="workspace-stat-label">Disetujui privat</span></article>
                <article className="workspace-stat-card"><span className="workspace-stat-icon workspace-stat-icon-gold"><ExternalLink size={18} /></span><span className="workspace-stat-number">{submissions.filter((row) => row.is_public).length}</span><span className="workspace-stat-label">Ditayangkan publik</span></article>
              </div>

              <section className="workspace-panel">
                <div className="workspace-panel-heading"><div><span className="small-label">KIRIMAN AKUN TERKONFIRMASI</span><h2>Antrean moderasi</h2><p>Periksa isi dan foto sebelum menyetujui. Publikasi dilakukan terpisah.</p></div><span className="workspace-panel-icon"><UsersRound size={18} /></span></div>
                <ListControls id="admin" query={query} onSearch={(value) => { setQuery(value); setListPage(0); }} page={listPage} total={total} busy={listBusy} onPage={setListPage}>
                  <label className="account-field" htmlFor="admin-rubric"><span>Rubrik karya</span><select id="admin-rubric" value={rubricFilter} onChange={e=>{setRubricFilter(e.target.value);setListPage(0);}}><option value="all">Semua rubrik</option>{RUBRICS.map(r=><option key={r} value={r}>{r}</option>)}</select></label><label className="account-field" htmlFor="search-field"><span>Cari berdasarkan</span><select id="search-field" value={searchField} onChange={(event) => { setSearchField(event.target.value); setListPage(0); }}><option value="title">Judul karya</option><option value="alias">Alias peserta</option></select></label>
                </ListControls>
                <label className="account-field" htmlFor="queue-filter"><span>Filter antrean</span><select id="queue-filter" value={filter} onChange={(event) => { setFilter(event.target.value); setListPage(0); }}><option value="all">Semua status</option><option value="pending">Menunggu</option><option value="rejected">Perlu revisi</option><option value="private">Disetujui privat</option><option value="public">Tayang publik</option></select></label>
                {listBusy ? <p role="status">Memuat antrean…</p> : visibleSubmissions.length === 0 ? <div className="workspace-empty"><span><Clock3 size={20} /></span><strong>Tidak ada kiriman pada filter ini</strong><p>Kiriman muncul setelah peserta atau pendamping mengirim karya.</p></div> : (
                  <div className="workspace-submission-list">
                    {visibleSubmissions.map((submission) => (
                      <article className="workspace-submission-card admin-submission-card" id={`work-${submission.id}`} key={submission.id}>
                        <div className="workspace-submission-top"><div><span className="workspace-category-tag">{submission.category}</span><h3>{submission.title}</h3><small>Alias {aliases[submission.user_id] ?? "peserta"} · {formatDate(submission.created_at)}</small></div><span className={`workspace-status workspace-status-${submission.status}`}>{submission.status === "pending" ? <Clock3 size={13} /> : submission.status === "approved" ? <Check size={13} /> : <X size={13} />}{submission.status === "pending" ? "Menunggu" : submission.status === "approved" ? (submission.is_public ? "Tayang publik" : "Disetujui—belum tayang") : "Perlu revisi"}</span></div>
                        <p><Link href={`/dashboard/karya/${submission.id}`}>Buka detail & riwayat moderasi</Link>{submission.work_package && <strong className="workspace-review-note"> · Paket foto privat: wajib tinjau foto di detail sebelum menyetujui.</strong>}</p><details className="moderation-reading"><summary>Baca isi karya <span>· {Array.from(submission.content).length.toLocaleString("id-ID")} karakter</span></summary><div className="workspace-admin-content">{submission.content}</div></details>
                        <label className="account-field admin-note-field" htmlFor={`review-note-${submission.id}`}><span>Catatan admin (opsional)</span><textarea id={`review-note-${submission.id}`} rows={2} maxLength={1000} placeholder="Umpan balik singkat yang membangun…" value={notes[submission.id] ?? ""} onChange={(event) => setNotes((current) => ({ ...current, [submission.id]: event.target.value }))} /></label>
                        <div className="workspace-review-actions">
                          {submission.status !== "approved" && <button className="button button-primary" type="button" disabled={busy === submission.id} onClick={() => void updateReview(submission, "approved")}>{busy === submission.id ? "Menyimpan…" : <><Check size={15} /> Setujui privat</>}</button>}
                          {submission.status !== "rejected" && <button className="button button-outline" type="button" disabled={busy === submission.id} onClick={() => void updateReview(submission, "rejected")}><X size={15} /> Minta revisi</button>}
                          {submission.status === "approved" && <button className={submission.is_public ? "button button-outline" : "button button-primary"} type="button" disabled={busy === submission.id} onClick={() => void togglePublication(submission)}>{submission.is_public ? <><ExternalLink size={15} /> Tarik dari publik</> : <><ExternalLink size={15} /> Tayangkan karya & foto</>}</button>}
                        </div>
                        {submission.is_public && <p className="workspace-published-note"><ExternalLink size={14} /> Sedang tayang publik. <Link href="/karya">Lihat halaman publik</Link></p>}
                      </article>
                    ))}
                  </div>
                )}
              </section>
              </div><p className="workspace-footer-note"><ShieldCheck size={15} /> Admin awal dibatasi ke satu akun. Email peserta tidak ditampilkan di antrean. <Link href="/karya">Buka halaman karya publik <ArrowRight size={14} /></Link></p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
