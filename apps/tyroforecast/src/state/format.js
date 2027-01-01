// Birimle biçim ve sabit renk sırası: her ekranda aynı.
import { FAMILIES } from "@tyro/world"
import { compact, money, signedPct } from "@tyro/ui"

/** Milyar iki hane: aynı rakam her ekranda aynı okunur */
const fine = (v) => (Math.abs(v ?? 0) >= 1e9 ? 2 : undefined)
/** fmt("lira")(v) → ₺48,6 Mn, ₺7,46 Mr · fmt("ton")(v) → 14,8 bin ton */
export const fmt = (unit) => (unit === "ton" ? (v, d) => `${compact(v, d)} ton` : (v, d = fine(v)) => money(v, "TRY", d))
/** <Num {...numOf("lira", v)} v={v} /> için: money | num + birim */
export const numOf = (unit, v) => (unit === "ton" ? { kind: "num", unit: "ton" } : { kind: "money", digits: fine(v) })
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
/** İşaretli yüzde; sıfıra yuvarlanan değer işaretsizdir ("−%0" yazılmaz) */
export const signed = (v, digits = 1) => signedPct(v != null && Math.abs(v) < 0.5 / 10 ** (digits + 2) ? 0 : v, digits)
/** Kolun değeri: +%5 · 6 hafta */
export const readLever = (l, v) => (l.kind === "week" ? `${v} hafta` : v ? signedPct(v, 0) : "%0")
const TO = ["Ocak'a", "Şubat'a", "Mart'a", "Nisan'a", "Mayıs'a", "Haziran'a", "Temmuz'a", "Ağustos'a", "Eylül'e", "Ekim'e", "Kasım'a", "Aralık'a"]
/** Ayın yönelme hâli: Haziran'a */
export const toMonth = (d) => TO[d.getMonth()]
/** Kimde: Selin'de, Can'da, Mert'te, Haluk'ta */
export const inHand = (name) => { const s = name.toLocaleLowerCase("tr"), v = [...s].filter((c) => "aeıioöuü".includes(c)).pop(); return `${name}'${"fstkçşhp".includes(s.at(-1)) ? "t" : "d"}${"eiöü".includes(v) ? "e" : "a"}` }
/** Hedefe fark, söz olarak: ₺28 Mn eksik · ₺21 Mn fazla */
export const gapText = (m, f) => (Math.abs(m.gap) < m.target * 0.0005 ? "Tam hedefte" : `${f(Math.abs(m.gap))} ${m.gap < 0 ? "eksik" : "fazla"}`)
