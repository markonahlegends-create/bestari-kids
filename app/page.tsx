"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Check,
  CircleHelp,
  Eye,
  Heart,
  Leaf,
  LockKeyhole,
  Menu,
  PenLine,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Upload,
  UsersRound,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";

type Artwork = {
  id: string;
  title: string;
  creator: string;
  category: string;
  variant: "sawah" | "motif" | "senja" | "tari";
  likes: number;
  tag: string;
};

type AccountMode = "login" | "register";
type DemoAccount = { alias: string; password: string };
type DemoAccountAction = (alias: string, password: string) => string | null;

const artworks: Artwork[] = [
  {
    id: "024",
    title: "Rumah di ujung sawah",
    creator: "Karya #024",
    category: "Seni rupa",
    variant: "sawah",
    likes: 28,
    tag: "Pilihan kurator",
  },
  {
    id: "031",
    title: "Pola pagi",
    creator: "Karya #031",
    category: "Kriya & budaya",
    variant: "motif",
    likes: 19,
    tag: "Cerita budaya",
  },
  {
    id: "045",
    title: "Langit yang bercerita",
    creator: "Karya #045",
    category: "Seni rupa",
    variant: "senja",
    likes: 24,
    tag: "Warna pilihan",
  },
  {
    id: "052",
    title: "Tari dalam warna",
    creator: "Karya #052",
    category: "Seni pertunjukan",
    variant: "tari",
    likes: 16,
    tag: "Eksplorasi gerak",
  },
];

type Rubric = {
  title: string;
  category: string;
  description: string;
  managedBy: "Redaksi" | "Peserta";
};

const rubrics: Rubric[] = [
  { title: "Kabar Kreatif", category: "Berita redaksi", description: "Kabar kreatif yang dikelola redaksi.", managedBy: "Redaksi" },
  { title: "Puisi", category: "Karya tulis", description: "TK/PAUD, SD, SMP, dan SMA sederajat · minimal 3 judul per kiriman.", managedBy: "Peserta" },
  { title: "Cerpen", category: "Karya tulis", description: "SD, SMP, dan SMA sederajat · 1 judul per kiriman.", managedBy: "Peserta" },
  { title: "Jurnalistik", category: "Karya tulis", description: "Rubrik jurnalistik peserta; tata cara pengiriman menyusul.", managedBy: "Peserta" },
  { title: "Visual Art", category: "Seni visual", description: "Rubrik untuk lukisan, gambar cerita, dan ilustrasi.", managedBy: "Peserta" },
  { title: "Gambar Mewarnai", category: "Seni visual", description: "Rubrik karya mewarnai; detail format kiriman menyusul.", managedBy: "Peserta" },
  { title: "Komik", category: "Seni visual", description: "Rubrik komik; ketentuan format kiriman menyusul.", managedBy: "Peserta" },
  { title: "Poster", category: "Seni visual", description: "Rubrik poster; ketentuan format dan isi menyusul.", managedBy: "Peserta" },
  { title: "Prestasi", category: "Berita redaksi", description: "Berita prestasi anak yang dikelola redaksi.", managedBy: "Redaksi" },
  { title: "Info Lomba", category: "Informasi redaksi", description: "Informasi lomba anak-anak yang dikelola redaksi.", managedBy: "Redaksi" },
];

const videoRubrics = ["Pembacaan Puisi", "Pidato", "Solo Vokal", "Gitar Akustik", "Monolog"];

const demoLeaderboard = [
  { alias: "Seniman #017", approvedWorks: 6, points: 92, marker: "B" },
  { alias: "Seniman #024", approvedWorks: 5, points: 65, marker: "A" },
  { alias: "Seniman #031", approvedWorks: 4, points: 54, marker: "C" },
  { alias: "Seniman #045", approvedWorks: 3, points: 42, marker: "D" },
];

const ledger = [
  { date: "Season demo", label: "5 karya disetujui (maks. 3 per bulan)", source: "Karya", points: "+50", tone: "green" },
  { date: "Season demo", label: "50 apresiasi valid diterima", source: "Interaksi", points: "+5", tone: "gold" },
  { date: "Season demo", label: "50 komentar bermakna lolos moderasi", source: "Interaksi", points: "+10", tone: "blue" },
];

function Wordmark({ light = false }: { light?: boolean }) {
  return (
    <a className={`wordmark${light ? " wordmark-light" : ""}`} href="#beranda" aria-label="Bestari Kids, ke beranda">
      <span className="brand-seal" aria-hidden="true">
        <span />
        <span />
        <span />
        <i />
      </span>
      <span className="wordmark-copy">
        <strong>bestari<span>kids</span></strong>
        <small>RUANG APRESIASI</small>
      </span>
    </a>
  );
}

