// Rehber kartı (vCard 3.0): iPhone ve Android rehberi doğrudan açar. Virgül ve satır sonu kaçırılır, uzun satır 75 baytta katlanır.
import { downloadBlob } from "@tyro/ui"
import { cardUrl } from "../state/index.js"

const q = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1")
const enc = new TextEncoder()
/** Satırı katla: çok baytlı harf ortadan bölünmez */
const fold = (l) => { let out = "", n = 0; for (const c of l) { const k = enc.encode(c).length; if (n + k > 74) { out += "\r\n "; n = 1 } out += c; n += k } return out }
/** Fotoğraf → 240 px JPEG, base64 */
async function photo64(url) {
  const img = new Image(); img.crossOrigin = "anonymous"; img.src = url; await img.decode()
  const c = document.createElement("canvas"); c.width = c.height = 240
  c.getContext("2d").drawImage(img, 0, 0, 240, 240)
  return c.toDataURL("image/jpeg", 0.85).split(",")[1]
}
/** Kimlik → vCard metni. Gizlenen alan karta girmez. */
export async function vcardOf(i) {
  const has = (k) => !i.hidden.includes(k), role = i.lang === "en" ? i.roleEn || i.role : i.role, o = i.office, street = String(o.address ?? "").replace(new RegExp(`\\s*[/,]\\s*${i.city}\\s*$`), "")
  const pic = i.photo && has("photo") ? await photo64(i.photo).catch(() => null) : null
  return [
    "BEGIN:VCARD", "VERSION:3.0", `N:${q(i.last)};${q(i.first)};;;`, `FN:${q(i.name)}`, `ORG:${q(i.legalName)};${q(i.dept)}`, `TITLE:${q(role)}`,
    i.phone && has("phone") && `TEL;TYPE=CELL,VOICE,PREF:${i.phone.replace(/[^\d+]/g, "")}`, has("office") && `TEL;TYPE=WORK,VOICE:${i.officePhone.replace(/[^\d+]/g, "")}${i.ext ? `,${i.ext}` : ""}`,
    `EMAIL;TYPE=INTERNET,WORK:${q(i.mail)}`, has("address") && `ADR;TYPE=WORK:;;${q(street)};;${q(i.city)};${q(o.zip)};${q(o.country)}`,
    `URL:https://${i.web}`, `item1.URL:${cardUrl(i.id)}`, "item1.X-ABLabel:Dijital kart", i.linkedin && has("linkedin") && `X-SOCIALPROFILE;TYPE=linkedin:https://${i.linkedin}`,
    pic && `PHOTO;ENCODING=b;TYPE=JPEG:${pic}`, `REV:${new Date().toISOString().slice(0, 19)}Z`, "END:VCARD",
  ].filter(Boolean).map(fold).join("\r\n") + "\r\n"
}
export async function saveVcf(i) { const name = `${i.slug}.vcf`; downloadBlob(new Blob([await vcardOf(i)], { type: "text/vcard;charset=utf-8" }), name); return name }
