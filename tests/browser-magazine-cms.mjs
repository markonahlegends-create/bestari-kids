// Browser interaction tests against the local production build, with fictional API fixtures.
// These complement (do not replace) live Supabase SQL authorization tests.
import { chromium } from 'playwright';
import serverChromium from '@sparticuz/chromium';
import { strict as assert } from 'node:assert';

const base = process.env.QA_BASE_URL ?? 'http://127.0.0.1:3010';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? await serverChromium.executablePath(), args: [...serverChromium.args.filter((arg) => !arg.includes('disable-web-security') && !arg.includes('allow-running-insecure-content') && !arg.startsWith('--use-gl=') && !arg.startsWith('--use-angle=') && arg!=='--in-process-gpu'), '--disable-gpu', '--disable-software-rasterizer'], headless: true });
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




await test('Ten-rubric CMS save controls, home placements and comic flipbook',async()=>{const f=await fixture('admin');let rows=[{id:wid,title:'Komik fixture QA',rubric:'Komik',body:'Cerita komik fiktif untuk pengujian.',status:'published',excerpt:'Ringkasan fiktif',author_alias:'Redaksi QA',cover:'/editorial/meja-cerita.webp',pages:['/editorial/meja-cerita.webp','/editorial/batik-workshop.webp'],sections:['Cerita Utama','Cerita Pilihan','Pilihan Redaksi','Jelajah Bacaan','Cerita Budaya','Banner Bawah'],sort_order:1,source_inbox_id:null,updated_at:now}];const calls=[];await f.context.route('**/rest/v1/magazine_articles?**',route=>{const single=route.request().headers().accept?.includes('vnd.pgrst.object');return route.fulfill({contentType:'application/json',headers:{'content-range':'0-0/1'},body:JSON.stringify(single?rows[0]:rows)});});await f.context.route('**/rest/v1/active_sponsors?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rpc/manage_magazine',route=>{const body=route.request().postDataJSON();calls.push(body);if(body.action==='save')return route.fulfill({contentType:'application/json',body:JSON.stringify(wid)});return route.fulfill({contentType:'application/json',body:JSON.stringify(rows)});});try{await f.page.goto(base+'/admin/kelola?tab=editorial');await visible(f.page,'CMS artikel · 10 rubrik');await f.page.locator('form select').first().waitFor();assert.equal(await f.page.locator('form select').first().locator('option').count(),10);assert.equal(await f.page.locator('.ad-slot-picker input').count(),6);await f.page.getByLabel('Judul',{exact:true}).fill('Artikel baru QA');await f.page.getByLabel('Isi artikel',{exact:true}).fill('Isi untuk smoke browser fixture.');await f.page.getByLabel('Cerita Utama',{exact:true}).check();await f.page.getByRole('button',{name:'Simpan artikel',exact:true}).click();await visible(f.page,'Artikel tersimpan.');assert.deepEqual(calls.find(x=>x.action==='save').details.sections,['Cerita Utama']);await f.page.goto(base+'/');await visible(f.page,'Komik fixture QA');assert.equal(await f.page.locator('.ref-filters button').count(),11);assert.equal(await f.page.locator('.ref-lead a').getAttribute('href'),'/artikel/'+wid);for(const width of [390,768,1440]){await f.page.setViewportSize({width,height:900});assert.ok(await f.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);await f.page.screenshot({path:'.cache/cms-home-'+width+'.png'});}await f.page.goto(base+'/artikel/'+wid);await f.page.getByLabel('Pilih halaman komik').waitFor();assert.equal(await f.page.getByLabel('Pilih halaman komik').inputValue(),'0');await f.page.getByRole('button',{name:'Berikutnya →',exact:true}).click();assert.equal(await f.page.getByLabel('Pilih halaman komik').inputValue(),'1');await f.page.getByRole('button',{name:'Baca gulir semua',exact:true}).click();assert.equal(await f.page.locator('.comic-book img').count(),2);await f.page.goto(base+'/dashboard/unggah');assert.ok(f.page.url().includes('/kirim-karya'));await f.page.goto(base+'/kerja-sama');const pdf=f.page.getByRole('link',{name:'Unduh proposal kerja sama (PDF)',exact:true});assert.equal(await pdf.getAttribute('href'),'/proposal-kerja-sama-bestari-kids.pdf');const response=await f.page.request.get(base+'/proposal-kerja-sama-bestari-kids.pdf');assert.equal(response.status(),200);assert.ok((await response.body()).subarray(0,4).toString()==='%PDF');}finally{await f.context.close();}});
await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
