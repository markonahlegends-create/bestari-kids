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
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const send = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', headers, body: JSON.stringify(data) });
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
await test('Revision: prefilled fields, note, resubmit to pending; count includes spaces', async()=>{
 const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();assert.equal(await f.page.locator('#submission-content').inputValue(),'A B');await visible(f.page,'3 karakter termasuk spasi');await f.page.locator('#submission-content').fill('A B C');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Revisi terkirim.');assert.equal(f.getWork().status,'pending');assert.equal(f.getWork().content,'A B C');}finally{await f.context.close();}
});
await test('Notifications: unread acknowledgement',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await visible(f.page,'1 belum dibaca');await f.page.getByRole('button',{name:'Tandai dibaca'}).click();await visible(f.page,'0 belum dibaca');}finally{await f.context.close();}});
await test('Admin: status filter and explicit approval/publication/withdrawal',async()=>{const f=await fixture('admin','pending');try{await f.page.goto(base+'/admin');await f.page.locator('#queue-filter').selectOption('public');await visible(f.page,'Tidak ada kiriman pada filter ini');await f.page.locator('#queue-filter').selectOption('pending');await f.page.getByRole('button',{name:'Setujui privat'}).click();assert.equal(f.getWork().is_public,false);await f.page.locator('#queue-filter').selectOption('private');f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Tayangkan alias + teks'}).click();assert.equal(f.getWork().is_public,true);await f.page.locator('#queue-filter').selectOption('public');await f.page.getByRole('button',{name:'Tarik dari publik'}).click();assert.equal(f.getWork().is_public,false);}finally{await f.context.close();}});
await test('Member is gated from admin queue',async()=>{const f=await fixture();try{await f.page.goto(base+'/admin');await visible(f.page,'Aktivasi admin awal');assert.equal(await f.page.locator('#queue-filter').count(),0);}finally{await f.context.close();}});
await test('Detail and moderation history render',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard/karya/'+wid);await visible(f.page,'Karya fiktif QA');await visible(f.page,'Riwayat moderasi');await visible(f.page,'Catatan fiktif QA');}finally{await f.context.close();}});
await test('Gallery refresh fetches newly published work',async()=>{const f=await fixture();try{await f.page.goto(base+'/karya');await visible(f.page,'Belum ada karya terbit');await f.page.getByRole('button',{name:'Muat ulang'}).click();await visible(f.page,'Karya publik baru');}finally{await f.context.close();}});
await test('Expired recovery link displays error, no password form',async()=>{const f=await fixture('member','pending',false);try{await f.page.goto(base+'/auth/reset?error=access_denied');await visible(f.page,'Tautan tidak valid');assert.equal(await f.page.locator('input[type=password]').count(),0);}finally{await f.context.close();}});
await test('Withdrawal denied/changed concurrently keeps card and reports error',async()=>{const f=await fixture('member','pending');try{f.setDeleteMiss();await f.page.goto(base+'/dashboard');await visible(f.page,'Karya fiktif QA');f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Tarik kiriman',exact:true}).click();await visible(f.page,'Kiriman belum dapat dihapus');await visible(f.page,'Karya fiktif QA');}finally{await f.context.close();}});
await test('Character count matches saved normalization of edge whitespace',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();await f.page.locator('#submission-content').fill('  A B  ');await visible(f.page,'3 karakter termasuk spasi');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Revisi terkirim.');assert.equal(f.getWork().content,'A B');}finally{await f.context.close();}});
await test('Password recovery request returns neutral acknowledgement',async()=>{const f=await fixture('member','pending',false);try{await f.page.goto(base+'/auth/forgot');await f.page.getByRole('textbox').fill('fictional@example.test');await f.page.getByRole('button',{name:'Kirim tautan pemulihan'}).click();await visible(f.page,'Jika email terdaftar');}finally{await f.context.close();}});
await test('Password reset validation and successful update with fictional session',async()=>{const f=await fixture();try{await f.page.goto(base+'/auth/reset');await f.page.locator('input[type=password]').first().fill('FictionalQA123!');await f.page.locator('input[type=password]').nth(1).fill('DifferentQA123!');await f.page.getByRole('button',{name:'Simpan kata sandi'}).click();await visible(f.page,'konfirmasi harus sama');await f.page.locator('input[type=password]').nth(1).fill('FictionalQA123!');await f.page.getByRole('button',{name:'Simpan kata sandi'}).click();await visible(f.page,'Kata sandi berhasil diperbarui');}finally{await f.context.close();}});
await test('Rate-limited revision keeps draft and shows server cooldown',async()=>{const f=await fixture();try{f.setRateLimited();await f.page.goto(base+'/dashboard');await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();await f.page.locator('#submission-content').fill('Draft fiktif masih utuh');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Tunggu 60 detik');assert.equal(await f.page.locator('#submission-content').inputValue(),'Draft fiktif masih utuh');assert.equal(f.getWork().status,'rejected');}finally{await f.context.close();}});
await test('Admin operational summary displays aggregated error labels',async()=>{const f=await fixture('admin');try{await f.page.goto(base+'/admin');await visible(f.page,'Kesehatan pilot');await visible(f.page,'2 laporan');assert.equal(await f.page.getByText('fictional@example.test').count(),0);}finally{await f.context.close();}});
await browser.close();
console.log(JSON.stringify({scope:'LOCAL BROWSER + FICTIONAL API FIXTURES, not live E2E',results},null,2));
if(results.some(r=>r.status==='FAIL')) process.exitCode=1;
