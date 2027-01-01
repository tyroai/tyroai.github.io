// Seçiciler: bütün hesaplar burada. Her biri durum değişmedikçe aynı nesneyi döndürür.
import { company, holiday, HOLIDAYS, ME, PEOPLE } from "@tyro/world"
import { addDays, clamp, daysBetween, hash, iso, parseIso, rng } from "@tyro/ui"
import { campaignSeed, requestSeed, store } from "./store.js"
import { BRAND0, D, DESIGN_KEYS, FIELD_KEYS, officeById, PRINTS0, seedOf, SEEDS, T } from "./world.js"

/** Duruma bağlı önbellek: aynı durumda aynı girdiye aynı nesne */
const memo = (fn) => { let at, m; return (...a) => { const s = store.get(); if (s !== at) { at = s; m = new Map() } const k = a.join("|"); if (!m.has(k)) m.set(k, fn(s, ...a)); return m.get(k) } }

// ── Kimlik ──
const resolve = (s, id, fields, design) => { const b = s.brand.companies[fields.companyId] ?? s.brand.companies.TYTC; return { ...design, palette: design.palette ?? b.palette, signature: design.signature ?? b.signature, card: design.card ?? b.card, art: design.art ?? b.art } }
const raw = (s, id) => { const z = seedOf(id), o = s.people[id] ?? {}; const fields = { ...z.fields, ...o.fields }; return { fields, design: resolve(s, id, fields, { ...z.design, ...o.design }), own: { ...z.design, ...o.design }, social: o.social ?? {} } }
const photoSrc = (s, key) => (key === "world" ? ME.photo : key ? s.photos[key] ?? null : null)
/** Tohum mühürlerinin içeriği marka kaydından değil, o günkü varsayılandan gelir */
const content0 = (id, seal) => { const z = seedOf(id), b = BRAND0.companies[z.fields.companyId]; return { ...z.fields, ...z.design, palette: b.palette, signature: b.signature, card: b.card, art: b.art, ...seal.was } }
/** Kişinin mühürleri, eskiden yeniye: [{ no, brandNo, at, by, reason, content }] */
export const sealsOf = memo((s, id = ME.id) => [...seedOf(id).seals.map((x) => ({ ...x, content: content0(id, x) })), ...(s.people[id]?.seals ?? [])])

const same = (a, b) => (a ?? null) === (b ?? null) || JSON.stringify(a) === JSON.stringify(b)
export const KEY_LABEL = { name: "Ad", role: "Unvan", roleEn: "İngilizce unvan", companyId: "Şirket", officeId: "Ofis", mail: "E-posta", phone: "Cep", ext: "Dahili", linkedin: "LinkedIn", photo: "Fotoğraf", palette: "Palet", signature: "İmza", card: "Kart", paper: "Kâğıt", art: "Sanat", seed: "Tohum", lang: "Dil", hidden: "Gizlenen", order: "Sıra", darkSafe: "Koyu zemin", banner: "Afiş", closing: "Kapanış" }
/** Kişinin düz kimliği: bütün yüzeyler yalnız bunu okur */
export const identity = memo((s, id = ME.id) => {
  const z = seedOf(id), { fields, design, own, social } = raw(s, id), c = company(fields.companyId), o = officeById(fields.officeId)
  const [first, ...rest] = fields.name.trim().split(/\s+/), list = sealsOf(id), seal = list[list.length - 1] ?? null
  const missing = s.brand.required.filter((k) => !({ company: true, office: true }[k] ?? fields[k]))
  const now = { ...fields, ...design }
  const changed = seal ? [...FIELD_KEYS, ...DESIGN_KEYS].filter((k) => !same(now[k], seal.content[k])) : []
  const behind = seal ? Math.max(0, s.brand.no - seal.brandNo) : 0, banner = bannerFor(id), late = expired(banner) && !design.hidden.includes("banner")
  return {
    id, slug: z.slug, isMe: id === ME.id, dept: z.person.dept, boss: z.person.boss, since: z.person.since,
    ...fields, first: first ?? "", last: rest.join(" "), photo: photoSrc(s, fields.photo), photoKey: fields.photo,
    company: c, companyName: c.short, legalName: c.name, web: c.web, office: o, city: o.city, address: o.address, officePhone: o.phone,
    ...design, own, social, required: s.brand.required, banner, bannerMode: design.banner,
    seal, missing, changed, behind, status: !seal || missing.length ? "eksik" : behind || changed.length || late ? "eski" : "guncel",
  }
})
/** Kayıttaki ham değer (mühür içeriği üretmek için) */
export const contentOf = (id = ME.id) => { const { fields, design } = raw(store.get(), id); return { ...fields, ...design } }
/** Kimliğin üstüne içerik giydir (eski mühür, paylaşılan adres): türeyen alanlar da yenilenir */
export function dress(i, c) {
  const n = { ...i, ...c }, co = company(n.companyId), o = officeById(n.officeId), [first, ...rest] = n.name.trim().split(/\s+/), key = "photo" in c ? c.photo : i.photoKey
  return { ...n, first: first ?? "", last: rest.join(" "), photo: photoSrc(store.get(), key), photoKey: key, company: co, companyName: co.short, legalName: co.name, web: co.web, office: o, city: o.city, address: o.address, officePhone: o.phone,
    ...("banner" in c ? { bannerMode: c.banner, banner: ["auto", "none"].includes(c.banner) ? null : campaign(c.banner) } : null) }
}
/** Eski bir mührü kimlik gibi oku: perdeyle karşılaştırma, sürüm önizlemesi */
export function identityAt(id, no) { const x = sealsOf(id).find((q) => q.no === no); return x ? { ...dress(identity(id), x.content), seal: x } : identity(id) }
/** Fark satırları: [{ key, label, from, to }] (from: son mühür, to: şimdi) */
export const changesOf = (id = ME.id) => { const i = identity(id), now = contentOf(id); return i.changed.map((key) => ({ key, label: KEY_LABEL[key], from: i.seal.content[key], to: now[key] })) }

