import type { SubmissionCategory } from "./supabase/database.types";

export type LocalDraft = { version: 1; userId: string; workId: string | null; category: SubmissionCategory; title: string; content: string; savedAt: string };
export const DRAFT_TTL = 7 * 24 * 60 * 60 * 1000;
export function draftKey(userId: string, workId: string | null) {
  return `bestari:draft:v1:${userId}:${workId ?? "new"}`;
}
export function parseDraft(raw: string, userId: string, workId: string | null): LocalDraft {
  const value = JSON.parse(raw) as Partial<LocalDraft>;
  if (!value || value.version !== 1 || value.userId !== userId || value.workId !== workId ||
      !["Cerpen", "Puisi", "Jurnalistik"].includes(value.category ?? "") ||
      typeof value.title !== "string" || value.title.length > 160 || typeof value.content !== "string" ||
      typeof value.savedAt !== "string" || !Number.isFinite(Date.parse(value.savedAt)) || Date.parse(value.savedAt) > Date.now() + 60000) {
    throw new Error("Draft perangkat tidak dapat dibaca. Tidak ada data server yang diubah.");
  }
  return value as LocalDraft;
}
export function removeDraft(userId: string, workId: string | null) {
  window.localStorage.removeItem(draftKey(userId, workId));
}
