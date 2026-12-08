export const MAGAZINE_RUBRICS=['Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster','Kabar Kreatif','Prestasi','Info Lomba'] as const;
export const HOME_SECTIONS=['Cerita Utama','Cerita Pilihan','Pilihan Redaksi','Jelajah Bacaan','Cerita Budaya','Banner Bawah'] as const;
export type MagazineArticle={id:string;title:string;rubric:string;body:string;status:string;excerpt:string;author_alias:string;cover:string;pages:string[];sections:string[];sort_order:number;guardian_verified:boolean;source_inbox_id:string|null;updated_at:string};
export function mediaUrl(path:string){return path.startsWith('/editorial/')?path:`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/bestari-editorial-media/${path}`;}