// ── Ekip ──
export const STATUS = { guncel: "Güncel", eski: "Eski", eksik: "Eksik" }
/** İşaret koyu postada görünür mü: kendi zemininde, karonun içinde ya da zaten gizli */
export const darkOk = (i) => !!i.darkSafe || ["ters", "gecekart", "dijital"].includes(i.signature) || i.hidden.includes("mark")
/** İmzasında biten afiş duruyor mu (gizlediyse durmuyor) */
export const lateBanner = (i) => expired(i.banner) && !i.hidden.includes("banner")
/** Yayındaki hâlden farklı olan, günlük dille */
const NEW = { role: "Yeni unvan", phone: "Yeni telefon", name: "Yeni ad", companyId: "Yeni şirket", officeId: "Yeni ofis", mail: "Yeni e-posta", ext: "Yeni dahili", linkedin: "Yeni LinkedIn", photo: "Yeni fotoğraf", lang: "Yeni dil", banner: "Yeni afiş" }
/** Neden bu durumda, en önemlisi başta: [{ id, label, tip }] */
export const reasonsOf = (i) => {
  const fresh = [...new Set(i.changed.filter((k) => k !== "roleEn").map((k) => NEW[k] ?? "Yeni tasarım"))]
  return [
    !i.seal && ["muhursuz", "Hiç yayınlanmadı", "Bilgisi tamam, imzası hiç çıkmadı"], i.missing.includes("phone") && ["telefon", "Cep numarası yok", "Zorunlu alan boş"], i.missing.some((k) => k !== "phone") && ["alan", "Eksik alan", "Zorunlu alan boş"],
    fresh.length > 0 && [i.changed.includes("role") ? "unvan" : "taslak", fresh[0], `Yayındaki imzada eskisi yazıyor: ${fresh.join(", ").toLocaleLowerCase("tr")}`], lateBanner(i) && ["afis", "Eski afiş", `${i.banner.title} bitti, imzasında duruyor`], i.behind > 0 && ["marka", "Eski marka", "Marka yenilendi, yayındaki imza eskisiyle çıkmış"], !darkOk(i) && ["koyu", "Koyuda kayıp", "İşaret koyu postada görünmüyor"],
  ].filter(Boolean).map(([id, label, tip]) => ({ id, label, tip }))
}
export const team = memo(() => PEOPLE.map((p) => { const i = identity(p.id); return { ...i, reasons: reasonsOf(i) } }))
/** { total, guncel, eski, eksik, rate } · ids verilirse o kapsamda ("k1,k2") */
export const counts = memo((s, ids) => { const w = ids ? new Set(ids.split(",")) : null, l = team().filter((p) => !w || w.has(p.id)); const n = (k) => l.filter((p) => p.status === k).length; const guncel = n("guncel"); return { total: l.length, guncel, eski: n("eski"), eksik: n("eksik"), rate: l.length ? guncel / l.length : 0 } })
/** Marka mührünün yayılımı, günlük: [{ d, n, share }] mührün günü → bugün */
export const spread = memo((s) => {
  const got = PEOPLE.map((p) => sealsOf(p.id).find((x) => x.brandNo >= s.brand.no)?.at).filter(Boolean), days = clamp(daysBetween(parseIso(s.brand.at), T), 0, 400)
  return Array.from({ length: days + 1 }, (_, k) => { const d = iso(addDays(parseIso(s.brand.at), k)), n = got.filter((x) => x <= d).length; return { d, n, share: n / PEOPLE.length } })
})
export const requests = memo((s) => Object.values(requestSeed).map((r) => ({ ...r, ...s.requests[r.id] })).sort((a, b) => (a.at < b.at ? 1 : -1)))
export const pendingOf = (id) => requests().find((r) => r.personId === id && r.state === "pending") ?? null
/** Ömer'in karar vereceği talepler */
export const myRequests = () => requests().filter((r) => r.state === "pending" && r.approver === ME.name)
export const brand = () => store.get().brand
export const brandSeals = () => store.get().brandSeals

