// Veri setlerinin metni Kasım ortasında yazıldı ("Kasım kampanyası", "18 Aralık'a kadar", "44. hafta", "Q4").
// Tarihler bugüne göre hesaplandığı için metin de kaydırılır: set yüklenirken bütün dizelerde ay, gün, hafta, çeyrek ve
// yıl adları yazıldığı güne uzaklığı korunarak bugüne taşınır, ekleri de yeni aya göre düzeltilir.
// "18 Aralık'a kadar" → 1 Ocak'ta "6 Şubat'a kadar".
import { addDays, startOfDay } from "../time.js"

const YAZIM = new Date(2026, 10, 12)
const AY = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"]
const ay = AY.map((a) => a.toLocaleLowerCase("tr"))
const SERT = new Set([0, 1, 2, 4, 7, 11]) // sonu sert ünsüz: 'ta, 'tan
/** Ayın son ünlüsüne göre ek ünlüleri: [düz geniş, dar] */
const UNLU = ["aı", "aı", "aı", "aı", "aı", "aı", "au", "au", "eü", "ei", "aı", "aı"]
/** "1'e, 2'ye, 3'e, 4'e": çeyrek numarasının ekleri */
const CEYREK = { 1: ["e", "de", "den", "in", "i"], 2: ["ye", "de", "den", "nin", "yi"], 3: ["e", "te", "ten", "ün", "ü"], 4: ["e", "te", "ten", "ün", "ü"] }

const A = `(${AY.join("|")})`
const SON = "(?![a-zçğıöşü])"
const GUN_ARALIK = new RegExp(`\\b(\\d{1,2})\\s?[–-]\\s?(\\d{1,2}) ${A}(['’][a-zçğıöşü]+)?${SON}`, "g")
const GUN = new RegExp(`\\b(\\d{1,2})((?:, \\d{1,2})*(?: ve \\d{1,2})?) ${A}(['’][a-zçğıöşü]+)?${SON}`, "g")
// \u0001: gününe göre zaten taşınmış ayın önündeki geçici boşluk
const YALIN = new RegExp(`(^|[^\\d\\s\u0001]|[^\\d]\\s)${A}(['’][a-zçğıöşü]+)?${SON}`, "g")
const KUCUK = new RegExp(`\\b(${ay.join("|")}) ayı`, "g")

function ekle(i, ek) {
  if (!ek) return AY[i]
  const [q, e] = [ek[0], ek.slice(1)]
  const [g, d] = UNLU[i]
  const t = SERT.has(i) ? "t" : "d"
  const yeni = e
    .replace(/^[dt][ae]n$/, t + g + "n")
    .replace(/^[dt][ae](ki.*)?$/, (_m, k = "") => t + g + k)
    .replace(/^[dt][ıiuü]r$/, t + d + "r")
    .replace(/^[ae]$/, g)
    .replace(/^[ıiuü]n$/, d + "n")
    .replace(/^[ıiuü]$/, d)
  return AY[i] + q + yeni
}

/** Yılın o gününün haftası (ISO). */
function hafta(d) {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7))
  return Math.ceil(((x - Date.UTC(x.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)
}

export function tarihci(now = new Date()) {
  const bugun = startOfDay(now)
  const kayma = Math.round((bugun - YAZIM) / 864e5)
  const ayKayma = (bugun.getFullYear() - 2026) * 12 + bugun.getMonth() - 10
  // Gelecek yılın planları: yazıldığında 2027. Yıl, iki ay sonrasının yılıdır.
  const yil = new Date(bugun.getFullYear(), bugun.getMonth() + 2, 1).getFullYear()
  const ceyrek = Math.floor(bugun.getMonth() / 3) + 1
  const yilSonu = bugun.getMonth() >= 10
  const tarih = (g, a) => addDays(new Date(a < 5 ? 2027 : 2026, a, g), kayma)
  const kaydir = (a) => (((a + ayKayma) % 12) + 12) % 12

  const cevir = (s) => {
    let t = s
      .replace(GUN_ARALIK, (_m, g1, g2, a, ek) => {
        const [x, y] = [tarih(+g1, AY.indexOf(a)), tarih(+g2, AY.indexOf(a))]
        return x.getMonth() === y.getMonth()
          ? `${x.getDate()}–${y.getDate()}\u0001${ekle(y.getMonth(), ek)}`
          : `${x.getDate()}\u0001${AY[x.getMonth()]}–${y.getDate()}\u0001${ekle(y.getMonth(), ek)}`
      })
      .replace(GUN, (_m, g, diger, a, ek) => {
        const i = AY.indexOf(a)
        if (!diger) {
          const x = tarih(+g, i)
          return `${x.getDate()}\u0001${ekle(x.getMonth(), ek)}`
        }
        // "12, 19 ve 26 Kasım": hepsi tek tek kayar, ay adı yalnız değişince yazılır
        const ds = [g, ...diger.match(/\d{1,2}/g)].map((n) => tarih(+n, i))
        return ds
          .map((x, k) => {
            const sonra = ds[k + 1]
            const adli = !sonra || sonra.getMonth() !== x.getMonth()
            const ayirac = k === ds.length - 1 ? "" : k === ds.length - 2 ? " ve " : ", "
            return `${x.getDate()}${adli ? `\u0001${ekle(x.getMonth(), sonra ? "" : ek)}` : ""}${ayirac}`
          })
          .join("")
      })
      .replace(YALIN, (_m, on, a, ek) => on + ekle(kaydir(AY.indexOf(a)), ek))
      .replace(KUCUK, (_m, a) => `${ay[kaydir(ay.indexOf(a))]} ayı`)
      .replace(/\u0001/g, " ")
      .replace(/\b4[45]\. hafta\b/g, `${hafta(addDays(bugun, -3))}. hafta`)
      .replace(/\bQ([1-4])(['’])?([a-zçğıöşü]+)?/g, (m, n, q, ek) => {
        const c = ((+n - 4 + ceyrek - 1 + 8) % 4) + 1
        if (!q || !ek) return `Q${c}${m.slice(2)}`
        const sira = [/^y?[ae]$/, /^[dt][ae]$/, /^[dt][ae]n$/, /^n?[ıiuü]n$/, /^y?[ıiuü]$/].findIndex((r) => r.test(ek))
        return `Q${c}${q}${sira < 0 ? ek : CEYREK[c][sira]}`
      })
      .replace(/\b202[67]\b/g, (y) => String(yil - (y === "2026" ? 1 : 0)))
    if (!yilSonu)
      t = t
        .replace(/Yıl sonu/g, "Dönem sonu")
        .replace(/yıl sonu/g, "dönem sonu")
        .replace(/Yılbaşı/g, "Sezon")
        .replace(/yılbaşında/g, "sezon başında")
        .replace(/yılbaşı/g, "sezon")
    return t
  }
  const gez = (v, k) => {
    // `match`: asistanın arama kalıbı, metin değil
    if (typeof v === "string") return k === "match" ? v : cevir(v)
    if (Array.isArray(v)) return v.map((x) => gez(x))
    if (v && typeof v === "object" && !(v instanceof RegExp)) return Object.fromEntries(Object.entries(v).map(([a, x]) => [a, gez(x, a)]))
    return v
  }
  return { cevir, gez }
}
