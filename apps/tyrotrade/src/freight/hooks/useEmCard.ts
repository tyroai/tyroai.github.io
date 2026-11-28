import { useAccess } from "@/hooks/useAccess";

/**
 * E.M Bakış kartı bu kişiye açık mı (`tyro_emcards`, boş = hepsi; tam yönetici muaf).
 * Kartın kendi dosyası sorar ve kapalıysa yerine `LockedCard` çizer — sayfa düzeni bozulmaz.
 */
export function useEmCard(id: string): boolean {
  const { emCards } = useAccess();
  return emCards === "all" || emCards.has(id);
}

/** P&L kartları segmentle sınırlı mı? `null` = kısıt yok (konsolide). */
export function usePnlSegmentScope(): ReadonlySet<string> | null {
  const { pnlSegments } = useAccess();
  return pnlSegments === "all" ? null : pnlSegments;
}
