"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useState} from 'react';
import {getSupabaseBrowserClient} from '@/lib/supabase/client';
import '../dashboard.css';
export default function Profile(){const router=useRouter();const [alias,setAlias]=useState(''),[error,setError]=useState('');useEffect(()=>{void(async()=>{const c=getSupabaseBrowserClient();const {data:{user}}=await c.auth.getUser();if(!user){setError('Masuk sebagai pengelola untuk membuka akun.');return;}const r=await c.from('profiles').select('alias').eq('id',user.id).maybeSingle();if(r.error)setError('Profil belum dapat dimuat.');else setAlias(r.data?.alias??'');})();},[]);return <main className="published-page package-page"><section className="workspace-panel"><h1>Profil akun</h1><p>{alias}</p>{error&&<p role="alert">{error}</p>}<p>Unggah dan pendaftaran peserta melalui dashboard sudah ditutup. Google Form tetap menjadi pintu penerimaan bahan; hanya redaksi yang menerbitkan.</p><p><Link href="/admin">Panel admin</Link> · <Link href="/kirim-karya">Penerimaan bahan</Link> · <Link href="/auth/forgot">Atur ulang kata sandi</Link></p><button onClick={async()=>{await getSupabaseBrowserClient().auth.signOut();router.push('/');}}>Keluar</button></section></main>}
