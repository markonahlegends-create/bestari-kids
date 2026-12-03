"use client";

import "../auth.css";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LoaderCircle, ShieldCheck } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [message, setMessage] = useState(configured ? "Memverifikasi alamat email dan menyiapkan sesi…" : "Konfigurasi autentikasi belum tersedia. Kembali ke formulir masuk.");
  const [failed, setFailed] = useState(!configured);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    const initialize = async () => {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const providerError = query.get("error_description") ?? hash.get("error_description");
      if (providerError) {
        await Promise.resolve();
        if (active) {
          setFailed(true);
          setMessage(providerError);
        }
        return;
      }

      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        setFailed(true);
        setMessage("Tautan konfirmasi kedaluwarsa atau tidak valid. Minta tautan baru dan coba lagi.");
      } else if (data.session) {
        router.replace("/dashboard");
      } else {
        setFailed(true);
        setMessage("Email berhasil dikonfirmasi jika tautan masih berlaku. Silakan masuk untuk melanjutkan.");
      }
    };
    void initialize();
    return () => {
      active = false;
    };
  }, [configured, router]);

  return (
    <main className="auth-page">
      <section className="auth-card auth-callback-card" aria-live="polite">
        <span className="auth-brand-mark"><ShieldCheck size={20} /></span>
        <span className="small-label">KONFIRMASI AKUN</span>
        <h1 className="auth-callback-title">{failed ? "Perlu langkah berikutnya" : "Sebentar, ya…"}</h1>
        <p className={failed ? "auth-callback-message auth-callback-message-error" : "auth-callback-message"}>{!failed && <LoaderCircle size={16} className="auth-spinner" />}{message}</p>
        {failed && <Link className="button button-primary auth-submit" href="/auth?mode=login">Ke halaman masuk</Link>}
        <p className="auth-terms">Setelah email dikonfirmasi, lengkapi profil Anda atau profil peserta dampingan.</p>
      </section>
    </main>
  );
}
