// Browser interaction tests against the local production build, with fictional API fixtures.
// These complement (do not replace) live Supabase SQL authorization tests.
import { chromium } from 'playwright';
import serverChromium from '@sparticuz/chromium';
import { strict as assert } from 'node:assert';

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:3010';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? await serverChromium.executablePath(), args: serverChromium.args.filter((arg) => !arg.includes('disable-web-security') && !arg.includes('allow-running-insecure-content')), headless: true });
const results = [];
const uid = '11111111-1111-4111-8111-111111111111';
const wid = '22222222-2222-4222-8222-222222222222';
const now = new Date().toISOString();
async function fixture(role = 'member', status = 'rejected', loggedIn = true) {
  const context = await browser.newContext();
  const user = { id: uid, email: 'fictional@example.test', aud: 'authenticated', role: 'authenticated', created_at: now, app_metadata: {}, user_metadata: {} };
  const payload = Buffer.from(JSON.stringify({ sub: uid, exp: Math.floor(Date.now()/1000)+3600, aud: 'authenticated' })).toString('base64url');
  if (loggedIn) await context.addInitScript(({ user, token }) => { localStorage.setItem('sb-brgxbnpndnlsenfesliy-auth-token', JSON.stringify({ access_token: token, refresh_token: 'fictional-local-only', expires_at: Math.floor(Date.now()/1000)+3600, expires_in: 3600, token_type: 'bearer', user })); }, { user, token: `eyJhbGciOiJIUzI1NiJ9.${payload}.fictional` });
  let work = { id: wid, user_id: uid, category: 'Cerpen', title: 'Karya fiktif QA', content: 'A B', status, is_public: false, reviewer_note: 'Perbaiki penutup fiktif', reviewer_id: null, reviewed_at: now, created_at: now, published_at: null };
  let notices = [{ id: 'notice-test', user_id: uid, submission_id: wid, title: 'Perlu revisi', message: 'Catatan fiktif QA', created_at: now, read_at: null }];
  let deleted = false; let deleteMiss = false; let publicCalls = 0; let rateLimited = false;
  await context.route('**/*.supabase.co/**', async (route) => {
    const req = route.request(); const url = new URL(req.url()); const method = req.method();
    const headers = { 'access-control-expose-headers': 'content-range', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const send = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: {...headers, 'content-range': `0-${Array.isArray(data) ? Math.max(0,data.length-1) : 0}/${Array.isArray(data) ? data.length : 1}`}, body: JSON.stringify(data) });
    const single = req.headers().accept?.includes('vnd.pgrst.object');
    if (url.pathname.startsWith('/auth/')) return send(url.pathname.endsWith('/user') ? user : {});
    if (url.pathname.endsWith('/profiles')) return send(single ? { id: uid, alias: 'TesterQA', role, created_at: now } : [{ id: uid, alias: 'TesterQA', role, created_at: now }]);
    if (url.pathname.endsWith('/rpc/pilot_error_summary')) return send([{code:'data_load',path:'dashboard',occurrences:2,last_seen:now}]);
    if (url.pathname.endsWith('/rpc/report_pilot_error')) return send(null);
    if (url.pathname.endsWith('/rpc/resubmit_revision')) { if (rateLimited) return send({code:'P0001', message:'PILOT_RATE_LIMIT: Tunggu 60 detik sebelum mengirim karya atau revisi berikutnya.'},400); const body = req.postDataJSON(); work = { ...work, title: body.new_title, content: body.new_content, category: body.new_category, status: 'pending', reviewer_note: null }; return send(wid); }
    if (url.pathname.endsWith('/notifications')) { if (method === 'PATCH') { notices = notices.map(n => ({...n, read_at: now})); return send(single ? { id: 'notice-test' } : notices); } return send(notices); }
    if (url.pathname.endsWith('/published_works')) { publicCalls++; return send(publicCalls === 1 ? [] : [{id:wid,category:'Cerpen',title:'Karya publik baru',content:'Teks fiktif',author_alias:'TesterQA',published_at:now}]); }
    if (url.pathname.endsWith('/submissions')) {
      if (method === 'DELETE') { if (deleteMiss) return single ? send({ code: 'PGRST116', message: '0 rows' }, 406) : send([]); deleted = true; return send(single ? { id: wid } : [{id:wid}]); }
      if (method === 'PATCH') { work={...work,...req.postDataJSON()}; return send(single ? work : [work]); }
      return send(deleted ? [] : single ? work : [work]);
    }
    return send({message:'Unexpected fixture endpoint'},400);
  });
  return { context, page: await context.newPage(), getWork:()=>work, setRateLimited:()=>{rateLimited=true;}, setDeleteMiss:()=>{deleteMiss=true;} };
}
async function test(name, run) {
  try { await run(); results.push({name,status:'PASS'}); console.log('PASS', name); }
  catch(error) {results.push({name,status:'FAIL',error:error.message}); console.log('FAIL',name,error.message);}
}
async function visible(page, text) { await page.getByText(text, {exact:false}).first().waitFor({state:'visible',timeout:8000}); }



