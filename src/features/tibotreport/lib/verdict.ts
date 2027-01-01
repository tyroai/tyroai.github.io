// Dönemin tek cümlesi: talep ne oldu, en çok neye dikkat edilmeli. Sabit kurallar.
import type { Figure } from "./insights"
import { change } from "./stats"

const NOTABLE = 0.05

export interface Verdict {
  demand: "up" | "down" | "flat"
  /** Değişimin büyüklüğü (0-1). */
  by: number
  /** En çok bozulan gösterge; bozulan yoksa en çok iyileşen; ikisi de yoksa boş. */
  figure: Figure | null
}

export function verdictOf(now: number, before: number | null, figures: Figure[]): Verdict | null {
  const d = change(now, before)
  if (d == null) return null
  const far = (f: Figure) => Math.abs(change(f.now, f.before) ?? 0)
  const most = (tone: Figure["tone"]) =>
    figures.filter((f) => f.tone === tone).sort((a, b) => far(b) - far(a))[0] ?? null
  return {
    demand: Math.abs(d) < NOTABLE ? "flat" : d > 0 ? "up" : "down",
    by: Math.abs(d),
    figure: most("watch") ?? most("good"),
  }
}
