import {shareMetadata} from '@/lib/share-metadata';
import {notFound} from 'next/navigation';
import {RUBRIC_PAGES} from '@/lib/magazine';
import CategoryArchive from '../../components/category-archive';
export function generateStaticParams(){return RUBRIC_PAGES.map(r=>({slug:r.slug}));}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const r=RUBRIC_PAGES.find(r=>r.slug===slug);return shareMetadata('/rubrik/'+encodeURIComponent(slug),r?`${r.name} — Bestari Kids`:'Rubrik tidak ditemukan — Bestari Kids',r?.description??'Rubrik tidak tersedia.');}
export default async function Rubric({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const r=RUBRIC_PAGES.find(r=>r.slug===slug);if(!r)notFound();return <CategoryArchive rubric={r.name}/>;}
