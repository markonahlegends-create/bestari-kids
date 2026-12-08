"use client";
import "../../dashboard/dashboard.css";
import "../reading.css";
import ComicFlipbook from "../../components/comic-flipbook";
import SponsorStrip from "../../components/sponsor-strip";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import { readingMinutes } from "@/lib/reading";
import WorkInteractions from "../work-interactions";
import PublishedPhoto, { type PublishedPhotoRow } from "../published-photo";
type Work = Database["public"]["Views"]["published_works"]["Row"];
export default function ReadWork({params}:{params:Promise<{id:string}>}) {
 const {id}=use(params);const [work,setWork]=useState<Work|null>(null);const [photos,setPhotos]=useState<PublishedPhotoRow[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [retry,setRetry]=useState(0);const [photoError,setPhotoError]=useState(false);
 useEffect(()=>{let active=true;
 void(async()=>{setLoading(true);setError("");setWork(null);setPhotos([]);setPhotoError(false);try{if(!isSupabaseConfigured())throw Error();const client=getSupabaseBrowserClient();const result=await client.from("published_works").select("*").eq("id",id).maybeSingle();if(result.error)throw result.error;if(!active)return;setWork(result.data);if(result.data){const media=await client.from("published_work_photos").select("*").eq("work_id",id).order("item_order").order("photo_order");if(active){setPhotos(media.data??[]);setPhotoError(Boolean(media.error));}}}catch{if(active)setError("Karya belum dapat dimuat. Silakan coba lagi.");}finally{if(active)setLoading(false);}})();return()=>{active=false;};},[id,retry]);
 return <main className="published-page reading-page"><header className="published-header"><Link className="workspace-brand" href="/"><span className="workspace-brand-icon"><BookOpen size={18}/></span><strong>bestarikids</strong></Link><Link className="reading-back" href="/karya"><ArrowLeft size={16}/> Semua karya</Link></header>
 {loading?<p className="reading-state" role="status">Menyiapkan ruang baca…</p>:error?<div className="reading-state" role="alert"><p>{error}</p><button className="button button-outline" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></div>:!work?<section className="reading-state"><h1>Karya tidak tersedia</h1><p>Karya belum terbit atau sudah ditarik dari galeri.</p><Link href="/karya">Jelajahi karya lainnya</Link></section>:<article className="reading-article"><header className="reading-title"><span className="workspace-category-tag">{work.category}</span><h1>{work.title}</h1><p>oleh <strong>{work.author_alias}</strong> <span aria-hidden="true">·</span> {readingMinutes(work.content)} menit baca</p><time dateTime={work.published_at}>{new Intl.DateTimeFormat("id-ID",{dateStyle:"long"}).format(new Date(work.published_at))}</time></header>
 {work.category!=="Komik"&&photos[0]&&<PublishedPhoto photo={photos[0]}/>}
 <SponsorStrip slot="work_top" placement="Pembuka ruang baca" variant="feature"/>
 <div className={`reading-prose ${work.category==="Puisi"?"reading-poetry":""}`}>{work.content}</div>
 {photoError&&<p role="status">Ilustrasi belum dapat dimuat. <button className="workspace-refresh" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></p>}
 {work.category==="Komik"&&<ComicFlipbook pages={photos.map(photo=><PublishedPhoto key={photo.photo_id} photo={photo}/>)}/>}
 {work.category!=="Komik"&&photos.length>1&&<section className="reading-photo-gallery" aria-label="Galeri foto karya">{photos.slice(1).map(photo=><PublishedPhoto key={photo.photo_id} photo={photo}/>)}</section>}
 <SponsorStrip slot="work_end" placement="Akhir karya · sebelum interaksi" variant="feature"/><WorkInteractions key={work.id} workId={work.id}/><footer className="reading-end"><span aria-hidden="true">✦</span><h2>Masih banyak imajinasi untuk dijelajahi.</h2><Link className="button button-primary" href="/karya">Temukan karya lainnya <span aria-hidden="true">→</span></Link></footer></article>}
 <footer className="published-footer"><span>Bestari Kids · ruang baca dan imajinasi</span><Link href="/">Tentang Bestari Kids</Link></footer></main>;
}
