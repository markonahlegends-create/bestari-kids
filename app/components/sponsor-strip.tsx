"use client";
import Link from "next/link";
import {Megaphone,ArrowUpRight,Sparkles} from 'lucide-react';
import {useEffect,useState} from "react";
import {getSupabaseBrowserClient,isSupabaseConfigured} from "@/lib/supabase/client";
type Ad={id:string;title:string;sponsor:string;body:string;link:string};
export default function SponsorStrip({placement='Beranda',preview=false}:{placement?:string;preview?:boolean}){
 const [ads,setAds]=useState<Ad[]>([]);const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{let active=true;if(preview||!isSupabaseConfigured())return;void getSupabaseBrowserClient().from('active_sponsors').select('*').order('id').limit(3).then(({data,error})=>{if(active){setAds(data??[]);setState(error?'error':'ready');}});return()=>{active=false;};},[preview]);
 return <aside id={preview?undefined:"ruang-mitra"} className="sponsor-strip ad-placement" aria-label={`Banner iklan · ${placement}`}><header className="ad-placement-heading"><span><Megaphone size={14}/> RUANG MITRA <b>· {placement}</b></span><Link href="/kerja-sama">Pasang iklan <ArrowUpRight size={14}/></Link></header><div className="ad-banner-grid">{ads.length?ads.map(ad=><article className="ad-banner ad-banner-live" key={ad.id}><div><small>IKLAN · {ad.sponsor}</small><h3>{ad.title}</h3><p>{ad.body}</p></div>{ad.link.startsWith('https://')&&<a href={ad.link} target="_blank" rel="sponsored noopener noreferrer">Kunjungi mitra <ArrowUpRight size={15}/></a>}</article>):<article className="ad-banner ad-banner-available"><span className="ad-banner-symbol" aria-hidden="true"><Sparkles size={30}/></span><div><small>{preview?'PANDUAN PENEMPATAN · BUKAN IKLAN AKTIF':state==='loading'?'AREA IKLAN':state==='error'?'AREA KEMITRAAN':'SLOT TERSEDIA · BUKAN IKLAN AKTIF'}</small><h3>Ruang untuk merek yang menginspirasi.</h3><p>{state==='error'&&!preview?'Materi iklan belum dapat dimuat.':'Banner iklan Anda tampil di area ini — mendukung seni, budaya, dan pendidikan.'}</p></div><Link href="/kerja-sama#penawaran">Lihat penempatan & ajukan <ArrowUpRight size={15}/></Link></article>}</div></aside>;
}
