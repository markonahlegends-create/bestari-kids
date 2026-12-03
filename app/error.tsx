"use client";
import "./dashboard/dashboard.css";
import Link from "next/link";
import { useEffect } from "react";
import { reportPilotError } from "@/lib/pilot-monitoring";

export default function ErrorPage({ error, reset, retry }: { error: unknown; reset?: () => void; retry?: () => void }) {
  useEffect(() => { void reportPilotError("unexpected_ui", "other"); }, [error]);
  return <main className="published-page"><section className="workspace-panel"><h1>Halaman belum dapat ditampilkan</h1><p role="alert">Terjadi gangguan. Jangan kirim kata sandi, token, atau isi karya saat melaporkan masalah. Jika sedang mengisi formulir, teks yang belum tersimpan mungkin perlu ditulis ulang.</p><button className="button button-primary" onClick={() => {if(reset)reset();else if(retry)retry();else window.location.reload();}}>Coba lagi</button><p><Link href="/dashboard">Ke dashboard</Link> · <Link href="/">Ke beranda</Link></p></section></main>;
}