function ArtworkVisual({ artwork, compact = false }: { artwork: Artwork; compact?: boolean }) {
  const instanceId = useId().replace(/:/g, "");
  const id = `art-${artwork.id}-${instanceId}`;
  return (
    <div className={`artwork-visual art-${artwork.variant}${compact ? " artwork-visual-compact" : ""}`}>
      <svg viewBox="0 0 500 360" role="img" aria-label={`Ilustrasi contoh: ${artwork.title}`} xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff9ed" />
            <stop offset="1" stopColor="#eddfca" />
          </linearGradient>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={artwork.variant === "senja" ? "#e6ab72" : "#dbe5df"} />
            <stop offset="1" stopColor="#f8e6c4" />
          </linearGradient>
          <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        <rect width="500" height="360" rx="26" fill={`url(#${id}-paper)`} />
        {artwork.variant === "sawah" && (
          <>
            <rect x="30" y="28" width="440" height="300" rx="18" fill={`url(#${id}-sky)`} />
            <circle cx="372" cy="91" r="34" fill="#e7ad4b" opacity=".92" />
            <ellipse cx="368" cy="105" rx="53" ry="47" fill="#e7ad4b" opacity=".22" filter={`url(#${id}-soft)`} />
            <path d="M30 199 Q104 119 173 199 Q245 105 317 200 Q377 145 470 196 V328 H30Z" fill="#75907b" />
            <path d="M30 228 Q133 167 225 227 Q344 173 470 222 V328 H30Z" fill="#b0ad79" />
            <path d="M30 269 Q150 225 265 270 Q370 226 470 260 V328 H30Z" fill="#547d60" />
            <path d="M30 297 Q150 269 263 300 Q365 269 470 294 V328 H30Z" fill="#d2a658" />
            <path d="M90 234 L90 167 L141 134 L192 167 L192 247Z" fill="#b85d42" />
            <path d="M79 171 L141 124 L203 171Z" fill="#704a3c" />
            <rect x="111" y="187" width="23" height="31" rx="3" fill="#f8e4b8" />
            <rect x="151" y="185" width="22" height="62" fill="#7d4537" />
            <path d="M63 245 Q114 225 168 248 M244 270 Q331 240 416 266" fill="none" stroke="#f4d990" strokeWidth="4" opacity=".8" />
          </>
        )}
        {artwork.variant === "motif" && (
          <>
            <rect x="32" y="28" width="436" height="304" rx="18" fill="#f0dfc8" />
            <path d="M250 42 L435 180 L250 318 L65 180Z" fill="#c86545" />
            <path d="M250 70 L397 180 L250 290 L103 180Z" fill="#f3c45e" />
            <path d="M250 98 L359 180 L250 262 L141 180Z" fill="#496882" />
            <path d="M250 123 L326 180 L250 237 L174 180Z" fill="#65835c" />
            <circle cx="250" cy="180" r="29" fill="#fbf7f0" />
            <path d="M250 151 V104 M250 256 V209 M221 180 H175 M325 180 H279 M230 160 L197 127 M303 233 L270 200 M270 160 L303 127 M197 233 L230 200" stroke="#fbf7f0" strokeWidth="6" strokeLinecap="round" />
            <circle cx="250" cy="180" r="11" fill="#b95037" />
          </>
        )}
        {artwork.variant === "senja" && (
          <>
            <rect x="30" y="28" width="440" height="304" rx="18" fill={`url(#${id}-sky)`} />
            <circle cx="252" cy="146" r="59" fill="#d4774e" opacity=".92" />
            <circle cx="252" cy="146" r="82" fill="#d4774e" opacity=".14" filter={`url(#${id}-soft)`} />
            <path d="M30 219 Q95 174 158 216 Q232 145 306 216 Q378 167 470 210 V328 H30Z" fill="#6d7c70" />
            <path d="M30 244 Q106 199 190 250 Q282 196 364 242 Q416 216 470 239 V328 H30Z" fill="#9c7657" />
            <path d="M30 276 Q117 245 204 275 Q314 240 405 276 Q440 263 470 270 V328 H30Z" fill="#364f59" />
            <path d="M91 288 Q162 269 222 292 M291 279 Q361 255 425 279" stroke="#f1d18d" strokeWidth="5" strokeLinecap="round" opacity=".75" />
            <path d="M144 198 C162 173 178 175 195 198 M322 197 C337 177 352 178 367 197" fill="none" stroke="#556b68" strokeWidth="5" strokeLinecap="round" />
          </>
        )}
        {artwork.variant === "tari" && (
          <>
            <rect x="30" y="28" width="440" height="304" rx="18" fill="#dce5de" />
            <circle cx="250" cy="177" r="114" fill="#f2d79e" />
            <circle cx="250" cy="177" r="86" fill="#e9b86a" />
            <path d="M99 83 Q153 29 200 72 M302 69 Q362 28 408 88" fill="none" stroke="#b75d44" strokeWidth="12" strokeLinecap="round" />
            <circle cx="247" cy="112" r="22" fill="#6d4b40" />
            <path d="M244 137 Q209 161 223 203 L198 268 Q244 286 286 268 L267 207 Q287 174 259 143Z" fill="#b85a42" />
            <path d="M240 151 Q187 129 163 102 M259 154 Q309 122 339 96" fill="none" stroke="#6d4b40" strokeWidth="12" strokeLinecap="round" />
            <path d="M223 195 Q188 235 168 238 M265 199 Q305 229 339 227" fill="none" stroke="#6d4b40" strokeWidth="11" strokeLinecap="round" />
            <path d="M107 292 Q142 273 176 293 M327 294 Q364 271 405 294" fill="none" stroke="#68836d" strokeWidth="7" strokeLinecap="round" />
            <circle cx="134" cy="91" r="8" fill="#e7a83a" />
            <circle cx="370" cy="119" r="7" fill="#e7a83a" />
            <circle cx="360" cy="261" r="6" fill="#b85a42" />
          </>
        )}
      </svg>
      <span className="art-grain" aria-hidden="true" />
    </div>
  );
}

