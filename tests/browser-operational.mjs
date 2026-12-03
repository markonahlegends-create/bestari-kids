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

await test('Guardian profile: private draft, PDF upload, pending review and withdrawal',async()=>{
 const f=await fixture();let row=null;let uploads=0;
 await f.context.route('**/rest/v1/participant_applications?**',route=>route.fulfill({contentType:'application/json',headers:{'content-range':row?'0-0/1':'*/0','access-control-expose-headers':'content-range'},body:JSON.stringify(row?[row]:[])}));
 await f.context.route('**/rpc/save_participant',route=>{const d=route.request().postDataJSON().details;row={...d,id:wid,owner_id:uid,status:'draft',created_at:now,note:''};return route.fulfill({contentType:'application/json',body:JSON.stringify(wid)});});
 await f.context.route('**/storage/v1/object/bestari-private-consents/**',route=>{uploads++;return route.fulfill({contentType:'application/json',body:JSON.stringify({Key:uid+'/'+wid+'.pdf'})});});
 await f.context.route('**/rpc/submit_participant',route=>{row.status='pending';return route.fulfill({contentType:'application/json',body:'null'});});
 await f.context.route('**/rpc/withdraw_participant',route=>{row.status='withdrawn';return route.fulfill({contentType:'application/json',body:'null'});});
 try{await f.page.goto(base+'/dashboard/profil');await f.page.getByLabel('Nama lengkap peserta (privat)',{exact:true}).fill('Peserta fiktif QA');await f.page.getByLabel('Nama orang tua/wali/guru dewasa',{exact:true}).fill('Wali fiktif QA');await f.page.getByLabel('Nama sekolah',{exact:true}).fill('Sekolah fiktif');await f.page.getByLabel('Kelas',{exact:true}).fill('8');await f.page.getByRole('checkbox').check();await f.page.getByRole('button',{name:'Simpan draf profil',exact:true}).click();await visible(f.page,'Draf profil tersimpan.');await f.page.locator('input[type=file]').setInputFiles({name:'persetujuan.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4 fictional QA fixture')});await visible(f.page,'PDF tersimpan privat.');f.page.on('dialog',d=>d.accept());await f.page.getByRole('button',{name:'Ajukan review admin'}).click();await visible(f.page,'Pengajuan menunggu review admin.');assert.equal(row.status,'pending');assert.equal(uploads,1);await f.page.getByRole('button',{name:'Tarik persetujuan'}).click();await visible(f.page,'Persetujuan ditarik dan karya terkait disembunyikan.');assert.equal(row.status,'withdrawn');}finally{await f.context.close();}
});
await test('Comic and poster UI enforce page/title limits at three widths',async()=>{
 const f=await fixture();await f.context.route('**/rest/v1/participant_applications?**',route=>route.fulfill({contentType:'application/json',body:'[]'}));f.page.on('dialog',d=>d.accept());
 try{for(const width of [360,768,1440]){await f.page.setViewportSize({width,height:1000});await f.page.goto(base+'/dashboard/unggah');await f.page.locator('#package-category').selectOption('Komik');assert.equal(await f.page.locator('input[id$="-title"]').count(),1);assert.equal(await f.page.locator('input[id$="-year"]').count(),1);assert.equal(await f.page.locator('input[id$="-size"]').count(),0);for(let i=1;i<15;i++)await f.page.getByRole('button',{name:'Tambah halaman (maks. 15)',exact:true}).click();assert.equal(await f.page.locator('input[type=file]').count(),15);assert.equal(await f.page.getByRole('button',{name:'Tambah halaman (maks. 15)',exact:true}).isDisabled(),true);await f.page.locator('#package-category').selectOption('Poster');await f.page.getByRole('button',{name:'Tambah judul (maksimal 3 per paket)',exact:true}).click();await f.page.getByRole('button',{name:'Tambah judul (maksimal 3 per paket)',exact:true}).click();assert.equal(await f.page.locator('input[id$="-title"]').count(),3);assert.equal(await f.page.getByRole('button',{name:'Tambah judul (maksimal 3 per paket)',exact:true}).isDisabled(),true);assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}}finally{await f.context.close();}
});
await test('Operations: admin stats, editorial persistence RPC',async()=>{
 const f=await fixture('admin');let saved=null;
 await f.context.route('**/rpc/admin_workspace',route=>route.fulfill({contentType:'application/json',body:JSON.stringify(route.request().postDataJSON().section==='stats'?{users:12,works:5,verified_daily_views:20}:{items:[],count:0})}));
 await f.context.route('**/rpc/save_admin_content',route=>{saved=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:JSON.stringify(wid)});});
 try{await f.page.goto(base+'/admin/kelola');await visible(f.page,'Akun terdaftar');await f.page.getByRole('button',{name:'Konten redaksi',exact:true}).click();await f.page.getByLabel('Judul',{exact:true}).fill('Artikel QA');await f.page.getByLabel('Isi artikel teks',{exact:true}).fill('Tulisan fiktif QA untuk menguji alur draf redaksi.');await f.page.getByRole('button',{name:'Simpan materi',exact:true}).click();await visible(f.page,'Perubahan tersimpan.');assert.equal(saved.section,'editorial');assert.equal(saved.details.status,'draft');}finally{await f.context.close();}
});
await test('Registration offers adult and adult-managed under-18 paths; no public demo wording',async()=>{
 const f=await fixture('member','pending',false);try{await f.page.goto(base+'/auth?mode=register');await f.page.locator('#account-type').waitFor();assert.equal(await f.page.locator('#account-type option').count(),2);await f.page.locator('#account-type').selectOption('guardian');await visible(f.page,'akun pendamping dewasa');await f.page.goto(base+'/');assert.equal(/\bdemo\b/i.test(await f.page.locator('body').innerText()),false);}finally{await f.context.close();}
});

