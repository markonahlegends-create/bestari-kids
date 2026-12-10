import {shareMetadata} from '@/lib/share-metadata';
export const metadata=shareMetadata('/redaksi','Arsip Bacaan — Bestari Kids','Jelajahi sepuluh rubrik seni, cerita, dan budaya pilihan redaksi Bestari Kids.');
import {redirect} from 'next/navigation';
import {MAGAZINE_RUBRICS,categoryHref} from '@/lib/magazine';
import CategoryArchive from '../components/category-archive';
export default async function Archive({searchParams}:{searchParams:Promise<{rubrik?:string}>}){const {rubrik}=await searchParams;if(rubrik&&MAGAZINE_RUBRICS.some(r=>r===rubrik))redirect(categoryHref(rubrik));return <><CategoryArchive/><section className="editorial-staff-box" aria-labelledby="staff-title"><span>DI BALIK BESTARI KIDS</span><h2 id="staff-title">Susunan Redaksi</h2><dl><div><dt>Pimpinan Redaksi</dt><dd>Indra Kusumah</dd></div><div><dt>Pimpinan Perusahaan</dt><dd>Indra Kusumah</dd></div><div><dt>IT</dt><dd>Fadil</dd></div></dl></section></>;}