// ── Yüzeyler ──
export const SURFACES = [
  { id: "signature", label: "İmza", w: 600, h: 180, unit: "px" }, { id: "reply", label: "Yanıt imzası", w: 600, h: 60, unit: "px" },
  { id: "card-front", label: "Kart önü", w: 85, h: 55, unit: "mm", bleed: 3 }, { id: "card-back", label: "Kart arkası", w: 85, h: 55, unit: "mm", bleed: 3 },
  { id: "cover", label: "LinkedIn kapağı", w: 1584, h: 396, unit: "px" }, { id: "post", label: "Gönderi", w: 1200, h: 1200, unit: "px" },
  { id: "background", label: "Toplantı arkası", w: 1920, h: 1080, unit: "px" }, { id: "avatar", label: "Avatar", w: 800, h: 800, unit: "px" }, { id: "badge", label: "Yaka kartı", w: 54, h: 86, unit: "mm", bleed: 3 },
]
export const surface = (id) => SURFACES.find((x) => x.id === id)
/** Basılı kartı eskiten alanlar: bilgi. Renk ve tasarım değişince eldeki kart dağıtılmaya devam eder */
const PRINT_INFO = ["name", "role", "companyId", "officeId", "mail", "phone"]
/** Basılı karttaki eskiyen alanlar; boşsa bilgi geçerli. Kartvizit, Sor ve kişi merceği bu tek ölçütü okur */
export const stalePrint = memo((s, id = ME.id) => { const pr = PRINTS0.get(id), was = pr && sealsOf(id).find((x) => x.no === pr.sealNo)?.content, now = contentOf(id); return was ? PRINT_INFO.filter((k) => !same(now[k], was[k])) : [] })
/** Kişinin beş yüzeyi ve durumu: [{ id, label, state, sealNo, at }]; kart basıldığı sürümde kalır, bilgisi geçerliyse günceldir */
export const surfacesOf = memo((s, id) => { const i = identity(id), pr = PRINTS0.get(id); return ["signature", "cover", "background", "badge", "card-front"].map((k) => { const card = k === "card-front", x = card ? pr && { no: pr.sealNo, at: pr.at, brandNo: pr.brandNo } : i.seal; return { id: k, label: card ? "Kartvizit" : surface(k).label, sealNo: x?.no ?? null, at: x?.at ?? null, state: !x ? "eksik" : card ? (stalePrint(id).length ? "eski" : "guncel") : k !== "signature" && i.status === "eski" && !i.behind && !i.changed.length ? "guncel" : i.status } }) })
export const printOf = (id) => PRINTS0.get(id) ?? null
/** Kart okutmaları, 26 hafta: [{ d, n, saved }] */
export const scansOf = (id) => { const r = rng(`okutma:${id}`), base = id === ME.id ? 3.2 : r.between(0.2, 1.8); return Array.from({ length: 26 }, (_, k) => { const n = Math.max(0, Math.round(base * r.between(0.2, 1.5) + (id === ME.id && [6, 14, 21].includes(k) ? r.int(7, 12) : 0))); return { d: D(-7 * (25 - k)), n, saved: Math.min(n, Math.round(n * r.between(0.3, 0.7))) } }) }