function Modal({
  kind,
  onClose,
  currentAlias,
  initialAccountMode,
  onSignIn,
  onRegister,
  onSignOut,
}: {
  kind: "account" | "upload" | "about";
  onClose: () => void;
  currentAlias: string | null;
  initialAccountMode: AccountMode;
  onSignIn: DemoAccountAction;
  onRegister: DemoAccountAction;
  onSignOut: () => void;
}) {
  const [accountMode, setAccountMode] = useState<AccountMode>(initialAccountMode);
  const [alias, setAlias] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountError, setAccountError] = useState("");
  const copy = kind === "upload" ? {
    eyebrow: "Kirim karya",
    title: "Ruang unggah sedang disiapkan",
    description:
      "Dalam versi uji coba ini, karya di galeri hanya ilustrasi fiktif. Fitur unggah baru dibuka setelah alur izin, moderasi, dan perlindungan anak siap.",
    icon: <Upload size={22} />,
    steps: ["Pendamping membantu memeriksa izin", "Karya masuk antrean moderasi", "Kurator memberi umpan balik"],
    note: "Silakan uji navigasi dan dashboard; belum ada berkas yang diunggah atau disimpan.",
  } : kind === "about" ? {
    eyebrow: "Tentang Bestari Kids",
    title: "Tempat karya dirayakan, proses dihargai",
    description:
      "Bestari Kids dirancang sebagai ruang apresiasi seni dan budaya bagi peserta didik TK/PAUD hingga SMA serta mahasiswa. Akses anak mengikuti gate usia, persetujuan wali, dan kurasi yang membangun.",
    icon: <Sparkles size={22} />,
    steps: ["Apresiasi proses, bukan popularitas", "Poin transparan dan terbatas", "Privasi anak sebagai pengaturan awal"],
    note: "Saat ini yang tersedia adalah purwarupa untuk ditinjau. Data dan karya pada layar sepenuhnya fiktif.",
  } : null;

  const dialogRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(focusableSelector));
    const closeButton = dialog.querySelector<HTMLElement>("[data-dialog-close]");
    (closeButton ?? dialog).focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const items = focusable();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    dialog.addEventListener("keydown", onKeyDown);
    return () => {
      dialog.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [onClose]);

  const fillDemoAccount = () => {
    setAccountMode("login");
    setAlias("seniman017");
    setPassword("demo017!");
    setAccountError("");
  };

  const chooseAccountMode = (mode: AccountMode) => {
    setAccountMode(mode);
    setAlias("");
    setPassword("");
    setConfirmPassword("");
    setAccountError("");
  };

  const leaveDemoSession = () => {
    onSignOut();
    setAlias("");
    setPassword("");
    setConfirmPassword("");
    setAccountError("");
  };

  const submitAccount = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAccountError("");
    const cleanAlias = alias.trim();
    if (!/^[a-zA-Z][a-zA-Z0-9_-]{2,19}$/.test(cleanAlias)) {
      setAccountError("Gunakan alias demo 3–20 karakter: huruf, angka, garis bawah, atau tanda hubung. Jangan masukkan nama, email, atau nomor HP.");
      return;
    }
    if (password.length < 8) {
      setAccountError("Kata sandi demo harus minimal 8 karakter. Gunakan kata sandi fiktif, bukan kata sandi pribadi.");
      return;
    }
    if (accountMode === "register" && password !== confirmPassword) {
      setAccountError("Kedua kata sandi demo belum sama.");
      return;
    }

    const error = accountMode === "login" ? onSignIn(cleanAlias, password) : onRegister(cleanAlias, password);
    if (error) setAccountError(error);
  };

  return (
    <div className="modal-backdrop">
      <section ref={dialogRef} className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title" aria-describedby="modal-description" tabIndex={-1}>
        <button className="icon-button modal-close" data-dialog-close type="button" onClick={onClose} aria-label="Tutup dialog">
          <X size={19} />
        </button>
        {kind === "account" ? (
          <>
            <div className="modal-icon"><UsersRound size={22} /></div>
            <span className="eyebrow">SIMULASI AKUN · DEMO SAJA</span>
            <h2 id="modal-title">Masuk atau daftar demo</h2>
            <p id="modal-description">Form untuk mencoba alur masuk dan pendaftaran. Tidak ada server atau akun sungguhan di baliknya.</p>

            {currentAlias && (
              <div className="account-session" role="status">
                <span className="account-session-icon"><Check size={15} /></span>
                <div><strong>Sesi demo aktif</strong><small>Masuk sebagai {currentAlias}. Sesi hanya ada di halaman ini.</small></div>
                <button type="button" onClick={leaveDemoSession}>Keluar</button>
              </div>
            )}

            <div className="account-tabs" role="group" aria-label="Pilih alur akun demo">
              <button type="button" className={accountMode === "login" ? "active" : ""} aria-pressed={accountMode === "login"} onClick={() => chooseAccountMode("login")}>Masuk</button>
              <button type="button" className={accountMode === "register" ? "active" : ""} aria-pressed={accountMode === "register"} onClick={() => chooseAccountMode("register")}>Daftar</button>
            </div>

            <form className="account-form" onSubmit={submitAccount} noValidate>
              <label className="account-field" htmlFor="demo-alias">
                <span>Alias demo</span>
                <input id="demo-alias" name="demo-alias" type="text" inputMode="text" autoComplete="off" autoCapitalize="none" maxLength={20} minLength={3} placeholder="contoh: seniman017" value={alias} onChange={(event) => setAlias(event.target.value)} required />
                <small>Gunakan nama samaran; bukan nama lengkap, email, atau nomor HP.</small>
              </label>
              <label className="account-field" htmlFor="demo-password">
                <span>Kata sandi demo</span>
                <input id="demo-password" name="demo-password" type="password" autoComplete="off" minLength={8} maxLength={128} placeholder="Khusus untuk simulasi" value={password} onChange={(event) => setPassword(event.target.value)} required />
                <small>Jangan gunakan kata sandi asli atau yang dipakai di layanan lain.</small>
              </label>
              {accountMode === "register" && (
                <label className="account-field" htmlFor="demo-password-confirm">
                  <span>Ulangi kata sandi demo</span>
                  <input id="demo-password-confirm" name="demo-password-confirm" type="password" autoComplete="off" minLength={8} maxLength={128} placeholder="Ketik ulang kata sandi demo" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required />
                </label>
              )}
              {accountError && <p className="account-error" role="alert">{accountError}</p>}
              <button className="button button-primary button-wide" type="submit">{accountMode === "login" ? "Masuk ke demo" : "Buat akun demo"} <ArrowRight size={17} /></button>
            </form>

            {accountMode === "login" && (
              <div className="account-demo-access">
                <div><strong>Akun contoh siap dicoba</strong><small>Alias: seniman017 · Sandi: demo017!</small></div>
                <button className="button button-outline" type="button" onClick={fillDemoAccount}>Isi contoh</button>
              </div>
            )}
            <div className="account-safety-note"><ShieldCheck size={16} /><span>Semua isian hanya diproses di memori tab; tidak dikirim ke server atau disimpan ke database/penyimpanan browser, dan hilang saat halaman dimuat ulang. Jangan masukkan data pelajar atau kredensial pribadi.</span></div>
          </>
        ) : (
          <>
            <div className="modal-icon">{copy?.icon}</div>
            <span className="eyebrow">{copy?.eyebrow}</span>
            <h2 id="modal-title">{copy?.title}</h2>
            <p id="modal-description">{copy?.description}</p>
            <ol className="modal-steps">
              {copy?.steps.map((step, index) => (
                <li key={step}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {step}
                </li>
              ))}
            </ol>
            <div className="modal-note"><ShieldCheck size={17} /> <span>{copy?.note}</span></div>
            <button className="button button-primary button-wide" type="button" onClick={onClose}>
              Mengerti <ArrowRight size={17} />
            </button>
          </>
        )}
      </section>
    </div>
  );
}

