// Eylemler: hepsi yalnız kendi değişikliğini geri alan bir işlev döndürür → toast("…", { undo })
import { ME, person } from "@tyro/world"
import { iso } from "@tyro/ui"
import { change, store } from "./store.js"
import { tidy } from "./tidy.js"
import { DESIGN_KEYS, FIELD_KEYS, roleEn, seedOf, T } from "./world.js"
import { campaign, campaigns, contentOf, identity, KEY_LABEL, lateBanner, nextHoliday, requests, sealsOf, team } from "./select.js"

const put = (s, id, part, patch) => { const p = s.people[id] ?? {}; return { ...s, people: { ...s.people, [id]: { ...p, [part]: { ...p[part], ...patch } } } } }
const each = (s, ids, f) => ids.reduce((a, id) => f(a, id), s)

// ── Kişi ──
let typing = null
/** Yazarken: her tuşta çağrılır, bütün yüzeyler anında değişir, geçmişe yazılmaz */
export function typeField(id, key, value) {
  if (typing?.id !== id || typing?.key !== key) typing = { id, key, from: store.get() }
  store.set((s) => put(s, id, "fields", { [key]: value, ...(key === "role" && roleEn(value) ? { roleEn: roleEn(value) } : null) }))
}
/** Yazma bitti (odak çıkınca, Enter): tek adım olarak geçmişe girer. Boş ad kabul edilmez. Geri alma işlevi ya da null */
export function commitField(id, key) {
  const t = typing; typing = null
  if (!t || t.id !== id || t.key !== key) return null
  const v = tidy(key, contentOf(id)[key]).trim(), old = t.from.people[id]?.fields?.[key] ?? seedOf(id).fields[key]
  if (v === old || (key === "name" && !v)) { store.set(() => t.from); return null }
  return change(`${KEY_LABEL[key]} değişti`, (s) => put(s, id, "fields", { [key]: v }), t.from)
}
/** Tek seferde alan yaz: setFields("k1", { phone: "…" }) */
export const setFields = (id, patch, label) => change(label ?? `${Object.keys(patch).map((k) => KEY_LABEL[k]).join(", ")} değişti`, (s) => put(s, id, "fields", { ...(patch.role && !("roleEn" in patch) && roleEn(patch.role) ? { roleEn: roleEn(patch.role) } : null), ...patch }))
/** Renk çarkını çevirirken: bütün yüzeyler canlı değişir, geçmişe yazılmaz. Bırakınca keepDesign tek adım yazar, dropDesign vazgeçer */
let trying = null
export function tryDesign(id, patch) { trying ??= store.get(); store.set((s) => put(s, id, "design", patch)) }
export function keepDesign(id, patch, label) { const from = trying ?? store.get(); trying = null; return change(label, (s) => put(s, id, "design", patch), from) }
export function dropDesign() { if (trying) store.set(() => trying); trying = null }
/** palette · signature · card · paper · art · seed · lang · darkSafe · banner ("auto"|"none"|kampanya kimliği) · order. null → marka varsayılanı */
export const setDesign = (id, patch, label) => change(label ?? `${KEY_LABEL[Object.keys(patch)[0]]} değişti`, (s) => put(s, id, "design", patch))
/** Alanı gizle ya da göster (role, company, phone, office, mail, web, linkedin, address, photo, banner, mark) */
export const toggleHidden = (id, part) => { const h = identity(id).hidden; return setDesign(id, { hidden: h.includes(part) ? h.filter((x) => x !== part) : [...h, part] }, h.includes(part) ? "Gösteriliyor" : "Gizlendi") }
/** Sırada bir yukarı (-1) ya da aşağı (1) */
export function moveOrder(id, part, by) { const o = [...identity(id).order], i = o.indexOf(part), j = i + by; if (i < 0 || j < 0 || j >= o.length) return null; [o[i], o[j]] = [o[j], o[i]]; return setDesign(id, { order: o }, "Sıra değişti") }
/** Sosyal yüzeyin kendi ayarı: { art, seed, palette, title, sub }; null alan kimlikten gelir. surfaceId: cover | post | background | avatar */
export const setSocial = (id, surfaceId, patch, label = "Görsel değişti") => change(label, (s) => put(s, id, "social", { [surfaceId]: { ...s.people[id]?.social?.[surfaceId], ...patch } }))
/** Zar: yeni tohum */
export const reseed = (id, surfaceId) => { const seed = `${identity(id).slug}-${Math.random().toString(36).slice(2, 7)}`; return surfaceId ? setSocial(id, surfaceId, { seed }, "Yeni eser") : setDesign(id, { seed }, "Yeni eser") }
/** Dosyadan fotoğraf: 320 px kareye kırpılır (cx, cy: 0..1 kadraj), saklanır */
export async function setPhoto(id, file, { cx = 0.5, cy = 0.4 } = {}) {
  const bmp = await createImageBitmap(file), n = Math.min(bmp.width, bmp.height), c = document.createElement("canvas")
  c.width = c.height = 320
  c.getContext("2d").drawImage(bmp, (bmp.width - n) * cx, (bmp.height - n) * cy, n, n, 0, 0, 320, 320)
  const url = c.toDataURL("image/jpeg", 0.86), key = `p${Date.now().toString(36)}`
  return change("Fotoğraf değişti", (s) => put({ ...s, photos: { ...s.photos, [key]: url } }, id, "fields", { photo: key }))
}
export const clearPhoto = (id) => setFields(id, { photo: "" }, "Fotoğraf kaldırıldı")

