import {publicShareRow,shareMetadata,SHARE_LOGO} from '@/lib/share-metadata';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const work=await publicShareRow<{title:string;category:string}>('published_works',id,'title,category');
 if(!work)return {...shareMetadata('/karya/'+encodeURIComponent(id),'Karya tidak tersedia — Bestari Kids','Karya belum terbit atau sudah ditarik dari galeri.'),robots:{index:false,follow:false}};
 const photo=await publicShareRow<{photo_id:string}>('published_work_photos',id,'photo_id','work_id');
 return shareMetadata('/karya/'+id,work.title+' — Bestari Kids',`Baca karya ${work.category} pilihan kurator di Bestari Kids.`,photo?`/karya/${id}/share-image?v=3`:SHARE_LOGO,'article');
}
export default function WorkLayout({children}:{children:React.ReactNode}){return children;}
