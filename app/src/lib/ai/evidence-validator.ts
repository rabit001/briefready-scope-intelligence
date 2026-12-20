import type { EvidenceItem } from "../../types/brief.ts";

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim().toLowerCase();
}

export function verifyEvidenceQuote(
  originalRequest: string,
  quote?: string | null
): boolean {
  if (!quote) return false;
  const normalizedQuote = normalizeWhitespace(quote);
  if (normalizedQuote.length < 3) return false;
  const normalizedSource = normalizeWhitespace(originalRequest);
  return normalizedSource.includes(normalizedQuote);
}

export function sanitizeEvidenceItem(
  originalRequest: string,
  item: { id: string; text: string; evidenceQuote?: string | null }
): EvidenceItem {
  const verified = verifyEvidenceQuote(originalRequest, item.evidenceQuote);
  return {
    id: item.id,
    text: item.text,
    evidenceQuote: verified ? item.evidenceQuote!.trim() : null,
    evidenceVerified: verified,
  };
}
