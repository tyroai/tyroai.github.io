import { getNumberFormat } from "@/lib/intl-cache"

type T = (key: string, vars?: Record<string, string>) => string
interface Scene {
  scene: "birthday" | "anniversary" | "both"
  years?: number | null
}

/**
 * Yardım kartının başlığı: kişinin kendi gününde soru yerine kutlama (doğum günü önce; ikisi aynı
 * gündeyse doğum günü), yoksa "Sana nasıl yardımcı olabilirim?". Ad yoksa adsız cümle.
 */
export function helpTitle(t: T, locale: string, scene: Scene | null, firstName = ""): string {
  if (!scene) return t("myspace.help.title")
  const name = firstName.trim()
  const anon = name ? "" : "Anon"
  if (scene.scene !== "anniversary")
    return t(`myspace.help.cel.titleBirthday${anon}`, name ? { name } : undefined)
  const years = Number(scene.years)
  if (!Number.isFinite(years) || years < 1)
    return t(`myspace.help.cel.titleWork${anon}`, name ? { name } : undefined)
  const n = getNumberFormat(locale).format(Math.round(years))
  return t(`myspace.help.cel.titleYears${anon}`, name ? { n, name } : { n })
}
