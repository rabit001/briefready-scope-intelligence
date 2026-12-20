import type { BriefDraft } from "../../types/brief.ts";
import { BriefDraftSchema } from "../validation/brief-schema.ts";

export const DRAFT_STORAGE_KEY = "briefready:draft:v1";
const DRAFT_EVENT = "briefready-draft-change";

export function parseDraftJson(raw: string | null): BriefDraft | null {
  if (!raw) return null;
  try {
    const parsed = BriefDraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getDraftSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getDraftServerSnapshot(): string | null {
  return null;
}

export function subscribeDraft(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(DRAFT_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(DRAFT_EVENT, handler);
  };
}

export function saveDraft(draft: BriefDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    window.dispatchEvent(new Event(DRAFT_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    window.dispatchEvent(new Event(DRAFT_EVENT));
  } catch {
    // Ignore storage errors.
  }
}
