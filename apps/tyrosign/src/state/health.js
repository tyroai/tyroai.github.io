// İmza sağlığı: sekiz denetim gerçek imza HTML'i üzerinden ölçülür. fix() düzeltir ve geri alma işlevi döndürür.
import { person } from "@tyro/world"
import { contrast, pal } from "../brand/palettes.js"
import { signatureHtml } from "../signatures/index.js"
import { fold, num, slug } from "@tyro/ui"
import { releaseBanners, saveDark, setDesign, setFields } from "./actions.js"
import { darkOk, KEY_LABEL, lateBanner } from "./select.js"

const DARK = "#1f1f1f" // posta programlarının koyu zemini
const NOMINAL = { mark: 8, photo: 22, banner: 52, qr: 7, web: 1, linkedin: 1 } // gönderilen PNG/JPEG'in base64 ağırlığı, KB (ölçüldü)
/** Bayt: metin + görseller. Gerçek PNG/JPEG verisi olduğu gibi sayılır; önizleme SVG'si ve adresli görsel gönderilecek karşılığıyla */
export const weigh = (html) => { let extra = 0; const text = html.replace(/<img[^>]*>/g, (m) => { const src = m.match(/src="([^"]*)"/)?.[1] ?? ""; if (/^data:image\/(png|jpeg)/.test(src)) return m; extra += (NOMINAL[m.match(/data-part="(\w+)"/)?.[1]] ?? 8) * 1024; return m.replace(src, "") }); return text.length + extra }
const seen = new WeakMap()
/** [{ id, label, ok, value, fix: { label, run } | null }] sırası sabit, sekiz öğe */
export function healthOf(i) {
  if (seen.has(i)) return seen.get(i)
  const html = signatureHtml(i), p = pal(i.palette), wide = Math.max(0, ...[...html.matchAll(/width="(\d+)"/g)].map((m) => +m[1])), kb = weigh(html) / 1024
  const imgs = [...html.matchAll(/<img[^>]*>/g)].map((m) => m[0]), noAlt = imgs.filter((x) => !/alt="[^"]+"/.test(x)).length
  const ratio = Math.min(contrast(p.ink, p.ground), contrast(p.accentInk, p.ground), contrast(p.muted, p.ground))
  const has = (k) => !i.hidden.includes(k), badMail = has("mail") && !/^[a-z0-9._-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(i.mail), badTel = has("phone") && i.phone && i.phone.replace(/\D/g, "").length < 11, badIn = has("linkedin") && i.linkedin && !/^linkedin\.[a-z]+\/in\/[\w-]+$/.test(i.linkedin)
  const hidden = i.required.filter((k) => i.hidden.includes(k)), need = [...i.missing, ...hidden], late = lateBanner(i)
  const mark = contrast(p.accent, DARK), dark = darkOk(i)
  const out = [
    { id: "genislik", label: "Genişlik", ok: wide <= 600, value: `${wide} px`, fix: { label: "Markanınkine dön", run: () => setDesign(i.id, { signature: null }) } },
    { id: "agirlik", label: "Ağırlık", ok: kb <= 100, value: `${num(kb)} KB`, fix: { label: "Fotoğrafı çıkar", run: () => setDesign(i.id, { hidden: [...i.hidden, "photo"] }, "Fotoğraf gizlendi") } },
    { id: "kontrast", label: "Kontrast", ok: ratio >= 4.5, value: `${num(ratio, 1)}:1`, fix: { label: "Markanınkine dön", run: () => setDesign(i.id, { palette: null }) } },
    { id: "altmetin", label: "Alt metin", ok: !noAlt, value: noAlt ? `${noAlt} eksik` : `${imgs.length} görsel`, fix: { label: "Markanınkine dön", run: () => setDesign(i.id, { signature: null }) } },
    { id: "baglanti", label: "Bağlantı", ok: !badMail && !badTel && !badIn, value: badMail ? "E-posta bozuk" : badTel ? "Cep bozuk" : badIn ? "LinkedIn bozuk" : "Sağlam", fix: { label: "Kadrodan al", run: () => { const w = person(i.id); return setFields(i.id, { ...(badMail ? { mail: w.mail } : null), ...(badTel ? { phone: w.phone } : null), ...(badIn ? { linkedin: `linkedin.example/in/${slug(fold(i.name))}` } : null) }, "Bağlantı onarıldı") } } },
    { id: "zorunlu", label: "Zorunlu alan", ok: !need.length, value: need.length ? need.map((k) => KEY_LABEL[k] ?? "Şirket").join(", ") : "Tamam", fix: { label: hidden.length ? "Göster" : "Kadrodan al", run: () => (hidden.length ? setDesign(i.id, { hidden: i.hidden.filter((k) => !hidden.includes(k)) }, "Alan gösteriliyor") : setFields(i.id, Object.fromEntries(i.missing.map((k) => [k, person(i.id)[k] ?? ""])), "Alan tamamlandı")) } },
    { id: "afis", label: "Afiş tarihi", ok: !late, value: late ? "Bitti" : i.banner ? "Yayında" : "Afiş yok", fix: { label: "Yenisine geç", run: () => releaseBanners([i.id]) } },
    { id: "koyu", label: "Koyu tema", ok: dark, value: !has("mark") ? "İşaret gizli" : dark ? "Kendi zemininde" : `İşaret ${num(mark, 1)}:1`, fix: { label: "Zemine al", run: () => saveDark([i.id]) } },
  ].map((c) => (c.ok ? { ...c, fix: null } : c))
  seen.set(i, out)
  return out
}
/** 0..8 sağlam denetim sayısı */
export const healthScore = (i) => healthOf(i).filter((c) => c.ok).length
