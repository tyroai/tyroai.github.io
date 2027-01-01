import { useAccess } from "@/hooks/useAccess";

export function useEmCard(id: string): boolean {
  const { emCards } = useAccess();
  return emCards === "all" || emCards.has(id);
}

export function usePnlSegmentScope(): ReadonlySet<string> | null {
  const { pnlSegments } = useAccess();
  return pnlSegments === "all" ? null : pnlSegments;
}
