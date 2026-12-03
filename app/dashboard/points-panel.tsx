"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf, RefreshCw } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
type Points = {
 interaction?: {total:number;month_total:number;items:{id:string;title:string;month_key:string;views:number;likes:number;comments:number;gross_points:number;points:number}[]};
 total:number; month_total:number; month_key:string; count:number;
 items:{id:string;title:string;status:string;first_approved_at:string;month_key:string;points:number;reason:string}[];
};
export default function PointsPanel() {
 const [data,setData]=useState<Points|null>(null);
 const [page,setPage]=useState(0);const [refresh,setRefresh]=useState(0);
 const [busy,setBusy]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{let active=true;
 const load=async()=>{setBusy(true);setError("");setData(null);try{
 const result=await getSupabaseBrowserClient().rpc("my_work_points",{history_offset:page*10});
 if(result.error||!result.data)throw Error();
 const next=result.data as unknown as Points;
 const interaction=await getSupabaseBrowserClient().rpc("my_interaction_points");
 if(interaction.error||!interaction.data)throw Error();
 next.interaction=interaction.data as unknown as NonNullable<Points["interaction"]>;
 if(typeof next.interaction.total!=="number")throw Error();
 if(!Array.isArray(next.items)||typeof next.total!=="number")throw Error();
 if(active){if(page>0&&page*10>=next.count){setPage(Math.max(0,Math.ceil(next.count/10)-1));return;}setData(next);}
 }catch{if(active)setError("Poin belum dapat dimuat. Coba muat ulang; angka tidak diubah di perangkat ini.");}finally{if(active)setBusy(false);}};
 void load();return()=>{active=false;};},[page,refresh]);
 return <section className="workspace-panel points-live" aria-labelledby="points-live-title" aria-busy={busy}>
 <div className="workspace-panel-heading"><div><span className="small-label">PROGRES BERKARYA · LIVE</span><h2 id="points-live-title">Langkah kecil, tumbuh bersama.</h2><p>Progres dari karya dan interaksi valid. Poin tidak menentukan hadiah pilihan juri.</p></div><span className="workspace-panel-icon"><Leaf size={20}/></span></div>
 <button className="workspace-refresh" type="button" disabled={busy} onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={14}/> Muat ulang poin</button>
 {busy?<p role="status">Memuat progres poin…</p>:error?<p role="alert" className="account-error">{error}</p>:data&&<>
 <div className="points-live-totals"><div><span>Total poin aktif</span><strong>{data.total+(data.interaction?.total??0)}</strong><small>{data.total} poin karya + {data.interaction?.total??0} poin interaksi · bukan nilai uang</small></div><div><span>Poin bulan {data.month_key} · WIB</span><strong>{data.month_total+(data.interaction?.month_total??0)}<small> / 40</small></strong><progress aria-label="Poin bulan ini" value={data.month_total+(data.interaction?.month_total??0)} max={40}/><small>{data.month_total} / 30 poin karya · {data.interaction?.month_total??0} / 10 poin interaksi</small></div></div>
 <p><strong>Interaksi bulan ini: {data.interaction?.month_total??0} / 10 poin.</strong> Batas poin karya 30 ditambah interaksi 10 = maksimal 40 poin/bulan.</p>
 <details className="points-live-rules"><summary>Rincian poin interaksi · 30 pasangan karya/bulan terbaru</summary><p>Poin hanya untuk karya disetujui yang masih tayang. 100 view = 1 (maks. 2/karya/bulan), 10 like = 1 (maks. 3), 10 komentar disetujui = 2 (maks. 4). Kelompok tidak lengkap belum berpoin. Gabungan maksimal 10/penerima/bulan WIB.</p><p>Bulan view: tanggal view; like: saat pertama diberikan (batal lalu like lagi tidak memindahkan bulan); komentar: persetujuan pertama. Koreksi status dapat mengurangi total. Cap gabungan dialokasikan berdasarkan urutan ID karya yang stabil, bukan lomba kecepatan.</p>{data.interaction?.items.length ? <ol className="points-live-history">{data.interaction.items.map(item=><li key={`${item.id}-${item.month_key}`}><div><Link href={`/dashboard/karya/${item.id}`}>{item.title}</Link><p>{item.month_key.slice(0,7)} · {item.views} view · {item.likes} like · {item.comments} komentar</p><small>{item.gross_points} poin sebelum batas gabungan bulanan</small></div><strong>{item.points} <small>poin</small></strong></li>)}</ol>:<p>Belum ada interaksi terhitung pada karya Anda.</p>}</details>
 <details className="points-live-rules"><summary>Riwayat kelayakan poin karya</summary><p className="list-scope-note">Menampilkan {data.items.length} dari {data.count} paket yang pernah disetujui. Ini perhitungan aktif, bukan catatan saldo transaksi.</p>
 {data.items.length===0?<div className="workspace-empty"><strong>Perjalananmu baru dimulai.</strong><p>Setelah paket pertama disetujui admin, progres akan muncul di sini.</p><Link href="/dashboard/unggah">Mulai kirim paket karya →</Link></div>:<ol className="points-live-history">{data.items.map(item=><li key={item.id}><div><Link href={`/dashboard/karya/${item.id}`}>{item.title}</Link><p>{item.reason}</p><small>Persetujuan pertama: {new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeZone:"Asia/Jakarta"}).format(new Date(item.first_approved_at))} · bulan {item.month_key.slice(0,7)}</small></div><strong className={item.points?"points-earned":""}>{item.points} <small>poin</small></strong></li>)}</ol>}
 {data.count>10&&<nav className="points-live-pagination" aria-label="Halaman riwayat poin"><button className="button button-outline" disabled={page===0||busy} onClick={()=>setPage(n=>n-1)}>Sebelumnya</button><span>Halaman {page+1} / {Math.ceil(data.count/10)}</span><button className="button button-outline" disabled={(page+1)*10>=data.count||busy} onClick={()=>setPage(n=>n+1)}>Berikutnya</button></nav>}
 </details></>}
 <details className="points-live-rules"><summary>Cara poin dihitung</summary><ul><li>Satu paket/kiriman yang disetujui = 10 poin; maksimal tiga paket (30 poin) per akun per bulan kalender WIB. Form teks lama dihitung satu kiriman juga.</li><li>Bulan mengikuti persetujuan pertama, bukan tanggal unggah atau publikasi. Karya disetujui yang belum tayang juga dihitung. Karya lama yang masih disetujui ikut dihitung dari tanggal peninjauan yang tersedia.</li><li>Revisi dan persetujuan ulang tidak membuat paket atau bulan poin baru. Banyaknya judul/foto tidak menambah poin.</li><li>Hanya status disetujui yang bernilai. Jika persetujuan dicabut, skor dihitung ulang; paket disetujui berikutnya pada bulan yang sama dapat mengisi slot kosong. Total bisa naik atau turun. Penarikan dari galeri saja tidak mengurangi poin.</li><li>Poin interaksi dijelaskan pada rincian terpisah di atas. Share tetap tidak mendapat poin. Poin bukan jaminan hadiah, uang, atau pilihan juri.</li></ul></details>
 </section>;
}
