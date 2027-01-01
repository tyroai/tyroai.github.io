// Alanların görgüsü: yazılanı kendi biçimine sokar, eksik kalanı usulca söyler. Hiçbiri yazmayı engellemez.
import { fold, slug } from "@tyro/ui"

const only = (v) => v.replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "")
/** Yazılırken ve bitince: "05550102030" → "+90 555 010 20 30". Başka ülkeler ikişerli üçerli ayrılır */
export function phone(v) {
  let n = only(v.trim()); if (!n) return ""
  if (n.startsWith("00")) n = `+${n.slice(2)}`
  if (n.startsWith("0")) n = `+90${n.slice(1)}`
  else if (/^5\d/.test(n) || /^[2-5]\d{9}$/.test(n)) n = `+90${n}`
  if (!n.startsWith("+")) return n.replace(/(\d{3})(?=\d)/g, "$1 ").trim()
  if (n.startsWith("+90")) { const d = n.slice(3, 13); return ["+90", d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(" ") }
  if (/\s/.test(v.trim())) return v.trim().replace(/[^\d+ ()-]/g, "").replace(/\s+/g, " ") // başka ülkenin aralıkları yazana kalır
  const cc = /^\+(1|7|[2-9]\d)/.exec(n)?.[0] ?? n; return [cc, ...(n.slice(cc.length).match(/\d{1,3}(?!\d$)|\d+/g) ?? [])].join(" ")
}
const caps = (v) => v.trim().split(/\s+/).map((w) => w.charAt(0).toLocaleUpperCase("tr") + w.slice(1).toLocaleLowerCase("tr")).join(" ")
const loud = (v) => { const t = v.trim(), L = t.replace(/[^\p{L}]/gu, ""); return L.length > 3 && (t === t.toLocaleUpperCase("tr") || t === t.toLocaleLowerCase("tr")) }
const host = (me) => me.company?.mail ?? me.mail?.split("@")[1] ?? "tyrotech.example"
const TIDY = {
  phone, name: (v) => v.replace(/\s+/g, " ").trim(), role: (v) => v.replace(/\s+/g, " ").trim(), roleEn: (v) => v.replace(/\s+/g, " ").trim(), ext: (v) => v.replace(/\D/g, "").slice(0, 6),
  mail: (v) => fold(v.replace(/^mailto:/i, "").replace(/\s+/g, "")),
  linkedin: (v) => { const t = v.trim().replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/[?#].*$/, "").replace(/\/+$/, ""); return t && !t.includes("/") && !t.includes(".") ? `linkedin.example/in/${slug(t)}` : t },
}
/** Yazma bitince: alanın kendi biçimi */
export const tidy = (key, v) => (TIDY[key] ? TIDY[key](String(v ?? "")) : String(v ?? ""))
/** Yazarken yalnız imleç sondaysa biçimlenir; ortada düzeltirken rakamlar kaçmaz */
export const live = (key, v, atEnd) => (key === "phone" && atEnd && !/\s$/.test(v) ? phone(v) : key === "mail" ? v.replace(/\s/g, "") : v)
/** Boş alanın örneği */
export const SAMPLE = { name: "Adın Soyadın", role: "Satış Yöneticisi", roleEn: "Sales Manager", phone: "+90 555 010 20 30", ext: "123", mail: "ad.soyad@tyrotech.example", linkedin: "linkedin.example/in/adin" }
/** Yumuşak uyarı → { text, fix?: { label, value } } ya da null. Boş alan uyarı değildir, yalnız eksik sayılır */
export function hint(key, value, me) {
  const v = String(value ?? "").trim(); if (!v) return null
  if (key === "phone") { const f = phone(v), n = only(f); if (/^(\+90|5)/.test(f)) { const d = n.replace(/^\+90/, "").length, all = only(v).replace(/^(\+90|0090|0)/, "").length; if (d < 10) return { text: `${10 - d} rakam eksik` }; if (all > 10) return { text: "Fazla rakam var", fix: { label: f, value: f } } } return n.length < 8 ? { text: "Kısa görünüyor" } : null }
  if (key === "mail") { const t = tidy("mail", v), at = t.indexOf("@"), full = `${(at < 0 ? t : t.slice(0, at)) || "ad"}@${host(me)}`; if (!/^[^@\s]+@[^@\s]+\.[^@\s.]{2,}$/.test(t)) return { text: at < 0 ? "@ eksik" : "Adresin sonu eksik", fix: { label: full, value: full } }; return t !== v ? { text: "Türkçe harf ya da boşluk var", fix: { label: t, value: t } } : null }
  if (key === "linkedin") { const t = tidy("linkedin", v); return t !== v ? { text: "Sadeleşebilir", fix: { label: t, value: t } } : /\/in\/./.test(t) ? null : { text: "Profil adresi değil gibi" } }
  if ((key === "name" || key === "role" || key === "roleEn") && loud(v)) { const f = caps(v); return f !== v ? { text: v === v.toLocaleUpperCase("tr") ? "Hepsi büyük harf" : "Hepsi küçük harf", fix: { label: f, value: f } } : null }
  return null
}
/** İmzanın doluluğu: { rate, left: [parça] } · gizlenen alan eksik sayılmaz, kişi öyle istemiştir */
export function fullness(me) {
  const want = ["photo", "name", "role", "phone", "mail", "linkedin"].filter((k) => !me.hidden.includes(k)), left = want.filter((k) => !(k === "photo" ? me.photo : me[k]) || (k in TIDY && hint(k, me[k], me)))
  return { rate: want.length ? 1 - left.length / want.length : 1, left }
}
