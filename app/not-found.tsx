import Link from 'next/link';
import './dashboard/dashboard.css';
export default function NotFound(){return <main className="published-page recovery-page"><section className="workspace-panel"><span className="small-label">404 · HALAMAN TIDAK DITEMUKAN</span><h1>Sepertinya salah jalan.</h1><p>Tautan mungkin sudah berubah. Karya yang belum terbit atau ditarik tidak tersedia untuk publik.</p><div className="admin-shortcuts"><Link href="/">Ke beranda</Link><Link href="/karya">Jelajahi karya</Link><Link href="/dashboard">Dashboard saya</Link></div></section></main>}
