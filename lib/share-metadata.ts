import type {Metadata} from 'next';
export const SITE_URL='https://bestari-kids.vercel.app';
export const SHARE_LOGO='/brand/share-logo-v2.png';
export function shareMetadata(path:string,title:string,description:string,image=SHARE_LOGO,type:'website'|'article'='website'):Metadata{
 const absolute=new URL(image,SITE_URL).href;
 return {title,description,alternates:{canonical:new URL(path,SITE_URL).href},openGraph:{type,locale:'id_ID',siteName:'Bestari Kids',url:new URL(path,SITE_URL).href,title,description,images:[{url:absolute,alt:image===SHARE_LOGO?'Logo Bestari Kids — Seni, Cerita, Budaya':title,...(image===SHARE_LOGO?{width:1200,height:630}:{})}]},twitter:{card:'summary_large_image',title,description,images:[{url:absolute,alt:image===SHARE_LOGO?'Logo Bestari Kids':title}]}};
}
/** Only anonymous public projections; no service key, auth cookies, private tables or signed URLs. */
export async function publicShareRow<T>(view:'magazine_articles'|'published_works'|'published_work_photos',id:string,select:string,idColumn='id'):Promise<T|null>{
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return null;
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!base||!key)return null;
 try{const params=new URLSearchParams({select,[idColumn]:'eq.'+id,limit:'1'});if(view==='published_work_photos')params.set('order','item_order.asc,photo_order.asc');const r=await fetch(`${base}/rest/v1/${view}?${params}`,{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(5000)});if(!r.ok)return null;const rows=await r.json();return rows[0]??null;}catch{return null;}
}
export function editorialShareImage(path:string|undefined){
 if(!path)return SHARE_LOGO;
 if(/^\/editorial\/[a-z0-9-]+\.webp$/.test(path))return path;
 if(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(path)&&process.env.NEXT_PUBLIC_SUPABASE_URL)return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/bestari-editorial-media/${path}`;
 return SHARE_LOGO;
}
