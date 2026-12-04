"use client";

import "./auth.css";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

type AuthMode = "login" | "register";

function friendlyAuthError(message: string) {
  const normalized = message.toLowerCase();
  if (normalized.includes("invalid login credentials")) return "Email atau kata sandi tidak cocok.";
  if (normalized.includes("email not confirmed")) return "Konfirmasi alamat email terlebih dahulu dari tautan yang kami kirim.";
  if (normalized.includes("user already registered")) return "Email ini sudah terdaftar. Silakan masuk.";
  if (normalized.includes("password should be at least")) return "Kata sandi minimal 8 karakter.";
  if (normalized.includes("email rate limit")) return "Terlalu banyak permintaan email. Tunggu sebentar lalu coba lagi.";
  if (normalized.includes("failed to fetch")) return "Layanan autentikasi belum dapat dijangkau. Periksa koneksi atau coba lagi.";
  return message;
}

export default function AuthForm({ initialMode, adminReturn=false }: { initialMode: AuthMode; adminReturn?: boolean }) {
  const router = useRouter();
  const destination=adminReturn?"/admin":"/dashboard";
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountType,setAccountType]=useState("adult");
  const [adultTester, setAdultTester] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [configured] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    const client = getSupabaseBrowserClient();
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (active && data.session) router.replace(destination);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      if (active && session) router.replace(destination);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router,destination]);

  const setAuthMode = useCallback((next: AuthMode) => {
    setMode(next);
    setMessage("");
    setError("");
    const params = new URLSearchParams(window.location.search);
    params.set("mode", next);
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`);
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (!configured) {
      setError("Koneksi ke backend belum dikonfigurasi pada deployment ini.");
      return;
    }
    if (password.length < 8) {
      setError("Kata sandi harus sedikitnya 8 karakter.");
      return;
    }
    if (mode === "register") {
      const cleanAlias = alias.trim();
      if (!/^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/.test(cleanAlias)) {
        setError("Alias harus 3–20 karakter: mulai dengan huruf, lalu huruf, angka, garis bawah, atau tanda hubung.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Konfirmasi kata sandi belum sama.");
        return;
      }
      if (!adultTester) {
        setError("Centang konfirmasi bahwa pemilik akun berusia 18 tahun atau lebih.");
        return;
      }
    }

    setBusy(true);
    try {
      const supabase = getSupabaseBrowserClient();
      if (mode === "login") {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        router.replace(destination);
        router.refresh();
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { alias: alias.trim(), adult_test_confirmed: true, account_type: accountType },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (signUpError) throw signUpError;
      if (data.session) {
        router.replace(destination);
        router.refresh();
        return;
      }
      setMessage("Akun dibuat. Buka email Anda dan konfirmasi alamatnya, lalu kembali untuk masuk. Jika tidak terlihat, periksa folder spam.");
      setPassword("");
      setConfirmPassword("");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Terjadi kesalahan saat memproses akun.";
      setError(friendlyAuthError(message));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <Link className="auth-back-link" href="/"><ArrowLeft size={16} /> Kembali ke Bestari Kids</Link>
      <section className="auth-layout" aria-labelledby="auth-title">
        <div className="auth-story">
          <span className="auth-brand-mark"><Sparkles size={20} /></span>
          <span className="eyebrow"><span className="eyebrow-line" /> BESTARI KIDS · RUANG BERKARYA</span>
          <h1 id="auth-title">Masuk untuk<br /><em>melanjutkan karya.</em></h1>
          <p>Daftar sebagai peserta dewasa atau sebagai orang tua/wali/guru pendamping. Peserta di bawah 18 tahun dikelola melalui akun pendamping dewasa dan wajib mendapat persetujuan admin.</p>
          <div className="auth-privacy-points">
            <div><ShieldCheck size={18} /><span><strong>Privat secara default</strong><small>Alias yang tampil; email tidak ditampilkan di profil publik.</small></span></div>
            <div><CheckCircle2 size={18} /><span><strong>Email dikonfirmasi</strong><small>Akun aktif setelah Anda membuka tautan konfirmasi.</small></span></div>
          </div>
          <div className="auth-scope-note"><strong>Privasi peserta.</strong> Identitas peserta dampingan dan surat persetujuan disimpan privat. Akun login selalu milik pendamping berusia 18 tahun ke atas.</div>
        </div>

        <div className="auth-card">
          <div className="auth-card-heading">
            <span className="small-label">AKUN BESTARI KIDS</span>
            <h2>{mode === "login" ? "Selamat datang kembali" : "Buat akun"}</h2>
            <p>{mode === "login" ? "Masuk ke ruang berkarya Anda." : "Pilih akun peserta dewasa atau pendamping peserta di bawah 18 tahun."}</p>
          </div>

          <div className="account-tabs" role="group" aria-label="Pilih masuk atau daftar">
            <button type="button" className={mode === "login" ? "active" : ""} aria-pressed={mode === "login"} onClick={() => setAuthMode("login")}>Masuk</button>
            <button type="button" className={mode === "register" ? "active" : ""} aria-pressed={mode === "register"} onClick={() => setAuthMode("register")}>Daftar</button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {mode === "register" && (
              <label className="account-field" htmlFor="auth-alias">
                <span>Alias</span>
                <input id="auth-alias" name="alias" type="text" autoComplete="nickname" autoCapitalize="none" maxLength={20} minLength={3} placeholder="contoh: seniman017" value={alias} onChange={(event) => setAlias(event.target.value)} required />
                <small>Nama samaran 3–20 karakter; bukan nama lengkap.</small>
              </label>
            )}
            <label className="account-field" htmlFor="auth-email">
              <span>Email untuk masuk dan verifikasi</span>
              <input id="auth-email" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" maxLength={254} placeholder="nama@contoh.id" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            {mode === "login" && <p><Link href="/auth/forgot">Lupa kata sandi?</Link></p>}
            <label className="account-field" htmlFor="auth-password">
              <span>Kata sandi</span>
              <span className="auth-password-input">
                <input id="auth-password" name="password" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} maxLength={128} placeholder="Minimal 8 karakter" value={password} onChange={(event) => setPassword(event.target.value)} required />
                <button type="button" className="auth-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {mode === "register" && (
              <>
                <label className="account-field" htmlFor="account-type"><span>Jalur pendaftaran</span><select id="account-type" value={accountType} onChange={e=>setAccountType(e.target.value)}><option value="adult">Peserta usia 18 tahun ke atas</option><option value="guardian">Peserta di bawah 18 tahun · akun pendamping dewasa</option></select><small>Setelah email dikonfirmasi, buka Profil & peserta dampingan untuk mengisi sekolah, kelas, dan mengunggah surat.</small></label>
                <label className="account-field" htmlFor="auth-confirm-password">
                  <span>Ulangi kata sandi</span>
                  <input id="auth-confirm-password" name="confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="Ketik ulang kata sandi" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
                </label>
                <label className="auth-consent" htmlFor="auth-adult-confirmation">
                  <input id="auth-adult-confirmation" type="checkbox" checked={adultTester} onChange={(event) => setAdultTester(event.target.checked)} />
                  <span>Saya pemilik akun berusia 18 tahun atau lebih. Jika mendampingi anak, saya bertanggung jawab atas akun ini dan akan melengkapi persetujuan orang tua/wali sah sebelum mengirim karya peserta.</span>
                </label>
              </>
            )}
            {error && <p className="account-error" role="alert">{error}</p>}
            {message && <p className="auth-success" role="status">{message}</p>}
            <button className="button button-primary auth-submit" type="submit" disabled={busy || !configured}>
              {busy ? <><LoaderCircle size={17} className="auth-spinner" /> Memproses…</> : mode === "login" ? <>Masuk ke dashboard <ArrowRight size={17} /></> : <>Buat akun <ArrowRight size={17} /></>}
            </button>
          </form>

          {!configured ? (
            <p className="auth-config-warning" role="status">Deployment belum menerima variabel koneksi backend. Form akan aktif setelah konfigurasi live selesai.</p>
          ) : (
            <p className="auth-storage-note"><ShieldCheck size={15} /> Email disimpan untuk autentikasi dan komunikasi akun. Alias/peran terpisah dari identitas peserta dampingan dan dokumen persetujuan yang disimpan privat.</p>
          )}
          <p className="auth-terms">Pemilik akun wajib berusia 18 tahun ke atas. Profil peserta di bawah 18 tahun dan surat persetujuannya harus ditinjau admin sebelum pengiriman karya.</p>
        </div>
      </section>
    </main>
  );
}