export default function Home() {
  const [modal, setModal] = useState<"account" | "upload" | "about" | null>(null);
  const [initialAccountMode, setInitialAccountMode] = useState<AccountMode>("login");
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([{ alias: "seniman017", password: "demo017!" }]);
  const [sessionAlias, setSessionAlias] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [pointsTab, setPointsTab] = useState<"summary" | "history">("summary");
  const [likes, setLikes] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState("");

  const closeModal = useCallback(() => setModal(null), []);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3500);
  };

  const openDashboard = () => {
    setPointsTab("summary");
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    document.getElementById("dashboard-demo")?.scrollIntoView({ behavior, block: "center" });
  };

  const openAccount = (mode: AccountMode) => {
    setInitialAccountMode(mode);
    setModal("account");
    setMobileMenu(false);
  };

  const signInDemo: DemoAccountAction = (alias, password) => {
    const account = demoAccounts.find((item) => item.alias.toLowerCase() === alias.toLowerCase() && item.password === password);
    if (!account) return "Alias atau kata sandi demo tidak cocok. Coba akun contoh atau buat akun demo baru.";
    setSessionAlias(account.alias);
    setModal(null);
    window.setTimeout(openDashboard, 80);
    notify(`Sesi demo aktif sebagai ${account.alias}; belum tersimpan.`);
    return null;
  };

  const registerDemo: DemoAccountAction = (alias, password) => {
    if (demoAccounts.some((item) => item.alias.toLowerCase() === alias.toLowerCase())) {
      return "Alias itu sudah dipakai di sesi demo ini. Coba alias lain atau masuk dengan akun tersebut.";
    }
    setDemoAccounts((current) => [...current, { alias, password }]);
    setSessionAlias(alias);
    setModal(null);
    window.setTimeout(openDashboard, 80);
    notify(`Akun demo ${alias} dibuat untuk sesi ini saja; data tidak tersimpan.`);
    return null;
  };

  const signOutDemo = () => {
    setSessionAlias(null);
    notify("Sesi demo ditutup. Tidak ada akun atau data yang disimpan.");
  };

  const addLike = (id: string) => {
    setLikes((current) => ({ ...current, [id]: !current[id] }));
    setToast("Apresiasi demo hanya berubah sementara di tampilan ini; tidak dikirim atau disimpan.");
    window.setTimeout(() => setToast(""), 3000);
  };

  const closeMenu = () => setMobileMenu(false);
  const dashboardAlias = sessionAlias ?? "Seniman #024";
  const dashboardInitial = dashboardAlias.charAt(0).toUpperCase();

  return (
    <div id="beranda">
      <a className="skip-link" href="#main-content">Lewati ke konten utama</a>
      <div className="demo-strip">
        <span className="demo-dot" />
        PURWARUPA UJI COBA <span className="demo-strip-separator">·</span> SEMUA PROFIL & KARYA DI SINI FIKTIF
        <a href="#catatan-demo">Lihat catatan keamanan <ArrowUpRight size={13} /></a>
      </div>

      <header className="site-header">
        <div className="nav-shell">
          <Wordmark />
          <button className="icon-button menu-toggle" type="button" aria-controls="main-navigation" aria-label={mobileMenu ? "Tutup menu" : "Buka menu"} aria-expanded={mobileMenu} onClick={() => setMobileMenu((open) => !open)}>
            {mobileMenu ? <X size={21} /> : <Menu size={21} />}
          </button>
          <nav id="main-navigation" className={`main-nav${mobileMenu ? " is-open" : ""}`} aria-label="Navigasi utama">
            <a href="#galeri" onClick={closeMenu}>Jelajahi</a>
            <a href="#rubrik" onClick={closeMenu}>Rubrik</a>
            <a href="#papan-peserta" onClick={closeMenu}>Papan demo</a>
            <a href="#panduan" onClick={closeMenu}>Panduan karya</a>
            <a href="#poin" onClick={closeMenu}>Poin & apresiasi</a>
            <a href="#cara-kerja" onClick={closeMenu}>Cara kerja</a>
          </nav>
          <div className="nav-actions">
            <button className="button button-quiet nav-login" type="button" onClick={() => openAccount("login")}>Masuk</button>
            <button className="button button-primary nav-join" type="button" onClick={() => openAccount("register")}>
              Daftar <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
      <section className="hero section-wrap" id="hero-content">
        <div className="hero-copy">
          <div className="eyebrow hero-eyebrow"><span className="eyebrow-line" /> BERKARYA DAN BERSENANG-SENANG</div>
          <h1>Karya kecil,<br /><em>cerita besar.</em></h1>
          <p className="hero-lede">Apresiasi untuk imajinasi, budaya, dan keberanian pelajar berkarya. Setiap proses punya tempat untuk dirayakan.</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#galeri">Jelajahi karya <ArrowDown size={17} /></a>
            <button className="button button-outline" type="button" onClick={openDashboard}>Lihat dashboard contoh <BarChart3 size={17} /></button>
          </div>
          <div className="hero-proof">
            <div className="proof-icon"><ShieldCheck size={19} /></div>
            <p><strong>Ruang yang aman dan suportif</strong><span>Kurasi sebelum tayang · pendampingan orang dewasa</span></p>
          </div>
        </div>
        <div className="hero-art-wrap">
          <div className="hero-art-frame">
            <ArtworkVisual artwork={artworks[0]} />
            <div className="hero-art-caption">
              <div><span className="caption-kicker">KARYA CONTOH · SENI RUPA</span><strong>Rumah di ujung sawah</strong><span>oleh Karya #024</span></div>
              <span className="caption-star"><Sparkles size={18} /></span>
            </div>
          </div>
          <div className="floating-note note-award"><span><Star size={15} fill="currentColor" /></span><div><strong>3 karya terpilih</strong><small>setiap bulan</small></div></div>
          <div className="floating-note note-points"><span><Leaf size={16} /></span><div><strong>Poin transparan</strong><small>progres, bukan tekanan</small></div></div>
          <div className="hero-sun" aria-hidden="true" />
        </div>
      </section>

      <section className="promise-bar section-wrap" aria-label="Prinsip Bestari Kids">
        <div><span className="promise-number">01</span><span>Papan demo, progres bukan hadiah</span></div>
        <div><span className="promise-number">02</span><span>Umpan balik yang membangun</span></div>
        <div><span className="promise-number">03</span><span>Privasi anak sejak awal</span></div>
      </section>

      <section className="gallery-section section-wrap" id="galeri">
        <div className="section-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> GALERI PILIHAN</span>
            <h2>Ruang pamer <em>karya.</em></h2>
            <p>Ide, warna, dan cerita dari para seniman muda. Semua nama dan karya pada demo ini bersifat fiktif.</p>
          </div>
          <button className="text-link" type="button" onClick={() => setModal("about")}>Tentang galeri <ArrowUpRight size={16} /></button>
        </div>
        <div className="gallery-grid">
          {artworks.map((artwork, index) => (
            <article className={`art-card art-card-${index + 1}`} key={artwork.id}>
              <div className="art-card-image">
                <ArtworkVisual artwork={artwork} />
                <span className="art-tag"><Sparkles size={12} /> {artwork.tag}</span>
                <button className={`like-button${likes[artwork.id] ? " is-liked" : ""}`} type="button" onClick={() => addLike(artwork.id)} aria-pressed={Boolean(likes[artwork.id])} aria-label={`Apresiasi untuk ${artwork.title}, ${artwork.likes + (likes[artwork.id] ? 1 : 0)} total`}>
                  <Heart size={16} fill={likes[artwork.id] ? "currentColor" : "none"} aria-hidden="true" />
                  <span>{artwork.likes + (likes[artwork.id] ? 1 : 0)}</span>
                </button>
              </div>
              <div className="art-card-meta">
                <div><span className="art-category">{artwork.category}</span><h3>{artwork.title}</h3><p>{artwork.creator} <span>·</span> Data demo</p></div>
                <button className="circle-arrow" type="button" onClick={() => setModal("about")} aria-label={`Tentang karya ${artwork.title}`}><ArrowUpRight size={17} /></button>
              </div>
            </article>
          ))}
        </div>
        <div className="gallery-footer-note"><span className="tiny-leaf"><Leaf size={15} /></span><span>Apresiasi diberikan dengan tulus. Jumlah suka tidak menentukan karya pemenang.</span></div>
      </section>

      <section className="rubric-section section-wrap" id="rubrik" aria-labelledby="rubric-title">
        <div className="section-heading rubric-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> REDAKSI & RUBRIK KARYA</span>
            <h2 id="rubric-title">Banyak cara untuk <em>bercerita.</em></h2>
            <p>Berita dikelola redaksi; karya peserta masuk kurasi. Rubrik ini adalah rancangan—demo belum menerima kiriman.</p>
          </div>
        </div>
        <div className="rubric-grid">
          {rubrics.map((rubric, index) => (
            <article className="rubric-card" key={rubric.title}>
              <div className="rubric-card-top"><span className="rubric-index">{String(index + 1).padStart(2, "0")}</span><span className={`rubric-owner ${rubric.managedBy === "Redaksi" ? "rubric-owner-editorial" : "rubric-owner-student"}`}>{rubric.managedBy}</span></div>
              <span className="rubric-category">{rubric.category}</span>
              <h3>{rubric.title}</h3>
              <p>{rubric.description}</p>
            </article>
          ))}
        </div>
        <div className="video-rubric-panel" aria-labelledby="video-rubric-title">
          <div className="podium-header">
            <div><span className="small-label">RUBRIK BERIKUTNYA</span><h3 id="video-rubric-title">Panggung video</h3></div>
            <span className="season-chip">DIRANCANG · BELUM AKTIF</span>
          </div>
          <ul className="video-rubric-list">
            {videoRubrics.map((rubric, index) => <li key={rubric}><span>{index + 11}</span>{rubric}</li>)}
          </ul>
          <p>Format video baru dibuka setelah alur izin, hak cipta, moderasi, dan keamanan berkas disiapkan.</p>
        </div>
      </section>

      <section className="points-section" id="poin">
        <div className="points-layout section-wrap">
          <div className="points-intro">
            <span className="eyebrow eyebrow-light"><span className="eyebrow-line" /> DASHBOARD SENIMAN MUDA</span>
            <h2>Setiap langkah<br /><em>terlihat.</em></h2>
            <p>Papan progres contoh dapat dilihat umum dengan alias dan angka fiktif. Poin atau urutan tidak menentukan hadiah; tiga karya terbaik bulanan tetap dipilih juri.</p>
            <ul className="point-benefits">
              <li><span><Check size={14} /></span>Riwayat poin terbuka dan mudah dipahami</li>
              <li><span><Check size={14} /></span>Poin karya lebih penting daripada popularitas</li>
              <li><span><Check size={14} /></span>Interaksi dibatasi dan dimoderasi</li>
            </ul>
            <button className="button button-light" type="button" onClick={openDashboard}>Coba dashboard demo <ArrowRight size={16} /></button>
          </div>

          <section className="dashboard-card" id="dashboard-demo" aria-labelledby="dashboard-title">
            <div className="dashboard-topline">
              <div className="dashboard-person">
                <div className="avatar avatar-demo">{dashboardInitial}</div>
                <div><span className="small-label">{sessionAlias ? "SESI DEMO AKTIF" : "DASHBOARD CONTOH"}</span><h3 id="dashboard-title">Halo, {dashboardAlias} <span className="verified"><BadgeCheck size={14} /></span></h3></div>
              </div>
              <span className="demo-account-pill"><span /> akun fiktif</span>
            </div>
            <div className="dashboard-progress">
              <div className="progress-head"><div><span className="small-label">PROGRES POIN SEASON DEMO</span><p><strong>65</strong><span> / 100</span></p></div><div className="level-badge"><Sparkles size={14} /> Tunas</div></div>
              <div className="progress-track" role="progressbar" aria-label="Progres poin season demo" aria-valuenow={65} aria-valuemin={0} aria-valuemax={100} aria-valuetext="65 poin dari milestone 100 yang masih diusulkan; bukan syarat hadiah bulanan"><span style={{ width: "65%" }} /></div>
              <div className="progress-foot"><span>100 poin adalah milestone usulan</span><span>Bukan syarat hadiah</span></div>
            </div>
            <div className="dashboard-tabs" role="group" aria-label="Tampilan poin dashboard">
              <button className={pointsTab === "summary" ? "active" : ""} aria-pressed={pointsTab === "summary"} type="button" onClick={() => setPointsTab("summary")}>Ringkasan</button>
              <button className={pointsTab === "history" ? "active" : ""} aria-pressed={pointsTab === "history"} type="button" onClick={() => setPointsTab("history")}>Riwayat poin <span className="tab-count">3</span></button>
            </div>
            {pointsTab === "summary" ? (
              <div className="dashboard-summary">
                <div className="summary-stat"><span className="summary-icon summary-icon-green"><PenLine size={17} /></span><div><strong>5 karya</strong><small>disetujui di season contoh</small></div><b>+50</b></div>
                <div className="summary-stat"><span className="summary-icon summary-icon-gold"><Heart size={17} /></span><div><strong>50 apresiasi valid</strong><small>diterima dari akun terverifikasi</small></div><b>+5</b></div>
                <div className="summary-stat"><span className="summary-icon summary-icon-blue"><BookOpen size={17} /></span><div><strong>50 komentar</strong><small>bermakna & lolos moderasi</small></div><b>+10</b></div>
                <div className="encouragement"><Sparkles size={16} /><span>Catatan kurator: “Warna dan ceritamu makin berani!”</span></div>
              </div>
            ) : (
              <div className="ledger-list">
                {ledger.map((item) => (
                  <div className="ledger-row" key={`${item.date}-${item.label}`}>
                    <span className={`ledger-dot ledger-${item.tone}`} />
                    <div><strong>{item.label}</strong><small>{item.date} <span>·</span> {item.source}</small></div>
                    <b>{item.points}</b>
                  </div>
                ))}
              </div>
            )}
            <div className="dashboard-foot"><LockKeyhole size={13} /><span>Season fiktif · data contoh tidak tersimpan</span><button type="button" onClick={() => setModal("about")} aria-label="Tentang privasi demo"><CircleHelp size={15} /></button></div>
          </section>
        </div>
      </section>

      <section className="leaderboard-section section-wrap" id="papan-peserta" aria-labelledby="leaderboard-title">
        <div className="leaderboard-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> PAPAN PESERTA · DEMO</span>
          <h2 id="leaderboard-title">Progres yang <em>terlihat.</em></h2>
          <p>Contoh papan yang dapat dilihat umum. Semua alias, jumlah karya, dan poin di sini fiktif—tidak ada data pelajar nyata.</p>
          <p className="leaderboard-copy-note">Untuk peserta nyata, jangan tampilkan nama lengkap, sekolah, atau kontak. Publikasi identitas dan leaderboard anak menunggu izin wali, tinjauan hukum, dan keputusan privasi.</p>
        </div>
        <div className="leaderboard-card">
          <div className="leaderboard-header">
            <div><span className="small-label">URUTAN CONTOH · POIN DEMO</span><h3>Musim berkarya</h3></div>
            <span className="season-chip"><Sparkles size={13} /> FIKTIF</span>
          </div>
          <ol className="leaderboard-list" aria-label="Urutan peserta fiktif berdasarkan poin demo">
            {demoLeaderboard.map((participant, index) => (
              <li className="leaderboard-row" key={participant.alias}>
                <span className={`leaderboard-rank leaderboard-rank-${index + 1}`}>{String(index + 1).padStart(2, "0")}</span>
                <div className="leaderboard-person">
                  <span className={`leaderboard-avatar leaderboard-avatar-${index + 1}`} aria-hidden="true">{participant.marker}</span>
                  <div><strong>{participant.alias}</strong><small>{participant.approvedWorks} karya disetujui · akun demo</small></div>
                </div>
                <span className="leaderboard-points"><strong>{participant.points}</strong><small>poin</small></span>
              </li>
            ))}
          </ol>
          <div className="leaderboard-note"><ShieldCheck size={16} /><span>Mockup statis; tidak ada peserta, pendaftaran, atau data nyata. Poin dan urutan ini tidak menentukan tiga karya pilihan juri.</span></div>
        </div>
      </section>

      <section className="monthly-section section-wrap" id="apresiasi">
        <div className="monthly-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> APRESIASI BULANAN</span>
          <h2>Rayakan karya,<br /><em>bukan angka.</em></h2>
          <p>Juri memilih tiga karya terbaik setiap bulan dari karya yang lolos kurasi. Poin mendukung perjalanan, tetapi tidak menentukan hasil penilaian.</p>
          <div className="monthly-callout"><Trophy size={18} /><span><strong>Reward yang direncanakan</strong><small>Uang tunai · alat tulis · alat lukis<br />Menunggu sponsor dan kebijakan hadiah.</small></span></div>
          <button className="text-link" type="button" onClick={() => setModal("about")}>Lihat cara penilaian <ArrowUpRight size={16} /></button>
        </div>
        <div className="podium-card">
          <div className="podium-header"><div><span className="small-label">TIGA KARYA CONTOH</span><h3>Bulan contoh</h3></div><span className="season-chip"><Sparkles size={13} /> DEMO</span></div>
          <div className="winner-list">
            {artworks.slice(0, 3).map((artwork, index) => (
              <div className="winner-row" key={artwork.id}>
                <span className={`winner-rank rank-${index + 1}`}>{String(index + 1).padStart(2, "0")}</span>
                <div className="winner-thumb"><ArtworkVisual artwork={artwork} compact /></div>
                <div className="winner-info"><strong>{artwork.title}</strong><small>{artwork.creator} · {artwork.category}</small></div>
                <span className="winner-star"><Star size={15} fill="currentColor" /></span>
              </div>
            ))}
          </div>
          <div className="retention-metric"><span className="retention-metric-icon"><Eye size={17} /></span><div><small>METRIK RETENSI · BELUM AKTIF</small><strong>Tayangan · like · komentar</strong><span>Komponen dicatat; aturan hitung dan pengaruhnya belum diputuskan.</span></div></div>
          <p className="jury-note"><ShieldCheck size={14} /> Urutan ini fiktif; pemenang nyata dipilih juri, bukan dari jumlah suka.</p>
        </div>
      </section>

      <section className="how-section section-wrap" id="cara-kerja">
        <div className="section-heading how-heading">
          <div><span className="eyebrow"><span className="eyebrow-line" /> LANGKAH BERKARYA</span><h2>Ditemani, lalu <em>bersinar.</em></h2><p>Orang dewasa membantu membuka jalan; karya dan suara pelajar tetap menjadi milik mereka.</p></div>
        </div>
        <div className="steps-grid">
          <article className="step-card"><span className="step-number" aria-hidden="true">01</span><span className="step-icon"><UsersRound size={19} /></span><h3>Daftar didampingi</h3><p>Orang tua/wali atau guru membantu pendaftaran. Persetujuan wali dicatat secara terpisah sesuai usia.</p><span className="step-arrow"><ArrowRight size={17} /></span></article>
          <article className="step-card"><span className="step-number" aria-hidden="true">02</span><span className="step-icon"><PenLine size={19} /></span><h3>Kirim cerita</h3><p>Pelajar memilih kategori, memberi cerita singkat, dan mengirim karya setelah fitur resmi dibuka.</p><span className="step-arrow"><ArrowRight size={17} /></span></article>
          <article className="step-card"><span className="step-number" aria-hidden="true">03</span><span className="step-icon"><BadgeCheck size={19} /></span><h3>Dikurasi dengan hangat</h3><p>Kurator memeriksa keamanan, memberi umpan balik, dan menyiapkan karya untuk galeri.</p><span className="step-arrow"><ArrowRight size={17} /></span></article>
          <article className="step-card"><span className="step-number" aria-hidden="true">04</span><span className="step-icon"><Trophy size={19} /></span><h3>Progres dirayakan</h3><p>Poin masuk ke dashboard. Penghargaan bulanan ditentukan terpisah oleh juri.</p></article>
        </div>
      </section>

      <section className="submission-section section-wrap" id="panduan" aria-labelledby="submission-title">
        <div className="section-heading submission-heading">
          <div>
            <span className="eyebrow"><span className="eyebrow-line" /> KETENTUAN KIRIM KARYA · RANCANGAN</span>
            <h2 id="submission-title">Panduan yang <em>jelas dan aman.</em></h2>
            <p>Ringkasan arahan untuk Puisi dan Cerpen. Pendaftaran, unggah, dan penyimpanan karya belum aktif di demo.</p>
          </div>
        </div>
        <div className="submission-grid">
          <article className="submission-card">
            <span className="submission-kicker">PUISI · TK/PAUD, SD, SMP, SMA SEDERAJAT</span>
            <h3>Puisi</h3>
            <ul>
              <li>Minimal 3 judul puisi dalam satu kiriman.</li>
              <li>Tema bebas; karya harus orisinal, bukan hasil AI, plagiasi, atau karya orang lain.</li>
              <li>Sertakan thumbnail/ilustrasi buatan sendiri—bukan gambar yang diambil dari internet.</li>
              <li>Target frekuensi: kirim setidaknya 1 karya baru setiap 2 hari. Demo tidak memantau atau membatasi jadwal karena fitur unggah belum aktif.</li>
            </ul>
          </article>
          <article className="submission-card">
            <span className="submission-kicker">CERPEN · SD, SMP, SMA SEDERAJAT</span>
            <h3>Cerpen</h3>
            <ul>
              <li>Satu judul cerpen dalam setiap kiriman.</li>
              <li>Tema dan panjang cerpen bebas; spasi tidak dihitung bila jumlah karakter dicatat. Demo tidak memberlakukan batas karakter.</li>
              <li>Tema bebas; karya harus orisinal, bukan hasil AI, plagiasi, atau karya orang lain.</li>
              <li>Sertakan thumbnail/ilustrasi buatan sendiri—bukan gambar yang diambil dari internet.</li>
              <li>Target frekuensi: kirim setidaknya 1 karya baru setiap 2 hari. Demo tidak memantau atau membatasi jadwal karena fitur unggah belum aktif.</li>
            </ul>
          </article>
        </div>
        <div className="privacy-caution">
          <span className="demo-note-icon"><ShieldCheck size={20} /></span>
          <div>
            <strong>Identitas dan hak cipta: perlu gate sebelum pilot</strong>
            <p>Arahan menyebut nama lengkap, sekolah, dan akun kontak yang sama (nomor HP/email) pada setiap kiriman. Demo tidak meminta atau menyimpan data itu, dan nama/sekolah tidak boleh tampil di galeri publik. Untuk pilot, tinjau pengumpulan minimum sekali secara privat melalui pendamping/wali, kontak wali yang sesuai, alias publik, persetujuan terpisah, serta retensi/penghapusan data. Pernyataan orisinalitas dan prosedur laporan/takedown perlu ditinjau penasihat hukum; disclaimer tidak menghapus kewajiban hukum.</p>
          </div>
        </div>
      </section>

      <section className="closing-cta section-wrap">
        <div className="closing-sun" aria-hidden="true"><Sparkles size={30} /></div>
        <div><span className="eyebrow">SETIAP IDE PANTAS DIRAYAKAN</span><h2>Temukan ruang untuk<br /><em>menjadi berani.</em></h2><p>Jelajahi purwarupa dan bantu kami menyempurnakan pengalaman Bestari Kids.</p></div>
        <div className="closing-actions"><button className="button button-primary" type="button" onClick={() => openAccount("register")}>Coba daftar demo <ArrowUpRight size={16} /></button><button className="button button-outline" type="button" onClick={() => setModal("upload")}>Tentang kirim karya <Upload size={16} /></button></div>
      </section>

      <section className="demo-note section-wrap" id="catatan-demo">
        <div className="demo-note-icon"><ShieldCheck size={20} /></div>
        <div><strong>Catatan penting untuk uji coba</strong><p>Ini purwarupa visual dengan data fiktif. Form Masuk/Daftar hanya simulasi lokal, tanpa akun nyata atau penyimpanan persisten; unggah, komentar, dan poin nyata belum aktif. Jangan memasukkan data pribadi, kredensial asli, atau karya siswa. Akses anak dan pengumpulan data nyata hanya dibuka setelah persyaratan hukum, persetujuan, moderasi, dan keamanan siap.</p></div>
        <span className="demo-note-badge">MODE DEMO</span>
      </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main section-wrap">
          <div className="footer-brand"><Wordmark light /><p>Ruang apresiasi seni dan budaya<br />untuk pelajar Indonesia.</p></div>
          <div className="footer-links"><span className="footer-label">JELAJAHI</span><a href="#galeri">Galeri contoh</a><a href="#rubrik">Rubrik</a><a href="#panduan">Panduan karya</a><a href="#poin">Dashboard poin</a><a href="#cara-kerja">Cara kerja</a></div>
          <div className="footer-links"><span className="footer-label">PRINSIP KAMI</span><span>Aman dan suportif</span><span>Apresiasi proses</span><span>Privasi secara baku</span></div>
          <button className="back-top" type="button" onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>Kembali ke atas <ArrowUpRight size={15} /></button>
        </div>
        <div className="footer-bottom section-wrap"><span>© 2026 Bestari Kids · Purwarupa uji coba</span><span>Data demo sepenuhnya fiktif <span className="footer-dot">✳</span> Dibuat untuk berkarya dengan aman</span></div>
      </footer>

      {modal && <Modal kind={modal} onClose={closeModal} currentAlias={sessionAlias} initialAccountMode={initialAccountMode} onSignIn={signInDemo} onRegister={registerDemo} onSignOut={signOutDemo} />}
      {toast && <div className="toast-message" role="status"><Check size={16} />{toast}</div>}
    </div>
  );
}
