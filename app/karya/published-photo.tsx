"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
export type PublishedPhotoRow = Database["public"]["Views"]["published_work_photos"]["Row"];
export default function PublishedPhoto({ photo, cover = false }: { photo: PublishedPhotoRow; cover?: boolean }) {
 const [url,setUrl]=useState(""); const [failed,setFailed]=useState(false); const [retry,setRetry]=useState(0);
 useEffect(()=>{let active=true;let blob="";
 void (async()=>{setFailed(false);setUrl("");try{const {data,error}=await getSupabaseBrowserClient().storage.from("bestari-private-works").download(photo.path);if(!active)return;if(error||!data){setFailed(true);return;}blob=URL.createObjectURL(data);setUrl(blob);}catch{if(active)setFailed(true);}})();
 return ()=>{active=false;if(blob)URL.revokeObjectURL(blob);};},[photo.path,retry]);
 return <figure className={cover ? "reading-photo reading-cover" : "reading-photo"}>{url ? <Image unoptimized width={1000} height={700} style={{height: cover ? 210 : "auto"}} src={url} alt={`${photo.title} — ${photo.label}`} /> : <div className="reading-photo-placeholder" role="status">{failed ? <><span>Foto belum dapat dimuat.</span><button type="button" className="workspace-refresh" onClick={()=>setRetry(n=>n+1)}>Coba lagi</button></> : "Memuat ilustrasi…"}</div>}{!cover && <figcaption>{photo.title} · {photo.label}</figcaption>}</figure>;
}
