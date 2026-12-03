import { chromium } from 'playwright';
import serverChromium from '@sparticuz/chromium';
import { strict as assert } from 'node:assert';
const browser=await chromium.launch({executablePath:await serverChromium.executablePath(),args:serverChromium.args.filter(a=>!a.includes('disable-web-security')&&!a.includes('allow-running-insecure-content')),headless:true});
const base=process.env.QA_BASE_URL??'http://127.0.0.1:3011';
const wid='22222222-2222-4222-8222-222222222222';
const content='Ini cerita pembuka. Imajinasi tumbuh bersama warna. '+('Petualangan panjang yang menyenangkan. '.repeat(180))+'PENUTUP_UNIK';
const work={id:wid,category:'Cerpen',title:'Petualangan Warna Fiktif',content,author_alias:'Tester',published_at:new Date().toISOString()};
const photo={work_id:wid,photo_id:wid,path:'fictional/test.jpg',title:work.title,label:'Ilustrasi karya',item_order:1,photo_order:1};
const context=await browser.newContext();let withdrawn=false;let broken=false;
await context.route('**/*.supabase.co/**',async route=>{const url=new URL(route.request().url());const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-expose-headers':'content-range'};if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
 const send=data=>route.fulfill({contentType:'application/json',headers:{...headers,'content-range':'0-0/1'},body:JSON.stringify(data)});
 if(url.pathname.includes('/storage/'))return broken?route.fulfill({status:403,headers,body:'denied'}):route.fulfill({contentType:'image/svg+xml',headers,body:'<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700"><rect width="1000" height="700" fill="#b2bc9a"/></svg>'});
 if(url.pathname.endsWith('/published_work_photos'))return send(withdrawn?[]:[photo]);
 if(url.pathname.endsWith('/published_works'))return send(withdrawn?[]:url.searchParams.has('id')?[work]:[work]);
 return send([]);
});
const page=await context.newPage();
try{
 for(const width of [360,768,1440]){
 await page.setViewportSize({width,height:1000});await page.goto(base+'/karya');await page.getByRole('link',{name:'Baca Selanjutnya: '+work.title}).waitFor();
 assert.equal(await page.getByText('PENUTUP_UNIK',{exact:false}).count(),0);
 assert.ok((await page.locator('.reading-excerpt').innerText()).length<260);
 await page.locator('.reading-cover img').waitFor();await page.waitForFunction(()=>document.querySelector('.reading-cover img')?.naturalWidth>0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.getByRole('link',{name:'Baca Selanjutnya: '+work.title}).click();await page.getByText('PENUTUP_UNIK',{exact:false}).waitFor();
 assert.equal(await page.locator('.reading-prose').innerText(),content);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 }
 broken=true;await page.reload();await page.getByText('Foto belum dapat dimuat.').waitFor();assert.ok(await page.locator('.reading-prose').isVisible());
 withdrawn=true;await page.reload();await page.getByRole('heading',{name:'Karya tidak tersedia'}).waitFor();assert.equal(await page.locator('.reading-prose').count(),0);
 console.log('PASS gallery excerpt, cover, read-more full text, responsive 3 widths, failed image and withdrawn detail');
}finally{await browser.close();}
