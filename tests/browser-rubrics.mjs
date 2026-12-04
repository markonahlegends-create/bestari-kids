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



const rubrics=['Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster'];
await test('Original rubrics drive public filters, dashboards, CMS and package presets',async()=>{const f=await fixture('admin');const calls=[];await f.context.route('**/rest/v1/published_work_photos?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rest/v1/active_sponsors?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rest/v1/participant_applications?**',r=>r.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rest/v1/submissions?**',r=>{calls.push(new URL(r.request().url()).searchParams.get('category'));return r.fulfill({contentType:'application/json',headers:{'content-range':'*/0'},body:'[]'});});await f.context.route('**/rest/v1/published_works?**',r=>{calls.push(new URL(r.request().url()).searchParams.get('category'));return r.fulfill({contentType:'application/json',headers:{'content-range':'*/0'},body:'[]'});});await f.context.route('**/rpc/admin_workspace',r=>r.fulfill({contentType:'application/json',body:'{"items":[],"count":0}'}));try{await f.page.goto(base+'/');assert.deepEqual(await f.page.locator('.ref-filters button').allTextContents(),['Semua',...rubrics]);await f.page.locator('.heritage-rubric-menu summary').click();assert.deepEqual(await f.page.locator('.heritage-rubric-menu a').allTextContents(),rubrics);for(const r of rubrics){calls.length=0;await f.page.goto(base+'/karya?rubrik='+encodeURIComponent(r));await f.page.waitForFunction(()=>!document.querySelector('.published-muted[role="status"]'));await f.page.waitForTimeout(200);assert.equal(await f.page.locator('#gallery-category').inputValue(),r);assert.ok(calls.includes('eq.'+r),r+' public query');}for(const [path,selector]of [['/admin?rubrik=Komik','#admin-rubric'],['/dashboard?view=kiriman&rubrik=Poster','#user-rubric']]){calls.length=0;await f.page.goto(base+path);await f.page.locator(selector).waitFor();assert.equal(await f.page.locator(selector).inputValue(),path.startsWith('/admin')?'Komik':'Poster');assert.ok(calls.includes('eq.'+(path.startsWith('/admin')?'Komik':'Poster')));assert.deepEqual(await f.page.locator(selector+' option').allTextContents(),['Semua rubrik',...rubrics]);}await f.page.goto(base+'/dashboard');await f.page.locator('.rubric-workspace-grid article').first().waitFor();assert.equal(await f.page.locator('.rubric-workspace-grid article').count(),7);await f.page.goto(base+'/dashboard/unggah?rubrik=Gambar%20Mewarnai');await f.page.locator('#package-category').waitFor();assert.equal(await f.page.locator('#package-category').inputValue(),'Gambar Mewarnai');assert.deepEqual(await f.page.locator('#package-category option').allTextContents(),rubrics);await f.page.goto(base+'/admin/kelola?tab=editorial');const select=f.page.getByLabel('Rubrik redaksi (terpisah dari kiriman peserta)');await select.waitFor();assert.deepEqual(await select.locator('option').allTextContents(),rubrics);await f.page.goto(base+'/karya?rubrik=Multimedia');await f.page.waitForTimeout(150);assert.equal(await f.page.locator('#gallery-category').inputValue(),'all');}finally{await f.context.close();}});
await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
