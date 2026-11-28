import { dayInfo, ymd } from "@/lib/leaveDays"

export type LegendKind = "holiday" | "eve" | "mine" | "pending" | "team"

/**
 * İzin takviminin lejantında hangi işaretler olsun: yalnız GÖRÜNEN günlerde gerçekten bulunanlar
 * (tatil noktası, arife yarım dairesi, iznin çizgisi, onaydaki talebin kesikli çizgisi, ekip
 * rozeti). Telefonda dört maddelik sabit lejant iki satır tutuyordu; çoğu ayda bir ya da hiç
 * işaret yok. Sıra sabit (lejantın sırası). `days`: görünen aylardaki günler (boş hücre `null`).
 */
export function legendKinds(
  days: Array<Date | null>,
  own?: Map<string, string> | null,
  team?: Map<string, unknown> | null,
): LegendKind[] {
  const found = new Set<LegendKind>()
  for (const day of days) {
    if (!day) continue
    const key = ymd(day)
    const info = dayInfo(day)
    if (info.kind === "holiday") found.add("holiday")
    if (info.kind === "eve") found.add("eve")
    const layer = own?.get(key)
    if (layer === "mine") found.add("mine")
    if (layer === "pending") found.add("pending")
    if (team?.has(key)) found.add("team")
  }
  return (["holiday", "eve", "mine", "pending", "team"] as const).filter((k) => found.has(k))
}