// ── Mühür ──
const press = (s, id, reason, content) => { const list = sealsOf(id), no = Math.max(0, ...list.map((x) => x.no), ...(s.people[id]?.seals ?? []).map((x) => x.no)) + 1; const p = s.people[id] ?? {}; return { ...s, people: { ...s.people, [id]: { ...p, seals: [...(p.seals ?? []), { no, brandNo: s.brand.no, at: iso(T), time: Date.now(), by: ME.name, reason, content }] } } } }
/** Kimliği yayımla → { no, undo }. Eksik zorunlu alan varsa null (önce onu tamamla) */
export function seal(id = ME.id, reason) {
  if (identity(id).missing.length) return null
  const undo = change("Mühürlendi", (s) => press(s, id, reason ?? "Yeni sürüm", contentOf(id)))
  return { no: identity(id).seal.no, undo }
}
/** Toplu mühür: eksiği olanlar atlanır → { done: [id], skipped: [id], undo } */
export function sealPeople(ids, reason = "Toplu yenileme") {
  const done = ids.filter((id) => !identity(id).missing.length), skipped = ids.filter((id) => !done.includes(id))
  return { done, skipped, undo: done.length ? change(`${done.length} kişi mühürlendi`, (s) => each(s, done, (a, id) => press(a, id, reason, contentOf(id)))) : null }
}
/** İmzayı güncel yap: süresi geçen afişi yenisine geçirir ve yeni hâlini yayına alır, tek adımda geri alınır. Zorunlu alanı boş olan atlanır → { done, skipped, undo } */
export function refresh(ids) {
  const done = ids.filter((id) => !identity(id).missing.length), from = store.get(), late = new Set(done.filter((id) => lateBanner(identity(id))))
  if (!done.length) return { done, skipped: ids, undo: null }
  store.set((s) => each(s, done, (a, id) => (late.has(id) ? put(a, id, "design", { banner: "auto" }) : a)))
  const content = new Map(done.map((id) => [id, contentOf(id)]))
  return { done, skipped: ids.filter((id) => !done.includes(id)), undo: change(`${done.length} imza güncellendi`, (s) => each(s, done, (a, id) => press(a, id, late.has(id) ? "Yeni afiş" : "Yeni sürüm", content.get(id))), from) }
}
const spread2 = (c) => [Object.fromEntries(FIELD_KEYS.map((k) => [k, c[k]])), Object.fromEntries(DESIGN_KEYS.map((k) => [k, c[k]]))]
/** Eski mührün içeriğini yeni mühür olarak yayımla → { no, undo } */
export function revertTo(id, no) {
  const x = sealsOf(id).find((q) => q.no === no)
  if (!x) return null
  const [f, d] = spread2(x.content), undo = change(`${no}. sürüme dönüldü`, (s) => press(put(put(s, id, "fields", f), id, "design", d), id, `${no}. sürümden`, x.content))
  return { no: identity(id).seal.no, undo }
}
/** Mühürlenmemiş değişiklikleri at, yayındaki hâle dön */
export function discardDraft(id = ME.id) { const i = identity(id); if (!i.seal || !i.changed.length) return null; const [f, d] = spread2(i.seal.content); return change("Yayındaki hâle dönüldü", (s) => put(put(s, id, "fields", f), id, "design", d)) }

// ── Marka ──
/** palette | signature | card | art. Kişilerin kendi seçimi bu alanda kalkar: marka herkese yansır */
export const setCompany = (companyId, patch, label = "Marka değişti") => change(label, (s) => {
  const ids = team().filter((p) => p.companyId === companyId && Object.keys(patch).some((k) => p.own[k] != null)).map((p) => p.id), off = Object.fromEntries(Object.keys(patch).map((k) => [k, null]))
  return { ...each(s, ids, (a, id) => put(a, id, "design", off)), brand: { ...s.brand, companies: { ...s.brand.companies, [companyId]: { ...s.brand.companies[companyId], ...patch } } } }
})
/** Zorunlu alanı aç ya da kapat (ad hep zorunlu) */
export const toggleRequired = (key) => (key === "name" ? null : change("Zorunlu alan değişti", (s) => ({ ...s, brand: { ...s.brand, required: s.brand.required.includes(key) ? s.brand.required.filter((k) => k !== key) : [...s.brand.required, key] } })))
/** Yeni marka mührü: numara artar, herkes bir geride kalır → { no, undo } */
export function sealBrand(reason = "Marka güncellendi") { const no = store.get().brand.no + 1; return { no, undo: change(`Marka sürümü ${no}`, (s) => ({ ...s, brand: { ...s.brand, no, at: iso(T) }, brandSeals: [...s.brandSeals, { no, at: iso(T), by: ME.name, reason }] })) } }

