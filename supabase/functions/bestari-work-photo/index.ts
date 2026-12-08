// Retired participant-upload endpoint. Existing published media remains readable.
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Content-Type':'application/json'};
Deno.serve((req)=>req.method==='OPTIONS'?new Response(null,{status:204,headers}):new Response(JSON.stringify({error:'Unggah peserta telah ditutup. Kirim bahan melalui Google Form; publikasi dan unggah gambar dilakukan admin.'}),{status:410,headers}));
