import type { EvidenceItem } from "../../types/brief.ts";

function normalizeForMatch(value: string): string {
  return value
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function stripEdgePunctuation(value: string): string {
  return value.replace(/^[,.;:!?'"()\[\]]+|[,.;:!?'"()\[\]]+$/g, "").trim();
}

export function verifyEvidenceQuote(
  originalRequest: string,
  quote?: string | null,
  offsets?: { startOffset?: number; endOffset?: number }
): boolean {
  if (!quote) return false;
  const normalizedQuote = normalizeForMatch(quote);
  if (normalizedQuote.length < 3) return false;

  if (
    offsets &&
    (offsets.startOffset !== undefined || offsets.endOffset !== undefined)
  ) {
    const { startOffset, endOffset } = offsets;
    if (
      typeof startOffset !== "number" ||
      typeof endOffset !== "number" ||
      !Number.isInteger(startOffset) ||
      !Number.isInteger(endOffset) ||
      startOffset < 0 ||
      endOffset <= startOffset ||
      endOffset > originalRequest.length
    ) {
      return false;
    }
    const sliced = normalizeForMatch(
      originalRequest.slice(startOffset, endOffset)
    );
    if (sliced !== normalizedQuote) {
      return false;
    }
  }

  const normalizedSource = normalizeForMatch(originalRequest);
  if (normalizedSource.includes(normalizedQuote)) {
    return true;
  }

  const strippedQuote = stripEdgePunctuation(normalizedQuote);
  return strippedQuote.length >= 3 && normalizedSource.includes(strippedQuote);
}

export function sanitizeEvidenceItem(
  originalRequest: string,
  item: {
    id: string;
    text: string;
    evidenceQuote?: string | null;
    startOffset?: number;
    endOffset?: number;
  }
): EvidenceItem {
  const verified = verifyEvidenceQuote(originalRequest, item.evidenceQuote, {
    startOffset: item.startOffset,
    endOffset: item.endOffset,
  });
  return {
    id: item.id,
    text: item.text,
    evidenceQuote: verified ? item.evidenceQuote!.trim() : null,
    evidenceVerified: verified,
  };
}
