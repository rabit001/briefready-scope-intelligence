import type { EvidenceItem } from "@/types/brief";

/**
 * Editing a requirement changes its meaning, so its previous source quote
 * must no longer be treated as verified evidence for the edited text.
 */
export function updateEvidenceItemText(
  item: EvidenceItem,
  text: string
): EvidenceItem {
  if (text === item.text) return item;

  return {
    ...item,
    text,
    evidenceQuote: null,
    evidenceVerified: false,
  };
}
