export const AD_SLOTS=[
 {id:'home_lead',label:'Beranda · sorotan (2 blok 70:30)',href:'/#iklan-home_lead',size:'Utama 840 × 220 · pendamping 360 × 220'},
 {id:'home_sidebar',label:'Beranda · sidebar',href:'/#iklan-home_sidebar',size:'600 × 600'},
 {id:'home_latest',label:'Beranda · setelah karya terbaru (3 blok)',href:'/#iklan-home_latest',size:'400 × 200 per blok'},
 {id:'gallery_top',label:'Galeri · sebelum daftar karya',href:'/karya#iklan-gallery_top',size:'1200 × 300'},
 {id:'gallery_sidebar',label:'Galeri · sidebar',href:'/karya#iklan-gallery_sidebar',size:'600 × 600'},
 {id:'work_top',label:'Karya peserta · pembuka',href:'/karya',size:'1000 × 400'},
 {id:'work_end',label:'Karya peserta · sebelum interaksi',href:'/karya',size:'1000 × 400'},
 {id:'editorial_middle',label:'Artikel CMS · tengah',href:'/redaksi',size:'1000 × 400'},
 {id:'sponsor_logos',label:'Logo sponsor · beranda & artikel',href:'/#iklan-sponsor_logos',size:'480 × 200'},
 {id:'editorial_end',label:'Artikel CMS · akhir',href:'/redaksi',size:'1200 × 300'}
] as const;
export type AdSlot=typeof AD_SLOTS[number]['id'];
export type SponsorBanner={id:string;sponsor:string;title:string;body:string;link:string;active:boolean;image_path:string|null;placements:string[]};
export function bannerUrl(path:string|null|undefined){return path?.startsWith('/ads/swara-')?path:path?`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/bestari-ad-banners/${path}`:'';}
