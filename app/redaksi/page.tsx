import {redirect} from 'next/navigation';
import {MAGAZINE_RUBRICS,categoryHref} from '@/lib/magazine';
import CategoryArchive from '../components/category-archive';
export default async function Archive({searchParams}:{searchParams:Promise<{rubrik?:string}>}){const {rubrik}=await searchParams;if(rubrik&&MAGAZINE_RUBRICS.some(r=>r===rubrik))redirect(categoryHref(rubrik));return <CategoryArchive/>;}
