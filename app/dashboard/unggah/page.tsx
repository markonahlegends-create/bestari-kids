"use client";
import {RUBRICS,isRubric} from "@/lib/rubrics";
import "../dashboard.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Json, ParticipantApplication, SubmissionCategory, WorkPhoto } from "@/lib/supabase/database.types";
import { blankItem, blankPackage, packageRules, type PackageItem, type WorkPackage } from "@/lib/work-package";
import PhotoPicker, { photoAction } from "../photo-picker";

export default function UploadWorkPage() {
  const [pack, setPack] = useState<WorkPackage>(() => blankPackage("Cerpen"));
  const [participants,setParticipants]=useState<ParticipantApplication[]>([]);
  const [guardian,setGuardian]=useState(false);
  const [revision, setRevision] = useState<string | null>(null);
  const [ready, setReady] = useState(false); const [busy, setBusy] = useState(false);
  const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const [dirty, setDirty] = useState(false); const [loose, setLoose] = useState<WorkPhoto[]>([]);
  const rules = packageRules[pack.category]; const coloring = pack.category === "Gambar Mewarnai";
  useEffect(() => {
    let active = true;
    const load = async () => {
      const client = getSupabaseBrowserClient(); const { data: { user } } = await client.auth.getUser();
      if (!user) { window.location.replace("/auth?mode=login"); return; }
      const [profile, applications] = await Promise.all([client.from("profiles").select("account_type").eq("id",user.id).single(),client.from("participant_applications").select("*").eq("owner_id",user.id).eq("status","approved").order("created_at")]);
      if(profile.error || applications.error) throw Error();
      if(active){setGuardian(profile.data.account_type === "guardian");setParticipants(applications.data??[]);}
      const revisionId = new URLSearchParams(window.location.search).get("revisi");
      if (revisionId) {
        const { data, error } = await client.from("submissions").select("work_package,user_id,status,is_public").eq("id", revisionId).maybeSingle();
        if (!active) return;
        if (error || !data?.work_package || data.user_id !== user.id || data.status !== "rejected" || data.is_public) { setError("Paket tidak ditemukan, bukan milik Anda, atau belum berstatus perlu revisi."); return; }
        setPack(data.work_package as unknown as WorkPackage); setRevision(revisionId);
      } else if(active){const initialRubric=new URLSearchParams(window.location.search).get("rubrik");if(isRubric(initialRubric))setPack(blankPackage(initialRubric));}
      if (active) setReady(true);
    };
    void load().catch(() => { if (active) setError("Koneksi tidak tersedia. Muat ulang halaman."); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const beforeUnload = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  const change = (next: WorkPackage) => { setPack(next); setDirty(true); setSuccess(""); };
  const update = (index: number, patch: Partial<PackageItem>) => change({ ...pack, items: pack.items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const loadLoose = async () => {
    setBusy(true); setError("");
    try {
      const { data, error } = await getSupabaseBrowserClient().from("work_photos").select("*").is("submission_id", null).order("created_at", { ascending: false });
      if (error) throw error; setLoose(data ?? []);
    } catch { setError("Foto lepas belum dapat dimuat."); } finally { setBusy(false); }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(""); setSuccess("");
    const comic=pack.category==="Komik";
    if(guardian&&!pack.participant_id){setError("Pilih profil peserta yang disetujui terlebih dahulu.");return;}
    const expected = coloring ? 2 : 1;
    if (pack.items.some((item, index) => !(pack.category === "Puisi" && index > 0) && ((comic ? item.photos.length<1||item.photos.length>15 : item.photos.length !== expected) || item.photos.some((id) => !id)))) { setError("Lengkapi semua foto yang diwajibkan sebelum mengirim."); return; }
    if (pack.category === "Jurnalistik" && Array.from(pack.items[0].text.trim()).length > 1000) { setError("Jurnalistik maksimal 1.000 karakter termasuk spasi dan baris baru."); return; }
    setBusy(true);
    try {
      const { data, error } = await getSupabaseBrowserClient().rpc("submit_work_package", { package: { ...pack, items: pack.items.map((item) => ({ ...item, photos: item.photos.filter(Boolean) })) } as unknown as Json, revision_id: revision });
      if (error) throw error;
      setDirty(false); setReady(false);
      setSuccess(`Paket tersimpan dan menunggu moderasi. Foto privat sampai admin menayangkan karya. ID kiriman: ${data}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : (cause as { message?: string })?.message ?? "Paket gagal disimpan. Isi form dan foto tetap tersedia; coba lagi."); }
    finally { setBusy(false); }
  };
  return <main className="published-page work-detail-page package-page">
    <header className="published-header"><Link href="/dashboard">← Dashboard saya</Link><Link href="/#panduan" target="_blank" rel="noreferrer">Baca panduan karya ↗</Link></header>
    <section className="workspace-panel">
      <span className="eyebrow">PAKET KARYA · FOTO PRIVAT</span><h1>{revision ? "Revisi paket karya" : "Kirim paket karya & foto"}</h1>
      <p>1. Pilih rubrik → 2. Lengkapi tiap judul dan unggah foto → 3. Kirim ke moderasi.</p>
      <div className="workspace-preview-warning">Akun dewasa dapat mengirim karya sendiri. Pendamping wajib memilih profil peserta yang telah disetujui. Jangan masukkan data pribadi dalam teks/foto publik. Foto privat saat moderasi. Setelah disetujui dan ditayangkan admin, foto paket ikut tampil di galeri publik.</div>
      <p className="workspace-review-note">Form paket belum memiliki autosave. Teks yang belum dikirim hilang saat reload/keluar. Foto yang berhasil diunggah sudah tersimpan privat dan memakai kuota; hapus foto lepas jika tidak jadi dipakai.</p>
      {error && <p className="account-error" role="alert">{error}</p>}
      {success && <div role="status" className="auth-success"><p>{success}</p><Link className="button button-primary" href="/dashboard">Lihat kiriman saya</Link></div>}
      {!ready && !success && !error && <p role="status">Memeriksa sesi dan paket…</p>}
      {ready && <form className="workspace-work-form" onSubmit={submit}>
        <fieldset disabled={busy} className="package-fieldset">
          <legend>Rubrik dan ketentuan</legend>
          {guardian && <label className="account-field"><span>Peserta dampingan · wajib disetujui admin</span><select required value={pack.participant_id??""} onChange={e=>change({...pack,participant_id:e.target.value})}><option value="">Pilih peserta</option>{participants.map(p=><option key={p.id} value={p.id}>{p.full_name} · {p.school_level} · {p.grade}</option>)}</select><small>Belum ada peserta disetujui? <Link href="/dashboard/profil">Lengkapi profil dan surat persetujuan</Link>.</small></label>}
          {pack.category==="Komik"&&<label className="account-field"><span>Jenis komik</span><select value={pack.comic_type??"Konvensional A4"} onChange={e=>change({...pack,comic_type:e.target.value})}><option>Konvensional A4</option><option>Carousel</option></select></label>}
          <label className="account-field" htmlFor="package-category"><span>Rubrik karya</span><select id="package-category" value={pack.category} onChange={(event) => {
            if (dirty && !window.confirm("Ganti rubrik dan kosongkan form? Foto yang sudah diunggah tetap privat; hapus lewat Kelola foto lepas.")) return;
            change({...blankPackage(event.target.value as SubmissionCategory),participant_id:pack.participant_id});
          }}>{RUBRICS.map((category) => <option key={category}>{category}</option>)}</select></label>
          <p><strong>{rules.audience}</strong> · Jenjang peserta harus sesuai rubrik; diperiksa kembali di server.</p><p>{rules.hint}</p>
          <p>Jadwal editorial: minimal 2 hari sekali. Belum diberlakukan sebagai validasi jadwal pilot. Antispam teknis tetap 60 detik dan 10 kiriman/revisi per 24 jam.</p>
          {pack.category === "Jurnalistik" && <label className="account-field" htmlFor="news-type"><span>Bentuk berita</span><select id="news-type" value={pack.news_type} onChange={(event) => change({ ...pack, news_type: event.target.value })}><option>Straight News</option><option>Feature</option></select></label>}
        </fieldset>
        {pack.items.map((item, index) => <fieldset key={index} className="package-fieldset" disabled={busy}>
          <legend>Karya {index + 1} dari {pack.items.length}</legend>
          <label className="account-field" htmlFor={`item-${index}-title`}><span>Judul karya {index + 1}</span><input id={`item-${index}-title`} value={item.title} maxLength={160} required onChange={(event) => update(index, { title: event.target.value })} /></label>
          {rules.visual ? <div className="package-metadata">{([['size','Ukuran karya (contoh: 30 × 40 cm)'],['medium','Media (contoh: cat air di kertas)'],['year','Tahun pembuatan']] as const).filter(([key])=>pack.category!=="Komik"||key==="year").map(([key,label]) => <label key={key} className="account-field" htmlFor={`item-${index}-${key}`}><span>{label}</span><input id={`item-${index}-${key}`} type={key === "year" ? "number" : "text"} min={key === "year" ? 1000 : undefined} max={key === "year" ? new Date().getFullYear() : undefined} maxLength={100} value={item[key]} required onChange={(event) => update(index, { [key]: event.target.value })} /></label>)}</div> : <label className="account-field" htmlFor={`item-${index}-text`}><span>Teks {pack.category.toLowerCase()}</span><textarea id={`item-${index}-text`} rows={8} required value={item.text} onChange={(event) => update(index, { text: event.target.value })} /><small>{Array.from(item.text.trim()).length} karakter termasuk spasi dan baris baru{pack.category === "Jurnalistik" ? " / maksimal 1.000" : " · panjang bebas menurut panduan"}. Spasi/baris kosong di awal/akhir dirapikan saat disimpan.</small></label>}
          <div className={coloring ? "package-photo-pair" : "package-photos"}>{Array.from({ length: pack.category==="Komik" ? Math.max(1,item.photos.length) : coloring ? 2 : 1 }, (_, photoIndex) => <PhotoPicker key={photoIndex} label={pack.category==="Komik" ? `Halaman ${photoIndex+1} · unggah berurutan` : coloring ? photoIndex === 0 ? `Before · karya ${index + 1}` : `After · karya ${index + 1}` : `Foto / ilustrasi sendiri · karya ${index + 1}${pack.category === "Puisi" && index > 0 ? " (opsional)" : " (wajib)"}`} value={item.photos[photoIndex]} disabled={busy} onBusy={setBusy} onChange={(id) => { const photos = [...item.photos]; photos[photoIndex] = id; update(index, { photos }); }} />)}</div>
          {pack.category==="Komik"&&<div className="package-fieldset"><p>Urutan berikut menjadi urutan baca komik. A4: nyatakan ukuran sumber sesuai ketentuan; dimensi kertas/DPI tidak diverifikasi otomatis.</p><button type="button" className="button button-outline" disabled={busy||item.photos.length>=15} onClick={()=>update(index,{photos:[...(item.photos.length?item.photos:[""]),""]})}>Tambah halaman (maks. 15)</button>{item.photos.map((_,p)=><div key={p} className="points-live-pagination"><span>Halaman {p+1}</span><button type="button" className="workspace-refresh" disabled={!p||busy} onClick={()=>{const photos=[...item.photos];[photos[p-1],photos[p]]=[photos[p],photos[p-1]];update(index,{photos});}}>Naik</button><button type="button" className="workspace-refresh" disabled={p===item.photos.length-1||busy} onClick={()=>{const photos=[...item.photos];[photos[p+1],photos[p]]=[photos[p],photos[p+1]];update(index,{photos});}}>Turun</button><button type="button" className="workspace-refresh" disabled={item.photos.length<=1||busy} onClick={()=>update(index,{photos:item.photos.filter((_,i)=>i!==p)})}>Lepaskan halaman</button></div>)}</div>}
          {pack.items.length > rules.minimum && <button className="button button-outline" type="button" onClick={() => { if (window.confirm("Lepaskan karya ini dari form? Foto tidak dihapus dari server.")) change({ ...pack, items: pack.items.filter((_, i) => i !== index) }); }}>Lepaskan karya {index + 1}</button>}
        </fieldset>)}
        {(rules.minimum > 1 || pack.category==="Poster") && <button disabled={busy || pack.items.length >= (rules.maximum??6)} type="button" className="button button-outline" onClick={() => change({ ...pack, items: [...pack.items, blankItem()] })}>Tambah judul (maksimal {rules.maximum??6} per paket)</button>}
        <fieldset className="package-fieldset" disabled={busy}><legend>Pernyataan dan pengiriman</legend>
          {rules.visual && <label className="package-consent"><input type="checkbox" required checked={pack.source_quality} onChange={(event) => change({ ...pack, source_quality: event.target.checked })} /><span>Sumber karya saya JPG resolusi tinggi, 300 dpi sesuai panduan. DPI merupakan pernyataan sumber, bukan hasil verifikasi otomatis; salinan server diproses ulang dan metadata dihapus.</span></label>}
          <label className="package-consent"><input type="checkbox" required checked={pack.original} onChange={(event) => change({ ...pack, original: event.target.checked })} /><span>Saya pemilik karya atau pendamping yang berwenang. Karya/foto ini orisinal, bukan hasil AI, plagiasi, karya pihak lain tanpa hak, atau foto yang diambil dari internet. Tidak ada data pribadi dalam materi publik; tema tidak mengandung SARA.</span></label>
          <p>Nama, sekolah, dan kelas peserta disimpan privat pada profil peserta dampingan; tidak disalin ke teks publik. Gunakan akun yang sama. Ketentuan hak cipta/disclaimer redaksi tersedia di panduan; tidak menghapus kewajiban hukum.</p>
          <p>Batas teknis pilot: 24 foto tersimpan per akun, 6 judul/paket, JSON paket maksimal 200.000 karakter. Foto diproses ulang di server untuk menghapus metadata EXIF/GPS, bukan pemeriksaan orisinalitas atau moderasi otomatis.</p>
          <button className="button button-primary" disabled={busy} type="submit">{busy ? "Memproses…" : revision ? "Kirim ulang paket revisi" : "Kirim paket ke moderasi"}</button>
        </fieldset>
      </form>}
    </section>
    <section className="workspace-panel"><h2>Kelola foto lepas</h2><p>Foto tanpa kiriman, termasuk unggahan gagal, foto yang dilepaskan, dan foto dari kiriman yang ditarik. Tidak dihapus otomatis. Jangan hapus foto yang masih Anda pakai dalam form/tab lain.</p><button className="button button-outline" type="button" disabled={busy} onClick={() => void loadLoose()}>Muat foto lepas</button>
      <ul>{loose.map((photo) => <li key={photo.id}>{photo.id.slice(0, 8)} · {new Date(photo.created_at).toLocaleString("id-ID")} · {photo.verified ? "Tersimpan" : "Slot belum siap"} <button className="workspace-refresh" disabled={busy} type="button" onClick={async () => {
        if (!window.confirm("Hapus foto ini permanen? Form/tab yang masih memakainya perlu unggah ulang.")) return;
        setBusy(true); setError("");
        try { await photoAction(photo.id); setLoose((rows) => rows.filter((row) => row.id !== photo.id)); setPack((current) => ({ ...current, items: current.items.map((item) => ({ ...item, photos: item.photos.map((id) => id === photo.id ? "" : id) })) })); }
        catch (cause) { setError(cause instanceof Error ? cause.message : "Gagal menghapus foto."); } finally { setBusy(false); }
      }}>Hapus permanen</button></li>)}</ul>
    </section>
  </main>;
}
