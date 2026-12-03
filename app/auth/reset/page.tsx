"use client";
import "../auth.css";
import Link from "next/link";
import { useEffect,useState,type FormEvent } from "react";
import {getSupabaseBrowserClient,isSupabaseConfigured} from "@/lib/supabase/client";
export default function ResetPassword(){
 const [ready,setReady]=useState(false);const [busy,setBusy]=useState(false);const [password,setPassword]=useState("");const [confirm,setConfirm]=useState("");const [error,setError]=useState("");const [done,setDone]=useState(false);
 useEffect(()=>{let active=true;void (async()=>{
  if(!isSupabaseConfigured()){if(active)setError("Backend belum dikonfigurasi.");return;}
  const query=new URLSearchParams(window.location.search);const hash=new URLSearchParams(window.location.hash.slice(1));
  if(query.has("error")||hash.has("error")){if(active)setError("Tautan tidak valid atau kedaluwarsa. Minta tautan baru.");return;}
  const {data,error}=await getSupabaseBrowserClient().auth.getSession();
  if(!active)return;
  if(error||!data.session)setError("Sesi pemulihan tidak tersedia. Buka tautan terbaru pada browser tempat meminta pemulihan, atau minta tautan baru.");else setReady(true);
 })();return()=>{active=false;};},[]);
 async function submit(event:FormEvent){event.preventDefault();setError("");if(password.length<8||password!==confirm){setError("Kata sandi minimal 8 karakter dan konfirmasi harus sama.");return;}setBusy(true);try{const {error}=await getSupabaseBrowserClient().auth.updateUser({password});if(error)throw new Error("Kata sandi belum diperbarui. Sesi mungkin kedaluwarsa atau kata sandi tidak memenuhi syarat.");setDone(true);setPassword("");setConfirm("");await getSupabaseBrowserClient().auth.signOut();}catch(cause){setError(cause instanceof Error?cause.message:"Gagal memperbarui kata sandi.");}finally{setBusy(false);}}
 return <main className="auth-page"><section className="auth-card auth-callback-card"><h1>Atur kata sandi baru</h1>{error&&<p role="alert" className="account-error">{error}</p>}{done?<p role="status">Kata sandi berhasil diperbarui. Silakan masuk kembali.</p>:ready?<form onSubmit={submit}><label className="account-field"><span>Kata sandi baru</span><input type="password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} required/></label><label className="account-field"><span>Konfirmasi kata sandi</span><input type="password" autoComplete="new-password" minLength={8} maxLength={128} value={confirm} onChange={e=>setConfirm(e.target.value)} required/></label><button className="button button-primary" disabled={busy}>{busy?"Menyimpan…":"Simpan kata sandi"}</button></form>:!error&&<p role="status">Memeriksa sesi…</p>}<p><Link href="/auth/forgot">Minta tautan baru</Link> · <Link href="/auth">Masuk</Link></p></section></main>;
}
