import type { SubmissionCategory } from "./supabase/database.types";
export type PackageItem = { title: string; text: string; size: string; medium: string; year: string; photos: string[] };
export type WorkPackage = { category: SubmissionCategory; news_type: string; original: boolean; source_quality: boolean; items: PackageItem[] };
export const packageRules: Record<SubmissionCategory, { minimum: number; visual: boolean; audience: string; hint: string }> = {
  Puisi: { minimum: 3, visual: false, audience: "TK/PAUD–SMA sederajat", hint: "Minimal 3 judul puisi, tema bebas. Ilustrasi sendiri, bukan dari internet." },
  Cerpen: { minimum: 1, visual: false, audience: "SD–SMA sederajat", hint: "Satu judul cerpen, tema dan panjang bebas. Sertakan ilustrasi sendiri." },
  Jurnalistik: { minimum: 1, visual: false, audience: "SMP–SMA sederajat", hint: "Satu berita Straight News atau Feature, maksimal 1.000 karakter termasuk spasi dan baris baru. Tema lingkungan/kegiatan/prestasi sekolah." },
  "Visual Art": { minimum: 3, visual: true, audience: "SD–SMA sederajat", hint: "Minimal 3 judul lukisan, gambar cerita atau ilustrasi. Lengkapi ukuran, media dan tahun tiap karya. Tema bebas." },
  "Gambar Mewarnai": { minimum: 2, visual: true, audience: "TK/PAUD sederajat", hint: "Minimal 2 judul. Setiap judul memiliki pasangan Before (belum diwarnai) dan After (sudah diwarnai). Tema bebas." },
};
export const blankItem = (): PackageItem => ({ title: "", text: "", size: "", medium: "", year: "", photos: [] });
export const blankPackage = (category: SubmissionCategory): WorkPackage => ({ category, news_type: "Straight News", original: false, source_quality: false, items: Array.from({ length: packageRules[category].minimum }, blankItem) });
