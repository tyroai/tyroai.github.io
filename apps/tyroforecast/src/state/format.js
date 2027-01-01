// Birimle biçim ve sabit renk sırası: her ekranda aynı.
import { FAMILIES } from "@tyro/world"
import { compact, money } from "@tyro/ui"

/** fmt("lira")(v) → ₺48,6 Mn · fmt("ton")(v) → 14,8 bin ton */
export const fmt = (unit) => (unit === "ton" ? (v, d) => `${compact(v, d)} ton` : (v, d) => money(v, "TRY", d))
/** <Num {...numOf("lira")} v={…} /> için: money | num + birim */
export const numOf = (unit) => (unit === "ton" ? { kind: "num", unit: "ton" } : { kind: "money" })
/** Kısa aile adı (dar yer) */
export const FAMILY_SHORT = { "Ahşap ve Metal": "Ahşap, metal", "Derz Dolgusu": "Derz", "Su Yalıtımı": "Su", "Isı Yalıtımı": "Isı", "İç Cephe": "İç cephe", "Dış Cephe": "Dış cephe" }
export const shortFamily = (f) => FAMILY_SHORT[f] ?? f
/** Ailenin açısı (hedef tahtası, çark): 0…1, sıra her yerde aynı */
export const familyTurn = (f) => FAMILIES.indexOf(f) / FAMILIES.length
/** Kolların adı, birimi ve sınırı (Ufuk dok'u ve senaryo satırı) */
export const LEVERS = [
  { id: "fiyat", label: "Fiyat", min: -0.1, max: 0.2, step: 0.01, kind: "pct" },
  { id: "kur", label: "Kur", min: -0.1, max: 0.4, step: 0.01, kind: "pct" },
  { id: "buyume", label: "Büyüme", min: -0.1, max: 0.15, step: 0.01, kind: "pct" },
  { id: "kampanya", label: "Kampanya", min: 0, max: 12, step: 1, kind: "week" },
]
const TO = ["Ocak'a", "Şubat'a", "Mart'a", "Nisan'a", "Mayıs'a", "Haziran'a", "Temmuz'a", "Ağustos'a", "Eylül'e", "Ekim'e", "Kasım'a", "Aralık'a"]
/** Ayın yönelme hâli: Haziran'a */
export const toMonth = (d) => TO[d.getMonth()]
