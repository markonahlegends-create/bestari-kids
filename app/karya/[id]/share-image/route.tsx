/* eslint-disable @next/next/no-img-element -- ImageResponse renders raw image elements, not next/image. */
import {ImageResponse} from 'next/og';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const unavailable=()=>new Response('Gambar karya tidak tersedia',{status:404,headers:{'Cache-Control':'no-store'}});
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return unavailable();
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;if(!base||!key)return unavailable();
 const headers={apikey:key};const options={headers,cache:'no-store' as const,signal:AbortSignal.timeout(8000)};
 try{
 // Public RLS projection + anonymous storage read: no service-role or signed private URLs.
 const r=await fetch(`${base}/rest/v1/published_work_photos?select=path&work_id=eq.${id}&order=item_order.asc,photo_order.asc&limit=1`,options);
 if(!r.ok)return unavailable();const [photo]=await r.json() as {path:string}[];if(!photo)return unavailable();
 const image=await fetch(`${base}/storage/v1/object/bestari-private-works/${photo.path.split('/').map(encodeURIComponent).join('/')}`,options);
 if(!image.ok||!image.headers.get('content-type')?.startsWith('image/'))return unavailable();
 const bytes=await image.arrayBuffer();if(bytes.byteLength>6291456)return unavailable();
 const data=`data:${image.headers.get('content-type')!.split(';')[0]};base64,${Buffer.from(bytes).toString('base64')}`;
 // Square canvas fits chat previews; contain preserves the entire illustration/page.
 return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',background:'#f4f6f5',alignItems:'center',justifyContent:'center'}}><img src={data} alt="" width={800} height={800} style={{objectFit:'contain'}}/></div>,{width:800,height:800,headers:{'Cache-Control':'no-store'}});
 }catch{return unavailable();}
}
