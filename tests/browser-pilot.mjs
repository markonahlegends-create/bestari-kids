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
await test('Revision: prefilled fields, note, resubmit to pending; count includes spaces', async()=>{
 const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();assert.equal(await f.page.locator('#submission-content').inputValue(),'A B');await visible(f.page,'3 karakter termasuk spasi');await f.page.locator('#submission-content').fill('A B C');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Revisi terkirim.');assert.equal(f.getWork().status,'pending');assert.equal(f.getWork().content,'A B C');}finally{await f.context.close();}
});
await test('Notifications: unread acknowledgement',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await visible(f.page,'1 belum dibaca');await f.page.getByRole('button',{name:'Tandai dibaca'}).click();await visible(f.page,'0 belum dibaca');}finally{await f.context.close();}});
await test('Admin: status filter and explicit approval/publication/withdrawal',async()=>{const f=await fixture('admin','pending');try{await f.page.goto(base+'/admin');await f.page.locator('#queue-filter').selectOption('public');await visible(f.page,'Tidak ada kiriman pada filter ini');await f.page.locator('#queue-filter').selectOption('pending');await f.page.getByRole('button',{name:'Setujui privat'}).click();assert.equal(f.getWork().is_public,false);await f.page.locator('#queue-filter').selectOption('private');f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Tayangkan alias + teks'}).click();assert.equal(f.getWork().is_public,true);await f.page.locator('#queue-filter').selectOption('public');await f.page.getByRole('button',{name:'Tarik dari publik'}).click();assert.equal(f.getWork().is_public,false);}finally{await f.context.close();}});
await test('Member is gated from admin queue',async()=>{const f=await fixture();try{await f.page.goto(base+'/admin');await visible(f.page,'Aktivasi admin awal');assert.equal(await f.page.locator('#queue-filter').count(),0);}finally{await f.context.close();}});
await test('Detail and moderation history render',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard/karya/'+wid);await visible(f.page,'Karya fiktif QA');await visible(f.page,'Riwayat moderasi');await visible(f.page,'Catatan fiktif QA');}finally{await f.context.close();}});
await test('Gallery refresh fetches newly published work',async()=>{const f=await fixture();try{await f.page.goto(base+'/karya');await visible(f.page,'Tidak ada karya yang cocok');await f.page.getByRole('button',{name:'Muat ulang'}).click();await visible(f.page,'Karya publik baru');}finally{await f.context.close();}});
await test('Expired recovery link displays error, no password form',async()=>{const f=await fixture('member','pending',false);try{await f.page.goto(base+'/auth/reset?error=access_denied');await visible(f.page,'Tautan tidak valid');assert.equal(await f.page.locator('input[type=password]').count(),0);}finally{await f.context.close();}});
await test('Withdrawal denied/changed concurrently keeps card and reports error',async()=>{const f=await fixture('member','pending');try{f.setDeleteMiss();await f.page.goto(base+'/dashboard');await visible(f.page,'Karya fiktif QA');f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Tarik kiriman',exact:true}).click();await visible(f.page,'Kiriman belum dapat dihapus');await visible(f.page,'Karya fiktif QA');}finally{await f.context.close();}});
await test('Character count matches saved normalization of edge whitespace',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();await f.page.locator('#submission-content').fill('  A B  ');await visible(f.page,'3 karakter termasuk spasi');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Revisi terkirim.');assert.equal(f.getWork().content,'A B');}finally{await f.context.close();}});
await test('Password recovery request returns neutral acknowledgement',async()=>{const f=await fixture('member','pending',false);try{await f.page.goto(base+'/auth/forgot');await f.page.getByRole('textbox').fill('fictional@example.test');await f.page.getByRole('button',{name:'Kirim tautan pemulihan'}).click();await visible(f.page,'Jika email terdaftar');}finally{await f.context.close();}});
await test('Password reset validation and successful update with fictional session',async()=>{const f=await fixture();try{await f.page.goto(base+'/auth/reset');await f.page.locator('input[type=password]').first().fill('FictionalQA123!');await f.page.locator('input[type=password]').nth(1).fill('DifferentQA123!');await f.page.getByRole('button',{name:'Simpan kata sandi'}).click();await visible(f.page,'konfirmasi harus sama');await f.page.locator('input[type=password]').nth(1).fill('FictionalQA123!');await f.page.getByRole('button',{name:'Simpan kata sandi'}).click();await visible(f.page,'Kata sandi berhasil diperbarui');}finally{await f.context.close();}});
await test('Rate-limited revision keeps draft and shows server cooldown',async()=>{const f=await fixture();try{f.setRateLimited();await f.page.goto(base+'/dashboard');await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();await f.page.locator('#submission-content').fill('Draft fiktif masih utuh');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Tunggu 60 detik');assert.equal(await f.page.locator('#submission-content').inputValue(),'Draft fiktif masih utuh');assert.equal(f.getWork().status,'rejected');}finally{await f.context.close();}});
await test('Admin operational summary displays aggregated error labels',async()=>{const f=await fixture('admin');try{await f.page.goto(base+'/admin');await visible(f.page,'Kesehatan pilot');await visible(f.page,'2 laporan');assert.equal(await f.page.getByText('fictional@example.test').count(),0);}finally{await f.context.close();}});
const newDraftKey = `bestari:draft:v1:${uid}:new`;
const revisionDraftKey = `bestari:draft:v1:${uid}:${wid}`;
async function seedDraft(page, overrides = {}, key = newDraftKey) {
  await page.evaluate(({key,draft}) => localStorage.setItem(key, JSON.stringify(draft)), {key,draft:{version:1,userId:uid,workId:null,category:'Cerpen',title:'Draft fiktif lokal',content:'Teks fiktif dari draft',savedAt:new Date().toISOString(),...overrides}});
}
await test('Local draft survives reload and restores only on explicit choice',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.locator('#submission-title').fill('Draft baru QA');await f.page.locator('#submission-content').fill('Teks belum dikirim');await f.page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'null')?.content==='Teks belum dikirim',newDraftKey);await f.page.reload();await visible(f.page,'Draft tersimpan ditemukan');assert.equal(await f.page.locator('#submission-content').inputValue(),'');await f.page.getByRole('button',{name:'Pulihkan draft',exact:true}).click();assert.equal(await f.page.locator('#submission-title').inputValue(),'Draft baru QA');assert.equal(await f.page.locator('#submission-content').inputValue(),'Teks belum dikirim');}finally{await f.context.close();}});
await test('Foreign account draft is not loaded into current account',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');const foreign='33333333-3333-4333-8333-333333333333';await seedDraft(f.page,{userId:foreign},`bestari:draft:v1:${foreign}:new`);await f.page.reload();await f.page.locator('#submission-content').waitFor();assert.equal(await f.page.getByRole('button',{name:'Pulihkan draft',exact:true}).count(),0);assert.equal(await f.page.locator('#submission-content').inputValue(),'');}finally{await f.context.close();}});
await test('New and revision drafts remain separate; successful revision clears only revision',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.locator('#submission-title').fill('Draft baru tetap ada');await f.page.locator('#submission-content').fill('Draft baru fiktif');await f.page.waitForFunction(k=>!!localStorage.getItem(k),newDraftKey);await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();await f.page.locator('#submission-content').fill('Draft revisi fiktif');await f.page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'null')?.content==='Draft revisi fiktif',revisionDraftKey);await f.page.reload();await f.page.getByRole('button',{name:'Edit & kirim ulang revisi'}).click();await f.page.getByRole('button',{name:'Pulihkan draft',exact:true}).click();assert.equal(await f.page.locator('#submission-content').inputValue(),'Draft revisi fiktif');await f.page.getByRole('button',{name:'Kirim ulang revisi',exact:true}).click();await visible(f.page,'Revisi terkirim.');assert.equal(await f.page.evaluate(k=>localStorage.getItem(k),revisionDraftKey),null);assert.notEqual(await f.page.evaluate(k=>localStorage.getItem(k),newDraftKey),null);}finally{await f.context.close();}});
await test('Discard removes current local draft after confirmation',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.locator('#submission-content').fill('Hapus draft fiktif');await f.page.waitForFunction(k=>!!localStorage.getItem(k),newDraftKey);f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Hapus draft & kosongkan formulir'}).click();assert.equal(await f.page.locator('#submission-content').inputValue(),'');assert.equal(await f.page.evaluate(k=>localStorage.getItem(k),newDraftKey),null);}finally{await f.context.close();}});
await test('Expired draft is removed when opened',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await seedDraft(f.page,{savedAt:new Date(Date.now()-8*86400000).toISOString()});await f.page.reload();await visible(f.page,'melewati 7 hari');assert.equal(await f.page.evaluate(k=>localStorage.getItem(k),newDraftKey),null);}finally{await f.context.close();}});
await test('Storage failure warns without erasing typed content',async()=>{const f=await fixture();try{await f.context.addInitScript(()=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('bestari:draft:'))throw new DOMException('Quota exceeded','QuotaExceededError');return original.call(this,k,v);};});await f.page.goto(base+'/dashboard');await f.page.locator('#submission-content').fill('Teks tetap di formulir');await visible(f.page,'Draft gagal disimpan');assert.equal(await f.page.locator('#submission-content').inputValue(),'Teks tetap di formulir');}finally{await f.context.close();}});
await test('Cross-tab draft change pauses autosave and preserves in-memory text',async()=>{const f=await fixture();try{await f.page.goto(base+'/dashboard');await f.page.locator('#submission-content').fill('Teks tab pertama');await f.page.waitForFunction(k=>!!localStorage.getItem(k),newDraftKey);const other=await f.context.newPage();await other.goto(base+'/dashboard');await other.getByRole('button',{name:'Pulihkan draft',exact:true}).click();await other.locator('#submission-content').fill('Teks tab kedua');await visible(f.page,'Draft berubah di tab lain');assert.equal(await f.page.locator('#submission-content').inputValue(),'Teks tab pertama');await other.close();}finally{await f.context.close();}});
await test('Mobile draft controls fit viewport and have named keyboard buttons',async()=>{const f=await fixture();try{await f.page.setViewportSize({width:390,height:844});await f.page.goto(base+'/dashboard');await f.page.locator('#submission-content').fill('Draft HP fiktif');await visible(f.page,'Draft tersimpan otomatis');const button=f.page.getByRole('button',{name:'Hapus draft & kosongkan formulir'});await button.focus();assert.equal(await button.evaluate(el=>el===document.activeElement),true);assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);}finally{await f.context.close();}});
await test('Responsive UI audit: public, auth, member and admin at four widths',async()=>{
 for(const width of [360,390,768,1440]) {
  for(const [route,role,loggedIn] of [['/','member',false],['/auth?mode=login','member',false],['/auth?mode=register','member',false],['/auth/forgot','member',false],['/auth/reset?error=access_denied','member',false],['/auth/callback?error=access_denied','member',false],['/karya','member',false],['/dashboard','member',true],['/admin','admin',true],[`/dashboard/karya/${wid}`,'member',true]]) {
   const f=await fixture(role,'rejected',loggedIn);
   try {
    await f.page.setViewportSize({width,height:900});
    await f.page.goto(base+route); await f.page.waitForTimeout(350);
    await f.page.evaluate(()=>document.fonts.ready);
    assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`${route} overflows at ${width}`);
    const sizes=await f.page.locator('input:not([type=checkbox]),textarea,select').evaluateAll(els=>els.filter(el=>el.getBoundingClientRect().width>0).map(el=>parseFloat(getComputedStyle(el).fontSize)));
    assert.ok(sizes.every(n=>n>=16),`${route} input text too small at ${width}`);
    if([390,1440].includes(width)) await f.page.screenshot({path:`.cache/ui-review/${role}-${route.split('?')[0].replaceAll('/','_')||'home'}-${width}.png`,fullPage:true});
   } finally { await f.context.close(); }
  }
 }
});
await test('Database pagination: member ranges, literal search, status reset, error and recovery',async()=>{
 const f=await fixture();const requests=[];let fail=false;
 try{
  await f.context.route('**/rest/v1/submissions?**',async route=>{
   const u=new URL(route.request().url());requests.push(u);
   if(fail)return route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({message:'Fictional failure'})});
   let rows=Array.from({length:23},(_,i)=>({...f.getWork(),id:`00000000-0000-4000-8000-${String(i).padStart(12,'0')}`,title:`Fiktif ${i}`,status:i<15?'pending':'rejected'}));
   if(u.searchParams.get('status'))rows=rows.filter(r=>'eq.'+r.status===u.searchParams.get('status'));
   if(u.searchParams.get('title'))rows=[];
   const total=rows.length;const start=Number(u.searchParams.get('offset')||0);const limit=Number(u.searchParams.get('limit')||10);
   return route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-expose-headers':'content-range','content-range':`${start}-${start+limit-1}/${total}`},body:JSON.stringify(rows.slice(start,start+limit))});
  });
  await f.page.goto(base+'/dashboard');await visible(f.page,'23 hasil');assert.equal(await f.page.locator('.workspace-submission-list > article').count(),10);
  await f.page.locator('#submission-content').fill('Draft tidak hilang saat mencari');
  await f.page.getByRole('button',{name:'Berikutnya',exact:true}).click();await visible(f.page,'Halaman 2 dari 3');await f.page.locator('#member-filter').selectOption('pending');await visible(f.page,'15 hasil · Halaman 1');
  assert.equal(await f.page.locator('#submission-content').inputValue(),'Draft tidak hilang saat mencari');
  await f.page.locator('#member-search').fill('100%_fiktif');await f.page.getByRole('button',{name:'Cari',exact:true}).click();await visible(f.page,'0 hasil');assert.equal(requests.at(-1).searchParams.get('title'),'ilike.%100\\%\\_fiktif%');
  fail=true;await f.page.getByRole('button',{name:'Hapus pencarian',exact:true}).click();await visible(f.page,'Fictional failure');
  fail=false;await f.page.getByRole('button',{name:'Muat ulang',exact:true}).first().click();await visible(f.page,'15 hasil');
  assert.ok(requests.every(u=>u.searchParams.get('limit')==='10'&&u.searchParams.get('order')==='created_at.desc,id.desc'));
 }finally{await f.context.close();}
});
await test('Admin alias lookup is bounded and applied server-side with status filter',async()=>{
 const f=await fixture('admin');const urls=[];
 try{
  f.page.on('request',r=>{if(r.url().includes('/rest/v1/'))urls.push(new URL(r.url()));});
  await f.page.goto(base+'/admin');await visible(f.page,'Karya fiktif QA');
  await f.page.locator('#search-field').selectOption('alias');await f.page.locator('#admin-search').fill('TesterQA');await f.page.getByRole('button',{name:'Cari',exact:true}).click();
  await f.page.waitForResponse(r=>r.url().includes('/submissions?')&&new URL(r.url()).searchParams.has('user_id'));
  assert.ok(urls.some(u=>u.pathname.endsWith('/profiles')&&u.searchParams.get('alias')==='ilike.%TesterQA%'&&u.searchParams.get('limit')==='101'));
  assert.ok(urls.some(u=>u.pathname.endsWith('/submissions')&&u.searchParams.get('user_id')===`in.(${uid})`&&u.searchParams.get('limit')==='10'));
 }finally{await f.context.close();}
});
await test('Gallery searches title and category in database and paginates ten works',async()=>{
 const f=await fixture('member','pending',false);const urls=[];let shrink=false;
 try{
  await f.context.route('**/rest/v1/published_works?**',async route=>{
   const u=new URL(route.request().url());urls.push(u);const start=Number(u.searchParams.get('offset')||0);if(shrink&&start>0)return route.fulfill({status:416,contentType:'application/json',body:JSON.stringify({code:'PGRST103',message:'Range not satisfiable'})});const total=u.searchParams.has('title')?0:12;
   const rows=Array.from({length:Math.max(0,Math.min(10,total-start))},(_,i)=>({id:String(start+i),title:`Publik ${start+i}`,content:'Fiktif',category:'Puisi',author_alias:'AliasQA',published_at:now}));
   return route.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-expose-headers':'content-range','content-range':`${start}-${start+9}/${total}`},body:JSON.stringify(rows)});
  });
  await f.page.goto(base+'/karya');await visible(f.page,'12 hasil');await f.page.getByRole('button',{name:'Berikutnya',exact:true}).click();await visible(f.page,'Halaman 2 dari 2');assert.equal(await f.page.locator('.published-work-card').count(),2);
  await f.page.locator('#gallery-category').selectOption('Puisi');await visible(f.page,'Halaman 1 dari 2');
  await f.page.locator('#gallery-search').fill('Tidak ada');await f.page.getByRole('button',{name:'Cari',exact:true}).click();await visible(f.page,'Tidak ada karya yang cocok');
  assert.equal(urls.at(-1).searchParams.get('category'),'eq.Puisi');assert.equal(urls.at(-1).searchParams.get('title'),'ilike.%Tidak ada%');assert.equal(urls.at(-1).searchParams.get('order'),'published_at.desc,id.desc');
  await f.page.getByRole('button',{name:'Hapus pencarian',exact:true}).click();await visible(f.page,'12 hasil');shrink=true;await f.page.getByRole('button',{name:'Berikutnya',exact:true}).click();await visible(f.page,'Halaman 1 dari 2');
 }finally{await f.context.close();}
});
await browser.close();
console.log(JSON.stringify({scope:'LOCAL BROWSER + FICTIONAL API FIXTURES, not live E2E',results},null,2));
if(results.some(r=>r.status==='FAIL')) process.exitCode=1;