await test('Inbox is database-paginated and compact with 23 messages',async()=>{
 const f=await fixture();await f.context.route('**/rest/v1/notifications?**',route=>{const url=new URL(route.request().url());const offset=Number(url.searchParams.get('offset')??0);const items=Array.from({length:Math.min(10,23-offset)},(_,i)=>({id:'notice-'+(offset+i),user_id:uid,submission_id:wid,title:'Pesan '+(offset+i+1),message:'Pesan fiktif panjang untuk QA '.repeat(20),created_at:now,read_at:null}));return route.fulfill({contentType:'application/json',headers:{'content-range':`${offset}-${offset+items.length-1}/23`,'access-control-expose-headers':'content-range'},body:JSON.stringify(items)});});
 try{await f.page.goto(base+'/dashboard');await visible(f.page,'23 pesan');assert.equal(await f.page.locator('.compact-inbox article').count(),10);await f.page.getByRole('button',{name:'Pesan berikutnya'}).click();await visible(f.page,'Pesan 11');assert.equal(await f.page.locator('.compact-inbox article').count(),10);assert.ok(await f.page.locator('.compact-inbox').evaluate(el=>el.clientHeight<=431));}finally{await f.context.close();}
});
await test('Manual partnership inquiry form submits to protected RPC',async()=>{
 const f=await fixture();let saved=null;await f.context.route('**/rpc/send_partnership',route=>{saved=route.request().postDataJSON();return route.fulfill({contentType:'application/json',body:JSON.stringify(wid)});});
 try{await f.page.goto(base+'/kerja-sama');await f.page.getByLabel('Organisasi / merek',{exact:true}).fill('Mitra fiktif');await f.page.getByLabel('Tujuan, bentuk kolaborasi, perkiraan periode dan anggaran',{exact:true}).fill('Program edukasi seni fiktif untuk pengujian formulir saja.');await f.page.getByRole('checkbox').check();await f.page.getByRole('button',{name:'Kirim permintaan penawaran'}).click();await visible(f.page,'Permintaan diterima.');assert.equal(saved.organization,'Mitra fiktif');}finally{await f.context.close();}
});
await test('New profile, review, operations, editorial and partnership pages fit three widths',async()=>{
 const f=await fixture('admin');await f.context.route('**/rest/v1/participant_applications?**',route=>route.fulfill({contentType:'application/json',body:'[]'}));await f.context.route('**/rpc/is_bestari_admin',route=>route.fulfill({contentType:'application/json',body:'true'}));await f.context.route('**/rpc/admin_workspace',route=>route.fulfill({contentType:'application/json',body:'{"users":12,"works":7}'}));await f.context.route('**/rest/v1/published_editorial?**',route=>route.fulfill({contentType:'application/json',body:'[]'}));
 try{for(const width of [360,768,1440]){await f.page.setViewportSize({width,height:1000});for(const path of ['/dashboard/profil','/admin/peserta','/admin/kelola','/redaksi','/kerja-sama']){await f.page.goto(base+path);await f.page.locator('h1').waitFor();await f.page.waitForTimeout(100);assert.equal(await f.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,path+' overflows at '+width);}}}finally{await f.context.close();}
});
await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
