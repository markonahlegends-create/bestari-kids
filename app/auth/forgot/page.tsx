"use client";
import "../auth.css";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
export default function ForgotPassword() {
 const [email,setEmail]=useState(""); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [error,setError]=useState("");
 async function submit(event: FormEvent) {
  event.preventDefault(); setBusy(true); setMessage(""); setError("");
  try {
   if (!isSupabaseConfigured()) throw new Error("Backend belum dikonfigurasi.");
   const { error }=await getSupabaseBrowserClient().auth.resetPasswordForEmail(email.trim(),{redirectTo:`${window.location.origin}/auth/reset`});
   if(error) throw new Error("Permintaan belum dapat diproses. Tunggu sebentar atau coba lagi nanti.");
   setMessage("Jika email terdaftar dan pengiriman tersedia, tautan pemulihan akan dikirim. Periksa inbox/spam dan buka tautan pada browser yang sama. Jangan bagikan tautannya.");
  } catch(cause) { setError(cause instanceof Error ? cause.message : "Gagal mengirim permintaan."); } finally {setBusy(false);}
 }
 return <main className="auth-page"><section className="auth-card auth-callback-card"><h1>Lupa kata sandi</h1><p>Gunakan email akun dewasa yang terdaftar.</p><form onSubmit={submit}><label className="account-field"><span>Email akun</span><input type="email" autoComplete="email" value={email} onChange={(e)=>setEmail(e.target.value)} required /></label>{error && <p role="alert" className="account-error">{error}</p>}{message && <p role="status">{message}</p>}<button className="button button-primary" disabled={busy}>{busy?"Mengirim…":"Kirim tautan pemulihan"}</button></form><p><Link href="/auth">Kembali masuk</Link></p></section></main>;
}
