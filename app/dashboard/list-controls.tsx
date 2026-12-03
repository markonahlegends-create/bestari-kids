"use client";

import { useState } from "react";

export const PAGE_SIZE = 10;
// Postgres LIKE metacharacters are literal user input, not wildcard syntax.
export function searchPattern(value: string) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

export default function ListControls({ id, query, onSearch, page, total, busy, onPage, children }: {
  id: string; query: string; onSearch: (query: string) => void; page: number; total: number;
  busy: boolean; onPage: (page: number) => void; children?: React.ReactNode;
}) {
  const [input, setInput] = useState(query);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filters=<>
    <form className="list-search" onSubmit={(event) => { event.preventDefault(); onSearch(input.trim()); }}>
      <label className="account-field" htmlFor={`${id}-search`}><span>Cari judul{id === "admin" ? " atau alias sesuai pilihan" : ""}</span><input id={`${id}-search`} type="search" maxLength={100} value={input} onChange={(event) => setInput(event.target.value)} placeholder="Ketik kata pencarian…" /></label>
      <button className="button button-primary" disabled={busy}>Cari</button>
      <button className="button button-outline" type="button" disabled={busy} onClick={() => { setInput(""); onSearch(""); }}>Hapus pencarian</button>
    </form>
    {children}</>;
  return <div className="list-controls" aria-label="Pencarian dan halaman">{id==='gallery'?<details className="gallery-filter-disclosure"><summary>Cari & filter karya{query?` · “${query}”`:""}</summary>{filters}</details>:filters}
    <nav className="list-pagination" aria-label="Halaman hasil">
      <p role="status">{busy ? "Memuat hasil…" : `${total} hasil · Halaman ${page + 1} dari ${pages} · Maksimal ${PAGE_SIZE} per halaman`}</p>
      <div><button type="button" className="button button-outline" disabled={busy || page === 0} onClick={() => onPage(page - 1)}>Sebelumnya</button><button type="button" className="button button-outline" disabled={busy || page + 1 >= pages} onClick={() => onPage(page + 1)}>Berikutnya</button></div>
    </nav>
  </div>;
}
