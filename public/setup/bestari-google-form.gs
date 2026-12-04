/** Bestari Kids — run in the adult operator's Google Apps Script account.
 * No service-role key. Never put the integration secret in this source or Form.
 * Existing form is reused on rerun; retry sync is idempotent by response ID.
 */
function createBestariForm() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('BESTARI_FORM_ID')) {
    const existing = FormApp.openById(props.getProperty('BESTARI_FORM_ID'));
    console.log('Form ID: ' + existing.getId() + '\nRespond: ' + existing.getPublishedUrl() + '\nEdit: ' + existing.getEditUrl());
    return;
  }
  const form = FormApp.create('Kirim Karya — Bestari Kids');
  props.setProperty('BESTARI_FORM_ID', form.getId());
  form.setDescription('Tujuh rubrik, satu paket per respons. Pengirim adalah orang dewasa atau orang tua/wali peserta di bawah 18 tahun. Kiriman ditinjau privat, tidak otomatis terbit atau mendapat poin. Jangan kirim KTP/KK/alamat rumah/data pribadi anak. Jawaban tersimpan di Google milik pengelola dan disalin ke dashboard privat redaksi. Identitas badan pengelola dan retensi resmi masih perlu dilengkapi. Berkas visual memakai tautan Drive privat, bukan upload langsung.');
  form.setCollectEmail(false).setLimitOneResponsePerUser(false).setAllowResponseEdits(false).setPublishingSummary(false);
  form.setConfirmationMessage('Terima kasih. Kiriman diterima Google. Redaksi akan meninjau setelah sinkronisasi; bukan jaminan publikasi. Revisi dikirim sebagai respons baru dengan ID kiriman sebelumnya. Hubungi redaksi melalui email dewasa bila perlu.');
  const sheet = SpreadsheetApp.create('Bestari Kids — Respons Karya (Privat)');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, sheet.getId());
  props.setProperty('BESTARI_RESPONSE_SHEET_ID', sheet.getId());
  text(form, 'Nama kontak dewasa', true);
  form.addTextItem().setTitle('Email kontak dewasa').setRequired(true).setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addMultipleChoiceItem().setTitle('Peran pengirim').setChoiceValues(['Orang tua/wali', 'Peserta berusia 18 tahun atau lebih', 'Guru pendamping (tetap perlu verifikasi wali)']).setRequired(true);
  text(form, 'Alias publik peserta', true);
  form.addListItem().setTitle('Jenjang peserta').setChoiceValues(['TK/PAUD', 'SD sederajat', 'SMP sederajat', 'SMA sederajat']).setRequired(true);
  text(form, 'ID kiriman sebelumnya (hanya revisi)', false);
  form.addParagraphTextItem().setTitle('Persetujuan & hak karya').setHelpText('Nyatakan bahwa karya asli/berizin, dibuat peserta; sebutkan sumber/ilustrasi bila ada. Rekomendasi guru tidak menggantikan izin wali. Jangan tulis identitas resmi atau tanda tangan anak di sini.').setRequired(true);
  form.addCheckboxItem().setTitle('Konfirmasi pengirim dewasa').setChoiceValues(['Saya dewasa, berwenang mengirim dan bersedia dihubungi redaksi; wali anak akan diverifikasi terpisah sebelum publikasi.']).setRequired(true);
  const rubric = form.addMultipleChoiceItem().setTitle('Rubrik').setRequired(true);
  const specs = [
    ['Puisi','TK/PAUD–SMA; minimal 3 judul. Tema bebas. Ilustrasi sendiri, bukan dari internet.', 'Naskah seluruh puisi (beri nomor dan judul tiap puisi)', 'Daftar judul dan tautan ilustrasi sendiri (Drive privat)'],
    ['Cerpen','SD–SMA; satu judul. Tema dan panjang bebas. Sertakan ilustrasi sendiri.', 'Naskah cerpen', 'Judul dan tautan ilustrasi sendiri (Drive privat)'],
    ['Jurnalistik','SMP–SMA; satu Straight News atau Feature; maksimal 1.000 karakter termasuk spasi/baris baru. Lingkungan/kegiatan/prestasi sekolah.', 'Naskah jurnalistik (maksimal 1.000 karakter)', 'Judul, jenis berita, sumber dan tautan foto berizin (jika ada)'],
    ['Visual Art','SD–SMA; minimal 3 judul lukisan/gambar cerita/ilustrasi. Lengkapi ukuran, media dan tahun setiap karya.', 'Keterangan tiap karya: nomor, judul, ukuran, media, tahun', 'Tautan Drive privat setiap JPG asli berurutan (minimal 3 judul)'],
    ['Gambar Mewarnai','TK/PAUD; minimal 2 judul, masing-masing pasangan Before dan After.', 'Keterangan tiap judul: nomor, judul, ukuran, media, tahun', 'Tautan Drive privat JPG: 1 Before, 1 After, 2 Before, 2 After (dan seterusnya)'],
    ['Komik','SMP–SMA; satu judul; Konvensional A4 atau Carousel. 1–15 halaman JPG berurutan, panel bebas, sumber 300 dpi; tanpa SARA.', 'Judul, tahun, format komik dan jumlah halaman (1–15)', 'Tautan Drive privat seluruh JPG sesuai nomor halaman'],
    ['Poster','SD–SMA; 1–3 judul, ukuran, media, tahun; satu JPG per judul, sumber 300 dpi, tanpa SARA.', 'Keterangan 1–3 poster: nomor, judul, ukuran, media, tahun', 'Tautan Drive privat JPG asli setiap poster berurutan']
  ];
  const choices = [];
  specs.forEach(function(s) {
    const page = form.addPageBreakItem().setTitle(s[0]).setHelpText(s[1]);
    choices.push(rubric.createChoice(s[0], page));
    // Navigation belongs to the section preceding this break: each rubric submits,
    // rather than spilling into the next rubric. Reset the first break below.
    page.setGoToPage(FormApp.PageNavigationType.SUBMIT);
    const body = form.addParagraphTextItem().setTitle(s[0] + ' — ' + s[2]).setRequired(true);
    if (s[0] === 'Jurnalistik') body.setValidation(FormApp.createParagraphTextValidation().requireTextLengthLessThanOrEqualTo(1000).build());
    form.addParagraphTextItem().setTitle(s[0] + ' — ' + s[3]).setHelpText('Untuk berkas, gunakan Google Drive/Docs. Bagikan hanya kepada alvarendrakusumah1804@gmail.com sebagai Viewer, bukan publik. Jangan sertakan data pribadi anak.').setRequired(true);
    form.addParagraphTextItem().setTitle(s[0] + ' — Catatan tambahan untuk redaksi').setRequired(false);
  });
  rubric.setChoices(choices);
  // Final page break sets navigation for the last rubric. All paths submit.
  form.addPageBreakItem().setTitle('Selesai').setGoToPage(FormApp.PageNavigationType.SUBMIT);
  console.log('Form ID: ' + form.getId() + '\nRespond: ' + form.getPublishedUrl() + '\nEdit: ' + form.getEditUrl() + '\nPrivate sheet: ' + sheet.getUrl());
  console.log('Periksa navigasi dengan Preview untuk ketujuh rubrik sebelum membuka pengiriman.');
}
function text(form,title,required) { return form.addTextItem().setTitle(title).setRequired(required); }
function installBestariTrigger() {
  const p = PropertiesService.getScriptProperties();
  ['BESTARI_FORM_ID','BESTARI_SHARED_SECRET','BESTARI_SUPABASE_URL','BESTARI_PUBLISHABLE_KEY'].forEach(function(k){if(!p.getProperty(k)) throw new Error('Isi Script Property: '+k);});
  ScriptApp.getProjectTriggers().forEach(function(t){if(['onBestariFormSubmit','retryBestariSync'].indexOf(t.getHandlerFunction())>=0) ScriptApp.deleteTrigger(t);});
  ScriptApp.newTrigger('onBestariFormSubmit').forForm(FormApp.openById(p.getProperty('BESTARI_FORM_ID'))).onFormSubmit().create();
  ScriptApp.newTrigger('retryBestariSync').timeBased().everyHours(1).create();
  console.log('Trigger installed. Submit one test response and verify the admin inbox.');
}
function onBestariFormSubmit(e) {
  if(!e || !e.response) throw new Error('Jangan jalankan handler langsung. Kirim respons dari Form atau jalankan retryBestariSync.');
  sendBestariResponse(e.response);
}
function sendBestariResponse(response) {
  const p = PropertiesService.getScriptProperties();
  const answers = {};
  response.getItemResponses().forEach(function(a){answers[a.getItem().getTitle()] = a.getResponse();});
  const consent = answers['Konfirmasi pengirim dewasa'];
  const payload = {
    rubric:answers['Rubrik'], alias:answers['Alias publik peserta'],
    adult_consent: Array.isArray(consent) && consent.length>0 ? 'true':'false',
    submitted_at:response.getTimestamp().toISOString(), answers:answers
  };
  const base = p.getProperty('BESTARI_SUPABASE_URL');
  if(base !== 'https://brgxbnpndnlsenfesliy.supabase.co') throw new Error('Gunakan proyek khusus Bestari Kids.');
  const r = UrlFetchApp.fetch(base+'/rest/v1/rpc/receive_google_form', {
    method:'post',contentType:'application/json',muteHttpExceptions:true,
    headers:{apikey:p.getProperty('BESTARI_PUBLISHABLE_KEY')},
    payload:JSON.stringify({shared_secret:p.getProperty('BESTARI_SHARED_SECRET'),form_id:p.getProperty('BESTARI_FORM_ID'),response_id:response.getId(),payload:payload})
  });
  if(r.getResponseCode()<200 || r.getResponseCode()>=300) {
    // No answers or secret in logs. Google retains the original response for retry.
    throw new Error('Bestari sync HTTP '+r.getResponseCode()+'; periksa konfigurasi dan jalankan retryBestariSync.');
  }
}
function retryBestariSync() {
  const lock=LockService.getScriptLock(); if(!lock.tryLock(1000)) return;
  try {
    const p=PropertiesService.getScriptProperties();
    const form=FormApp.openById(p.getProperty('BESTARI_FORM_ID'));
    const since=p.getProperty('BESTARI_SYNC_SINCE');
    const responses=since?form.getResponses(new Date(since)):form.getResponses();
    // Bound execution time. Completed batches advance the cursor; duplicates are safe.
    const batch=responses.slice(0,25);
    batch.forEach(sendBestariResponse);
    if(batch.length) p.setProperty('BESTARI_SYNC_SINCE',new Date(batch[batch.length-1].getTimestamp().getTime()+1).toISOString());
    console.log('Batch synchronized: '+batch.length+'. Run again for remaining backlog.');
  } finally {lock.releaseLock();}
}
