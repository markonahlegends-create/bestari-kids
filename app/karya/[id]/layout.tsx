import type {Metadata} from 'next';
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 const {id}=await params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return {title:'Karya tidak tersedia · Bestari Kids'};
 try{
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!base||!key)return {};
 // Anonymous public projection only: never query profiles or private submissions.
 const response=await fetch(`${base}/rest/v1/published_works?select=title,category&id=eq.${encodeURIComponent(id)}&limit=1`,{headers:{apikey:key},cache:'no-store',signal:AbortSignal.timeout(5000)});
 if(!response.ok)return {};
 const [work]=await response.json() as {title:string;category:string}[];
 if(!work)return {title:'Karya tidak tersedia · Bestari Kids',description:'Jelajahi karya seni, sastra dan budaya yang telah diterbitkan.'};
 const title=`${work.title} · Bestari Kids`;const description=`Baca karya ${work.category} pilihan kurator di Bestari Kids. Ruang apresiasi seni, sastra dan budaya pelajar.`;
 return {title,description,openGraph:{title,description,type:'article',url:`https://bestari-kids.vercel.app/karya/${id}`,images:[{url:'/share-image',width:1200,height:630,alt:'Bestari Kids — Karya kecil, cerita besar.'}]},twitter:{card:'summary_large_image',title,description,images:['/share-image']}};
 }catch{return {};}
}
export default function WorkLayout({children}:{children:React.ReactNode}){return children;}
