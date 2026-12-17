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




await test('Admin banner upload controls, slots and Google Form review setup',async()=>{const f=await fixture('admin');const calls=[];await f.context.route('**/rpc/admin_workspace',r=>r.fulfill({contentType:'application/json',body:'{"items":[],"count":0}'}));await f.context.route('**/rpc/admin_form_inbox',r=>r.fulfill({contentType:'application/json',body:'{"items":[],"count":0}'}));await f.context.route('**/rpc/save_sponsor_banner',r=>{calls.push(r.request().postDataJSON());return r.fulfill({contentType:'application/json',body:JSON.stringify(wid)});});try{await f.page.goto(base+'/admin/kelola?tab=ads');await f.page.getByRole('heading',{name:'Banner, logo sponsor & penempatan iklan',exact:true}).waitFor();assert.equal(await f.page.locator('.ad-slot-picker input').count(),13);assert.equal(await f.page.locator('input[type=file]').count(),1);assert.equal(await f.page.locator('[data-admin-ad-slot]').count(),13);for(const slot of ['home_lead','home_lead_side','home_latest','home_latest_2','home_latest_3']){await f.page.locator('[data-admin-ad-slot='+slot+']').getByRole('button',{name:'Tambah iklan di slot ini',exact:true}).click();assert.equal(await f.page.locator('.ad-slot-picker input:checked').count(),1);const selected=await f.page.locator('.ad-slot-picker label').filter({has:f.page.locator('input:checked')}).innerText();assert.ok(selected.includes(slot==='home_lead_side'?'blok 2':slot==='home_latest_3'?'blok 3':'blok'));}await f.page.getByRole('button',{name:'Batal / kosongkan',exact:true}).click();await f.page.getByLabel('Nama pengiklan',{exact:true}).fill('Mitra fiktif QA');await f.page.getByLabel('Judul iklan / teks alternatif',{exact:true}).fill('Banner fiktif');await f.page.getByLabel('Deskripsi iklan',{exact:true}).fill('Materi pengujian lokal');await f.page.getByLabel('Tautan tujuan HTTPS',{exact:true}).fill('https://example.com');await f.page.locator('.ad-slot-picker input').first().check();await f.page.getByRole('button',{name:'Simpan iklan',exact:true}).click();await visible(f.page,'Iklan tersimpan.');assert.deepEqual(calls[0].details.placements,['home_lead']);await f.page.goto(base+'/admin/kelola?tab=forms');await visible(f.page,'Belum aktif: Google Form belum dikonfigurasi.');await f.page.getByText('Penyiapan Google Form (sekali oleh pemilik akun Google)',{exact:true}).click();assert.equal(await f.page.locator('a[download]').getAttribute('href'),'/setup/bestari-google-form.gs');}finally{await f.context.close();}});
await test('Public Form inactive/active states and partnership intake',async()=>{const f=await fixture('member','pending',false);let active=false;const calls=[];await f.context.route('**/published_intake_settings?**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(active?{form_url:'https://docs.google.com/forms/d/e/fictionalForm/viewform'}:null)}));await f.context.route('**/rpc/submit_public_partnership',r=>{calls.push(r.request().postDataJSON());return r.fulfill({contentType:'application/json',body:JSON.stringify(wid)});});try{await f.page.goto(base+'/kirim-karya');await visible(f.page,'Google Form sedang disiapkan redaksi.');assert.equal(await f.page.locator('a[href^="mailto:"]').count(),0);active=true;await f.page.reload();await f.page.getByRole('link',{name:'Buka Google Form kiriman karya ↗',exact:true}).waitFor();await f.page.goto(base+'/kerja-sama');await f.page.locator('[name=organization]').fill('Komunitas fiktif');await f.page.locator('[name=contact_name]').fill('Kontak dewasa fiktif');await f.page.locator('[name=contact_email]').fill('fixture@example.test');await f.page.locator('[name=message]').fill('Proposal kerja sama fiktif untuk pengujian lokal.');await f.page.locator('#penawaran input[type=checkbox]').check();await f.page.getByRole('button',{name:'Kirim permintaan kerja sama',exact:true}).click();await visible(f.page,'Permintaan tersimpan di dashboard admin.');assert.equal(calls.length,1);assert.ok(calls[0].visitor_id);}finally{await f.context.close();}});
await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
