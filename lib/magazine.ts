export const MAGAZINE_RUBRICS=['Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster','Kabar Kreatif','Prestasi','Info Lomba','Karya Guru'] as const;
export const HOME_SECTIONS=['Cerita Utama','Cerita Pilihan','Pilihan Redaksi','Jelajah Bacaan','Cerita Budaya','Banner Bawah'] as const;
export type MagazineArticle={contest?:ContestInfo;id:string;title:string;rubric:string;body:string;status:string;excerpt:string;author_alias:string;cover:string;pages:string[];sections:string[];sort_order:number;guardian_verified:boolean;source_inbox_id:string|null;updated_at:string};
export function mediaUrl(path:string){return path.startsWith('/editorial/')?path:`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/bestari-editorial-media/${path}`;}
export const RUBRIC_PAGES=[
 {name:'Puisi',slug:'puisi',kicker:'KATA & RASA',description:'Baris-baris kecil yang menyimpan dunia. Temukan suara, perasaan, dan imajinasi dalam puisi.'},
 {name:'Cerpen',slug:'cerpen',kicker:'CERITA & IMAJINASI',description:'Tokoh, petualangan, dan kejutan yang membuat kita ingin terus membaca.'},
 {name:'Jurnalistik',slug:'jurnalistik',kicker:'AMATI · TANYAKAN · CERITAKAN',description:'Membaca lingkungan melalui pengamatan, fakta, dan cerita yang bertanggung jawab.'},
 {name:'Visual Art',slug:'visual-art',kicker:'WARNA & EKSPRESI',description:'Ruang untuk gambar, lukisan, ilustrasi, dan beragam cara melihat dunia.'},
 {name:'Gambar Mewarnai',slug:'gambar-mewarnai',kicker:'WARNA PERTAMA',description:'Merayakan keberanian mencoba warna dan menikmati setiap proses berkarya.'},
 {name:'Komik',slug:'komik',kicker:'PANEL & PETUALANGAN',description:'Cerita yang hidup dari gambar ke gambar. Buka komiknya, lalu balik setiap halamannya.'},
 {name:'Poster',slug:'poster',kicker:'GAGASAN YANG TERLIHAT',description:'Pertemuan gambar dan pesan yang singkat, kuat, dan penuh makna.'},
 {name:'Kabar Kreatif',slug:'kabar-kreatif',kicker:'DARI RUANG KREATIF',description:'Kabar, gagasan, dan inspirasi dari dunia seni, literasi, dan budaya.'},
 {name:'Prestasi',slug:'prestasi',kicker:'PROSES YANG DIRAYAKAN',description:'Kisah pencapaian dan semangat belajar di balik setiap langkah maju.'},
 {name:'Karya Guru',slug:'karya-guru',kicker:'DARI RUANG PENDIDIK',description:'Karya, refleksi, dan inspirasi para guru untuk merawat kreativitas, literasi, dan budaya belajar.'},
 {name:'Info Lomba',slug:'info-lomba',kicker:'TEMUKAN KESEMPATANMU',description:'Informasi ajang kreatif dengan penyelenggara, sumber, dan status pendaftaran yang jelas.'}
] as const;
export function categoryHref(name:string){return '/rubrik/'+(RUBRIC_PAGES.find(r=>r.name===name)?.slug??'kabar-kreatif');}
export type ContestInfo={organizer:string;deadline:string;url:string;eligibility:string;fees:string;registration_status:'open'|'upcoming'|'closed'|'archive'};
export const blankContest:ContestInfo={organizer:'',deadline:'',url:'',eligibility:'',fees:'',registration_status:'upcoming'};
export function contestStatus(info:Partial<ContestInfo>|undefined){if(info?.registration_status==='archive')return 'Arsip';if(info?.registration_status==='closed'||(info?.deadline&&Date.now()>new Date(info.deadline+'T23:59:59+07:00').getTime()))return 'Ditutup';return info?.registration_status==='open'?'Pendaftaran dibuka':'Segera hadir';}