// ── Talep ve hatırlatma ──
/** Unvan talebine karar ver; onaylanınca kişinin unvanı değişir (mühür ister) */
export function decide(reqId, ok) {
  const r = requests().find((x) => x.id === reqId)
  if (!r || r.state !== "pending") return null
  return change(ok ? "Onaylandı" : "Reddedildi", (s) => { const n = { ...s, requests: { ...s.requests, [reqId]: { state: ok ? "approved" : "rejected", decidedAt: iso(T) } } }; return ok ? put(n, r.personId, "fields", { role: r.to, roleEn: roleEn(r.to) || identity(r.personId).roleEn }) : n })
}
/** Hatırlatma: posta programında hazır taslak açılacak adresi döndürür, gönderildi DEMEZ → { href, undo } */
export function remind(ids) {
  const to = ids.map((id) => identity(id).mail).join(","), q = (t) => encodeURIComponent(t)
  const undo = change("Hatırlatma hazır", (s) => ({ ...s, reminded: { ...s.reminded, ...Object.fromEntries(ids.map((id) => [id, iso(T)])) } }))
  return { href: `mailto:?bcc=${to}&subject=${q("İmzanı yenile")}&body=${q("Merhaba,\n\nİmzan markanın son sürümünün gerisinde kaldı. tyro Sign'ı açıp Mühürle'ye basman yeterli.\n\nTeşekkürler,\n" + identity(ME.id).name)}`, undo }
}
export const remindedAt = (id) => store.get().reminded[id] ?? null

// ── Kampanya ──
export const setCampaign = (id, patch, label = "Afiş değişti") => change(label, (s) => ({ ...s, campaigns: { ...s.campaigns, [id]: { ...s.campaigns[id], ...patch } } }))
/** → { id, undo } */
export function addCampaign(c = {}) {
  const n = new Date(T), id = c.id ?? `afis-${Date.now().toString(36)}`, at = (k) => iso(new Date(n.getFullYear(), n.getMonth(), n.getDate() + k))
  const full = { id, title: "Yeni afiş", titleEn: "New banner", cta: "Bak", ctaEn: "See", url: "https://tyro.example/", start: at(7), end: at(21), target: { companies: [], depts: [] }, priority: 1, layout: "sol", palette: identity(ME.id).palette, art: identity(ME.id).art, seed: id, owner: ME.name, draft: true, ...c }
  return { id, undo: change("Afiş eklendi", (s) => ({ ...s, dropped: s.dropped.filter((x) => x !== id), campaigns: { ...s.campaigns, [id]: full } })) }
}
export const removeCampaign = (id) => change("Afiş kaldırıldı", (s) => ({ ...s, dropped: [...s.dropped, id] }))
/** Sıradaki tatil için hazır afiş → { id, undo } (varsa undo: null) */
export function makeHolidayCampaign() {
  const h = nextHoliday()
  if (!h) return null
  if (h.campaign) return { id: h.campaign.id, undo: null }
  const d = new Date(h.start); d.setDate(d.getDate() - 3)
  const fest = h.name === "Yılbaşı" ? ["Işığı bol bir yıl olsun", "A year full of light"] : [`${h.name.replace(/Bayramı$/, "Bayramınız")} kutlu olsun`, "Warm holiday wishes"]
  return addCampaign({ id: `bayram-${h.start}`, title: fest[0], titleEn: fest[1], cta: "", ctaEn: "", start: iso(d), end: h.end, priority: 3, layout: "orta", palette: /Ramazan|Kurban/.test(h.name) ? "cini" : "muhur", art: /Ramazan|Kurban/.test(h.name) ? "cini" : "demet", draft: false })
}

// ── TYRO'nun toplu düzeltmeleri: düzeltir; yalnız bu yüzden geride kalanı aynı adımda mühürler ──
function fix(ids, label, keys, patch) {
  const clean = new Set(ids.filter((id) => { const i = identity(id); return i.seal && !i.behind && i.changed.every((k) => keys.includes(k)) }))
  const from = store.get()
  store.set((s) => each(s, ids, (a, id) => { const [part, p] = patch(id); return put(a, id, part, p) }))
  const ready = ids.filter((id) => clean.has(id) && !identity(id).missing.length), content = new Map(ready.map((id) => [id, contentOf(id)]))
  return change(label, (s) => each(s, ready, (a, id) => press(a, id, label, content.get(id))), from)
}
/** Eksik cepleri ortak kadrodan tamamla */
export const fillPhones = (ids) => fix(ids, "Telefonlar tamamlandı", ["phone"], (id) => ["fields", { phone: person(id).phone }])
/** Süresi geçen sabit afişi bırak, yayındakine geç */
export const releaseBanners = (ids = team().filter(lateBanner).map((p) => p.id)) => fix(ids, "Afişler yenilendi", ["banner"], () => ["design", { banner: "auto" }])
/** İşareti koyu postada kendi zeminine al */
export const saveDark = (ids) => fix(ids, "Koyu tema onarıldı", ["darkSafe"], () => ["design", { darkSafe: true }])
export { campaign, campaigns }