await test('Reference magazine, shared identity, working stories and responsive public pages',async()=>{const f=await fixture('member','approved',false);await f.context.route('**/rest/v1/published_work_photos?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rest/v1/active_sponsors?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rest/v1/published_editorial?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rest/v1/published_works?**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify([{id:wid,title:'Karya peserta fiktif QA',category:'Cerpen',author_alias:'Penulis QA',content:'Cerita pengujian.',published_at:now}])}));try{for(const width of [360,768,1440]){await f.page.setViewportSize({width,height:1000});for(const path of ['/','/karya','/kirim-karya','/kerja-sama','/redaksi','/kontak','/cerita/tari-tradisi','/auth?mode=login&next=admin']){await f.page.goto(base+path);await f.page.locator('.heritage-header .bestari-brand img').waitFor();await f.page.evaluate(()=>document.fonts.ready);await f.page.waitForTimeout(150);assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,path+' overflow '+width);assert.equal(await f.page.locator('.heritage-footer').count(),1);assert.equal(await f.page.getByText('Ilustrasi editorial dibuat dengan bantuan AI; bukan dokumentasi karya peserta.',{exact:true}).count(),0);if(path==='/'||path==='/cerita/tari-tradisi')assert.equal(await f.page.locator('.magazine-ad-slot').count(),2);if(path==='/'){await f.page.locator('.ref-published-card').waitFor();assert.equal(await f.page.locator('.ref-cards article').count(),4);assert.equal(await f.page.locator('.heritage-header img').evaluate(i=>i.complete&&i.naturalWidth>0),true);await f.page.screenshot({path:'.cache/reference-'+width+'.png',fullPage:true});}}}await f.page.goto(base+'/');await f.page.getByRole('button',{name:'Poster',exact:true}).click();await visible(f.page,'Belum ada bacaan pengantar pada rubrik ini.');await f.page.getByRole('button',{name:'Puisi',exact:true}).click();assert.equal(await f.page.locator('.ref-feature').count(),1);await f.page.locator('.ref-feature a').first().click();await f.page.locator('.heritage-prose').waitFor();assert.ok(await f.page.locator('.heritage-paragraph>p').count()>=3);assert.equal(await f.page.locator('a[href="#"]').count(),0);}finally{await f.context.close();}});
await test('Authenticated workspace theme and mobile admin menu',async()=>{const f=await fixture('admin');try{for(const width of [360,1440]){await f.page.setViewportSize({width,height:1000});for(const path of ['/admin','/admin/kelola','/admin/peserta','/dashboard','/dashboard/profil','/dashboard/unggah']){await f.page.goto(base+path);await f.page.locator('.studio-topbar').waitFor();await f.page.waitForTimeout(250);assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,path+' '+width);if(path==='/admin/kelola')await f.page.screenshot({path:'.cache/reference-admin-'+width+'.png',fullPage:true});}}await f.page.setViewportSize({width:390,height:844});await f.page.goto(base+'/');await f.page.getByRole('button',{name:'Lainnya',exact:true}).click();await f.page.getByRole('dialog',{name:'Menu lainnya'}).waitFor();await f.page.getByRole('link',{name:'Akses admin / redaksi',exact:false}).click();await f.page.waitForURL('**/admin');}finally{await f.context.close();}});
await test('Contact details, actionable links and workspace navigation',async()=>{const f=await fixture('admin');try{await f.page.goto(base+'/kontak');await visible(f.page,'Cilegon - Banten');await visible(f.page,'+62 819-4993-5400');assert.equal(await f.page.locator('.contact-details a[href="mailto:alvarendrakusumah1804@gmail.com"]').count(),2);assert.equal(await f.page.locator('a[href="https://wa.me/6281949935400"]').count(),1);assert.equal(await f.page.locator('a[href="tel:+6281949935400"]').count(),1);await f.page.goto(base+'/admin');const nav=f.page.getByRole('navigation',{name:'Navigasi ruang kerja admin',exact:true});await nav.getByRole('link',{name:'Iklan & mitra',exact:true}).click();await f.page.waitForURL('**/admin/kelola?tab=ads');await f.page.getByRole('button',{name:'Kelola iklan',exact:true}).waitFor();await f.page.getByRole('button',{name:'Kelola iklan',exact:true}).evaluate(el=>{if(el.getAttribute('aria-pressed')!=='true')throw Error('Tab not active');});assert.equal(await nav.getByRole('link',{name:'Iklan & mitra',exact:true}).getAttribute('aria-current'),'page');await f.page.goto(base+'/dashboard?view=pesan');await f.page.locator('[data-view="pesan"]').waitFor();assert.equal(await f.page.locator('.studio-sidebar a[aria-current="page"]').innerText(),'Notifikasi');}finally{await f.context.close();}});
await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
