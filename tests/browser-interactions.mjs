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

await test('Reading interactions: server-start view timer, like/unlike and private comment submit',async()=>{
 const f=await fixture();let liked=false;let commented=false;const actions=[];
 await f.context.route('**/rest/v1/published_works?**',route=>route.fulfill({contentType:'application/json',body:JSON.stringify([{id:wid,category:'Cerpen',title:'Karya fiktif QA',content:'A B',author_alias:'Tester',published_at:now}])}));
 await f.context.route('**/rest/v1/published_work_photos?**',route=>route.fulfill({contentType:'application/json',body:'[]'}));
 await f.context.route('**/rpc/read_work_interactions',route=>route.fulfill({contentType:'application/json',body:JSON.stringify({views:0,likes:liked?1:0,liked,commented,comment_count:0,comments:[]})}));
 await f.context.route('**/rpc/interact_work',route=>{const body=route.request().postDataJSON();actions.push(body.action);if(body.action==='like')liked=true;if(body.action==='unlike')liked=false;if(body.action==='comment')commented=true;return route.fulfill({contentType:'application/json',body:'{"ok":true}'});});
 try{await f.page.clock.install();await f.page.goto(base+'/karya/'+wid);await f.page.getByRole('button',{name:'♡ Beri apresiasi'}).waitFor();
 await f.page.getByRole('button',{name:'♡ Beri apresiasi'}).click();await f.page.getByRole('button',{name:'♥ Batalkan apresiasi'}).waitFor();await f.page.getByRole('button',{name:'♥ Batalkan apresiasi'}).click();await f.page.getByRole('button',{name:'♡ Beri apresiasi'}).waitFor();
 await f.page.locator('#work-comment').fill('Karya fiktif ini memiliki pilihan warna indah dan cerita menarik.');await f.page.getByRole('button',{name:'Kirim untuk ditinjau'}).click();await visible(f.page,'Komentar terkirim privat ke admin.');assert.equal(await f.page.locator('.approved-comments article').count(),0);
 await f.page.clock.runFor(21000);await f.page.waitForTimeout(100);assert.ok(actions.includes('view_start'));assert.ok(actions.includes('view_finish'));assert.equal(actions.filter(a=>a==='view_finish').length,1);
 for(const width of [360,768,1440]){await f.page.setViewportSize({width,height:1000});assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
 }finally{await f.context.close();}
});
await test('Admin comment approval and withdrawal use protected review RPC',async()=>{
 const f=await fixture('admin');let status='pending';let decisions=[];
 await f.context.route('**/rpc/comment_review_queue',route=>{const filter=route.request().postDataJSON().queue_status;return route.fulfill({contentType:'application/json',body:JSON.stringify({count:filter===status?1:0,items:filter===status?[{id:wid,body:'Komentar fiktif ini membantu dengan kritik yang jelas dan sopan.',title:'Karya QA',alias:'Tester',note:''}]:[]})});});
 await f.context.route('**/rpc/review_work_comment',route=>{status=route.request().postDataJSON().decision;decisions.push(status);return route.fulfill({contentType:'application/json',body:'null'});});
 try{await f.page.goto(base+'/admin');await f.page.getByRole('button',{name:'Setujui komentar',exact:true}).waitFor();f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Setujui komentar',exact:true}).click();await visible(f.page,'0 komentar pada status ini');await f.page.locator('#comment-status').selectOption('approved');await f.page.getByRole('button',{name:'Tolak / cabut persetujuan'}).click();await visible(f.page,'0 komentar pada status ini');assert.deepEqual(decisions,['approved','rejected']);}finally{await f.context.close();}
});
await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
