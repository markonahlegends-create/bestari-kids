// Run against a production build started with tests/share-fetch-fixture.cjs preload.
import {strict as assert} from 'node:assert';
import sharp from 'sharp';
const base=process.env.QA_BASE_URL??'http://127.0.0.1:3047';
const site='https://bestari-kids.vercel.app';
function meta(html,key){return [...html.matchAll(/<meta\s+[^>]*>/g)].map(x=>x[0]).find(x=>x.includes(`property="${key}"`)||x.includes(`name="${key}"`))?.match(/content="([^"]*)"/)?.[1];}
for(const agent of ['facebookexternalhit/1.1','Twitterbot/1.0','WhatsApp/2.0']){
 for(const [path,title,image] of [['/','Bestari Kids',site+'/brand/share-logo-v2.png'],['/rubrik/komik','Komik — Bestari Kids',site+'/brand/share-logo-v2.png'],['/kontak','Kontak — Bestari Kids',site+'/brand/share-logo-v2.png'],['/redaksi','Arsip Bacaan — Bestari Kids',site+'/brand/share-logo-v2.png'],['/artikel/22222222-2222-4222-8222-222222222222','Komik berbagi QA — Bestari Kids',site+'/editorial/komik-taman-01.webp'],['/karya/22222222-2222-4222-8222-222222222222','Karya publik QA — Bestari Kids',site+'/brand/share-logo-v2.png']]){
  const response=await fetch(base+path,{headers:{'user-agent':agent}});assert.equal(response.status,200);const html=await response.text();assert.ok(meta(html,'og:title')?.includes(title),`${agent} ${path}: ${meta(html,'og:title')}`);assert.equal(meta(html,'og:url')?.replace(/\/$/,''),(site+path).replace(/\/$/,''));assert.equal(meta(html,'og:image'),image);assert.equal(meta(html,'twitter:image'),image);assert.equal(meta(html,'twitter:card'),'summary_large_image');assert.ok(html.includes(`rel="canonical" href="${site+path}"`)||path==='/'&&html.includes(`rel="canonical" href="${site}"`));
 }
}
for(const id of ['not-a-uuid','33333333-3333-4333-8333-333333333333']){const html=await(await fetch(base+'/artikel/'+id,{headers:{'user-agent':'facebookexternalhit/1.1'}})).text();assert.equal(meta(html,'og:title'),'Artikel tidak tersedia — Bestari Kids');assert.equal(meta(html,'og:image'),site+'/brand/share-logo-v2.png');assert.ok(!html.includes('Komik berbagi QA'));}
const image=await fetch(base+'/brand/share-logo-v2.png');assert.equal(image.headers.get('content-type'),'image/png');const info=await sharp(Buffer.from(await image.arrayBuffer())).metadata();assert.equal(info.width,1200);assert.equal(info.height,630);
const legacy=await fetch(base+'/share-image');assert.equal(legacy.headers.get('content-type'),'image/png');assert.equal((await legacy.arrayBuffer()).byteLength,(await(await fetch(base+'/brand/share-logo-v2.png')).arrayBuffer()).byteLength);
const robots=await(await fetch(base+'/robots.txt')).text();assert.ok(robots.includes('Allow: /'));assert.ok(robots.includes('Disallow: /admin'));
console.log('PASS: server HTML OG/Twitter/canonical for 3 crawler agents, home logo PNG, article cover/title, rubric/static/legacy works, unavailable content privacy, legacy image URL, public crawler access.');
