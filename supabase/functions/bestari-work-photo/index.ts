import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import jpeg from 'npm:jpeg-js@0.4.4';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const bucket = 'bestari-private-works';
Deno.serve(async (req) => {
 const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
 if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
 if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
 try {
  const url = Deno.env.get('SUPABASE_URL')!;
  const auth = req.headers.get('Authorization') ?? '';
  const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: { user }, error } = await caller.auth.getUser();
  if (error || !user || !user.email_confirmed_at || user.user_metadata?.adult_test_confirmed !== true) return reply({ error: 'Akun tester dewasa terkonfirmasi diperlukan.' }, 401);
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  if (Number(req.headers.get('Content-Length') ?? 0) > 5500000) return reply({ error: 'Maksimal 5 MB per foto.' }, 413);
  const form = await req.formData();
  const id = String(form.get('id') ?? '');
  const { data: photo } = await admin.from('work_photos').select('*').eq('id', id).eq('user_id', user.id).maybeSingle();
  if (!photo || photo.submission_id) return reply({ error: 'Foto tidak ditemukan atau sudah terikat kiriman.' }, 403);
  if (form.get('action') === 'delete') {
   // Claim the unattached row before deleting the object; finalization locks this same row.
   const { data: claimed, error: claimError } = await admin.from('work_photos').update({ verified: false, deleting: true }).eq('id', id).is('submission_id', null).select('id').maybeSingle();
   if (claimError || !claimed) return reply({ error: 'Foto sudah digunakan; muat ulang.' }, 409);
   const { error: removeError } = await admin.storage.from(bucket).remove([photo.path]);
   if (removeError) return reply({ error: 'Penghapusan file gagal. Coba lagi.' }, 503);
   await admin.from('work_photos').delete().eq('id', id).is('submission_id', null);
   return reply({ deleted: true });
  }
  if (photo.deleting || photo.verified || Date.now() - Date.parse(photo.created_at) > 3600000) return reply({ error: 'Slot sudah dipakai atau kedaluwarsa. Pilih foto lagi.' }, 409);
  const file = form.get('file');
  if (!(file instanceof File) || !file.size || file.size > 5242880) return reply({ error: 'Pilih JPG maksimal 5 MB.' }, 400);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255) return reply({ error: 'Berkas harus JPEG asli, bukan sekadar ekstensi JPG.' }, 400);
  // Decode + re-encode on the server: reject corrupt images and strip EXIF/GPS/comments.
  const decoded = jpeg.decode(bytes, { useTArray: true, maxResolutionInMP: 16, maxMemoryUsageInMB: 128, tolerantDecoding: false });
  if (decoded.width < 600 || decoded.height < 600) return reply({ error: 'Foto minimal 600 × 600 piksel untuk pilot. Gunakan sumber resolusi tinggi.' }, 400);
  const encoded = jpeg.encode({ width: decoded.width, height: decoded.height, data: decoded.data }, 90).data;
  if (encoded.length > 5242880) return reply({ error: 'Hasil pemrosesan melebihi 5 MB. Kecilkan berkas sumber.' }, 400);
  // jpeg-js may preserve EXIF supplied in rawImageData; only pixels/size are passed above.
  const { error: uploadError } = await admin.storage.from(bucket).upload(photo.path, encoded, { contentType: 'image/jpeg', upsert: false, cacheControl: '0' });
  if (uploadError) return reply({ error: 'File belum tersimpan. Hapus slot lalu coba lagi.' }, 409);
  const { data: verified, error: verifyError } = await admin.from('work_photos').update({ verified: true, width: decoded.width, height: decoded.height, bytes: encoded.length }).eq('id', id).eq('deleting', false).is('submission_id', null).select('id').maybeSingle();
  if (verifyError || !verified) {
   await admin.storage.from(bucket).remove([photo.path]);
   return reply({ error: 'Verifikasi penyimpanan gagal; pilih ulang foto.' }, 503);
  }
  return reply({ id, width: decoded.width, height: decoded.height, bytes: encoded.length });
 } catch {
  return reply({ error: 'Foto tidak dapat diproses. Gunakan JPEG valid, 600–16 juta piksel, maksimal 5 MB.' }, 400);
 }
});
