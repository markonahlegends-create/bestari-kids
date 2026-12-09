import {editorialShareImage,publicShareRow,shareMetadata} from '@/lib/share-metadata';
export async function generateMetadata({params}:{params:Promise<{id:string}>}){
 const {id}=await params;const article=await publicShareRow<{title:string;excerpt:string;rubric:string;cover:string;pages:string[]}>('magazine_articles',id,'title,excerpt,rubric,cover,pages');
 if(!article)return {...shareMetadata('/artikel/'+encodeURIComponent(id),'Artikel tidak tersedia — Bestari Kids','Artikel belum terbit atau tidak tersedia.'),robots:{index:false,follow:false}};
 return shareMetadata('/artikel/'+id,article.title+' — Bestari Kids',article.excerpt||`Baca ${article.rubric} pilihan redaksi di Bestari Kids.`,editorialShareImage(article.cover||(article.rubric==='Komik'?article.pages?.[0]:undefined)),'article');
}
export default function ArticleLayout({children}:{children:React.ReactNode}){return children;}
