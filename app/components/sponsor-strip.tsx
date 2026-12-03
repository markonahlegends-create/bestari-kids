"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {getSupabaseBrowserClient,isSupabaseConfigured} from "@/lib/supabase/client";
type Ad={id:string;title:string;sponsor:string;body:string;link:string};
export default function SponsorStrip(){const [ads,setAds]=useState<Ad[]>([]);useEffect(()=>{let active=true;if(!isSupabaseConfigured())return;void getSupabaseBrowserClient().from('active_sponsors').select('*').order('id').limit(3).then(({data})=>{if(active)setAds(data??[]);});return()=>{active=false;};},[]);return <aside className="sponsor-strip" aria-label="Kemitraan dan iklan"><div><span className="small-label">KEMITRAAN EDUKASI SENI</span><h2>Ruang untuk dukungan yang bermakna.</h2><Link href="/kerja-sama">Ajukan kerja sama →</Link></div>{ads.map(ad=><article key={ad.id}><small>IKLAN · {ad.sponsor}</small><h3>{ad.title}</h3><p>{ad.body}</p>{ad.link.startsWith('https://')&&<a href={ad.link} target="_blank" rel="sponsored noopener noreferrer">Kunjungi mitra ↗</a>}</article>)}</aside>;}