// ── Kampanya ──
export const PHASE = { draft: "Taslak", planned: "Planlı", live: "Yayında", ended: "Bitti" }
const phase = (c, d = iso(T)) => (c.draft ? "draft" : d < c.start ? "planned" : d > c.end ? "ended" : "live")
export const expired = (c) => !!c && phase(c) === "ended"
export const campaigns = memo((s) => [...new Set([...Object.keys(campaignSeed), ...Object.keys(s.campaigns)])].filter((id) => !s.dropped.includes(id)).map((id) => { const c = { id, ...campaignSeed[id], ...s.campaigns[id] }; return { ...c, phase: phase(c) } }).sort((a, b) => (a.start < b.start ? -1 : 1)))
export const campaign = (id) => campaigns().find((c) => c.id === id) ?? null
const hits = (c, i) => (!c.target.companies.length || c.target.companies.includes(i.companyId)) && (!c.target.depts.length || c.target.depts.includes(i.dept))
const bare = (s, id) => { const z = seedOf(id); return { companyId: s.people[id]?.fields?.companyId ?? z.fields.companyId, dept: z.person.dept } }
/** O gün o kişinin imzasında duracak afiş (sabitlenmemişse): yüksek öncelik, eşitse sonra başlayan */
export const bannerOn = memo((s, id, d) => campaigns().filter((c) => phase(c, d) === "live" && hits(c, bare(s, id))).sort((a, b) => b.priority - a.priority || (a.start < b.start ? 1 : -1))[0] ?? null)
export const bannerFor = (id) => { const s = store.get(), mode = s.people[id]?.design?.banner ?? seedOf(id).design.banner; return mode === "none" ? null : mode === "auto" ? bannerOn(id, iso(T)) : campaign(mode) ?? bannerOn(id, iso(T)) }
/** Hedef kitle: kişi kimlikleri */
export const audience = memo((s, cid) => { const c = campaign(cid); return c ? PEOPLE.filter((p) => hits(c, bare(s, p.id))).map((p) => p.id) : [] })
/** Afişi şu an imzasında taşıyanlar */
export const carriers = memo((s, cid) => PEOPLE.filter((p) => bannerFor(p.id)?.id === cid && !identity(p.id).hidden.includes("banner")).map((p) => p.id))
/** Aynı kişide aynı güne düşen başka kampanyalar: [{ id, title, people, days }] */
export const overlaps = memo((s, cid) => { const c = campaign(cid); return campaigns().filter((x) => x.id !== cid && !x.draft && x.start <= c.end && x.end >= c.start).map((x) => { const w = new Set(audience(x.id)), people = audience(cid).filter((q) => w.has(q)).length; return { id: x.id, title: x.title, people, days: daysBetween(parseIso(x.start > c.start ? x.start : c.start), parseIso(x.end < c.end ? x.end : c.end)) + 1 } }).filter((x) => x.people) })
/** Günlük gönderim ve tıklama: [{ d, sent, clicks }] başlangıç → bugün ya da bitiş */
export const campaignDays = memo((s, cid) => {
  const c = campaign(cid)
  if (!c || c.draft || c.start > iso(T)) return []
  const r = rng(`tik:${cid}`), rate = 0.0045 + (hash(cid) % 60) / 10000, ids = audience(cid), out = []
  for (let d = parseIso(c.start), k = 0; iso(d) <= c.end && d <= T; d = addDays(d, 1), k++) {
    const key = iso(d), off = d.getDay() === 0 || d.getDay() === 6 || holiday(d), n = ids.filter((p) => bannerOn(p, key)?.id === cid).length
    const sent = Math.round(n * r.between(17, 25) * (off ? 0.07 : 1) * (key === iso(T) ? 0.5 : 1))
    out.push({ d: key, sent, clicks: Math.min(sent, Math.round(sent * rate * (0.55 + 0.9 * Math.exp(-k / 6)) * r.between(0.7, 1.3))) })
  }
  return out
})
/** { sent, clicks, rate, best: { d, clicks } } */
export const campaignTotals = memo((s, cid) => { const l = campaignDays(cid), sent = l.reduce((a, x) => a + x.sent, 0), clicks = l.reduce((a, x) => a + x.clicks, 0); return { sent, clicks, rate: sent ? clicks / sent : 0, best: l.reduce((a, x) => (x.clicks > (a?.clicks ?? -1) ? x : a), null) } })
/** Sıradaki resmî tatil: { name, start, end, days, campaign } (campaign: afişi varsa) */
export const nextHoliday = memo(() => {
  const all = [...HOLIDAYS].filter(([d]) => d > iso(T)).sort(([a], [b]) => (a < b ? -1 : 1)), now = holiday(T), first = all.find(([, n]) => n !== now)
  if (!first) return null
  const [start, name] = first; let end = start
  for (const [d, n] of all) if (n === name && d >= start && daysBetween(parseIso(start), parseIso(d)) < 5) end = d
  return { name, start, end, days: daysBetween(T, parseIso(start)), campaign: campaigns().find((c) => c.id === `bayram-${start}`) ?? null }
})
export { SEEDS, T }
