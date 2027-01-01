// Birimle biçim ve sabit renk sırası: her ekranda aynı.
import { FAMILIES, KIN, QTY } from "../sets/index.js"
import { compact, money, signedPct } from "@tyro/ui"

/** Milyar iki hane: aynı rakam her ekranda aynı okunur */
const fine = (v) => (Math.abs(v ?? 0) >= 1e9 ? 2 : undefined)
/** fmt("lira")(v) → ₺48,6 Mn, ₺7,46 Mr · fmt("ton")(v) → 14,8 bin ton (adetli sette 14,8 bin adet) */
const lira = (v, d = fine(v)) => money(v, "TRY", d), ton = (v, d) => `${compact(v * QTY.k, d)} ${QTY.name}`
lira.lira = ton.lira = lira
lira.k = 1; ton.k = QTY.k
export const fmt = (unit) => (unit === "ton" ? ton : lira)
/** <Num {...numOf("lira", v)} v={v} /> için: money | num + birim */
export const numOf = (unit, v) => (unit === "ton" ? { kind: "num", unit: QTY.name } : { kind: "money", digits: fine(v) })
/** Kısa aile adı (dar yer) */
export const shortFamily = (f) => KIN[f]?.short ?? f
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
/** Ayın bulunma hâli: Şubat'ta, Nisan'da */
export const inMonth = (d) => { const t = TO[d.getMonth()].split("'")[0]; return `${t}'${"fstkçşhp".includes(t.at(-1)) ? "t" : "d"}${"eiöü".includes([...t].filter((c) => "aeıioöuü".includes(c)).pop()) ? "e" : "a"}` }
/** Kimde: Selin'de, Can'da, Mert'te, Haluk'ta */
export const inHand = (name) => { const s = name.toLocaleLowerCase("tr"), v = [...s].filter((c) => "aeıioöuü".includes(c)).pop(); return `${name}'${"fstkçşhp".includes(s.at(-1)) ? "t" : "d"}${"eiöü".includes(v) ? "e" : "a"}` }
/** Hedefe fark, söz olarak: ₺28 Mn eksik · ₺21 Mn fazla */
export const gapText = (m, f) => (Math.abs(m.gap) < m.target * 0.0005 ? "Tam hedefte" : `${f(Math.abs(m.gap))} ${m.gap < 0 ? "eksik" : "fazla"}`)
