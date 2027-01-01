// Panel kullanılmadan önceki geçmiş: bekleyen talepler ve değişiklik kaydı. Kayıttaki yetki satırları SPECIAL ile aynı hücreleri anlatır.
import { DAY } from "@tyro/ui/lib/format.js"
import { person } from "@tyro/world"
import { roleOf0 } from "./access0.js"
import { HOUR, TODAY } from "./clock.js"
import { ROLES, SPECIAL } from "./roles.js"

const at = (ago, h) => TODAY - ago * DAY + h * HOUR
/** Talep: { id, who, app, at, why, want } */
export const REQUESTS = [
  { id: "r1", who: "k7", app: "trade", at: at(1, 16.4), why: "Kanal müşterisinin iki seferi var", want: "gorur" },
  { id: "r2", who: "k36", app: "franchise", at: at(2, 11.2), why: "Bayi ekranını yeniden çiziyorum", want: "gorur" },
  { id: "r3", who: "k60", app: "stock", at: at(4, 9.8), why: "Depo eğitimini hazırlıyorum", want: "gorur" },
]
/** Değişiklik: { id, at, by, kind, what, target, from, to } · target: kişi, uygulama ya da birim kimliği */
const base = ROLES.reduce((m, r) => { m[r.id] = r.levels; return m }, {})
const LOG = [
  ...SPECIAL.map(([who, app, level, ago], i) => ({ at: at(ago, 9 + ((i * 7) % 8) + 0.35), by: i % 4 === 3 ? "k25" : "k24", kind: "yetki", who, app, from: base[roleOf0(person(who))][app], to: level })),
  { at: at(28, 10.2), by: "k24", kind: "ayar", what: "Oturum süresi", from: "12 saat", to: "8 saat" },
  { at: at(23, 15.1), by: "k1", kind: "ayar", what: "TYRO önerileri", from: "Kapalı", to: "Açık" },
  { at: at(20, 11.6), by: "k24", kind: "rol", who: "k35", from: "BT desteği", to: "Yönetici" },
  { at: at(16, 14.3), by: "k25", kind: "bakim", app: "stock", from: "Açık", to: "Bakımda" },
  { at: at(16, 17.8), by: "k25", kind: "bakim", app: "stock", from: "Bakımda", to: "Açık" },
  { at: at(13, 9.4), by: "k22", kind: "birim", what: "Bayi Ağı varsayılan rolü", from: "Satış", to: "Bayi ağı" },
  { at: at(10, 13.2), by: "k24", kind: "kisi", who: "k57", from: "Etkin", to: "Pasif" },
  { at: at(7, 16.5), by: "k31", kind: "hata", what: "Excel dosyası yarım iniyor", app: "forecast", from: "Yeni", to: "Bakılıyor" },
  { at: at(5, 10.9), by: "k22", kind: "baglilik", who: "k55", from: "Mert Aksoy", to: "Levent Baykal" },
  { at: at(3, 12.1), by: "k24", kind: "ayar", what: "Oturum kaydı", from: "90 gün", to: "180 gün" },
]
export const LOG0 = LOG.sort((a, b) => b.at - a.at).map((x, i) => ({ id: `g${LOG.length - i}`, ...x }))
