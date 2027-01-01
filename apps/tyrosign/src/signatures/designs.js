// On imzanın kuruluşu. Kural: yalnız <table>, satır içi stil, sistem yazı tipi, sabit genişlik ≤ 600; eski Outlook'ta da aynı durur.
import { pal } from "../brand/palettes.js"
import { tall } from "./images.js"
import { cardPlan, codePlan, facePlan, split } from "./plan.js"

export const SANS = "'Segoe UI', Helvetica, Arial, sans-serif", LIGHT = "'Segoe UI Light', 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif", SERIF = "Georgia, 'Times New Roman', serif"
export const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
export const T = (w, rows, o = "") => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${w ? ` width="${w}"` : ""} style="border-collapse:collapse;${w ? `width:${w}px;` : ""}${o}">${rows}</table>`
const S = (font, size, line, color, more = "") => `font-family:${font};font-size:${size}px;line-height:${line}px;mso-line-height-rule:exactly;color:${color};${more}`
const td = (css, body, a = "") => `<td${a ? ` ${a}` : ""} style="padding:0;${css}">${body}</td>`
const tr = (...c) => `<tr>${c.join("")}</tr>`
/** Boşluk satırı: Outlook boş hücreyi şişirmesin */
const gap = (h, css = "", span = 1) => `<tr><td height="${h}"${span > 1 ? ` colspan="${span}"` : ""} style="padding:0;height:${h}px;font-size:0;line-height:0;${css}">&nbsp;</td></tr>`
/** Ara hücre: iç boşluk yerine; Outlook ile tarayıcı aynı ölçer */
const sp = (w, a = "") => `<td width="${w}"${a ? ` ${a}` : ""} style="padding:0;width:${w}px;font-size:0;line-height:0"><div style="width:${w}px;font-size:0;line-height:0">&nbsp;</div></td>`
export const img = (part, src, w, h, alt, css = "") => `<img data-part="${part}" src="${src}" width="${w}" height="${h}" alt="${esc(alt)}" style="display:block;border:0;${css}">`
const link = (r, color, css = "") => (r.href ? `<a href="${esc(r.href)}" style="color:${color};text-decoration:none;${css}">${esc(r.text)}</a>` : css ? `<span style="${css}">${esc(r.text)}</span>` : esc(r.text))
/** Numara ve adres satırı bölünmez; unvan ve şirket uzarsa alta iner */
const whole = (r) => (["role", "company"].includes(r.part) ? "" : "white-space:nowrap;")
const SEP = "&nbsp;&nbsp; ", DOT = "&nbsp;&nbsp;&middot;&nbsp; "
const bit = (r, color, css = "") => `<span data-part="${r.part}" style="${whole(r)}color:${color}">${link(r, color, css)}</span>`
const name = (i, css) => td(css, esc(i.name), 'data-part="name"')
/** Çerçeveli kart: kenarı ince, köşesi yuvarlak; klasik Outlook köşeyi düz çizer, ölçü değişmez */
const frame = (w, p, rows, r, ground = "#ffffff") => T(w, rows, `border-collapse:separate;border-spacing:0;border:1px solid ${p.line};border-radius:${r}px;background-color:${ground}`).replace("<table ", `<table bgcolor="${ground}" `)
/** Künye satırları: sığdıkça yan yana, uzun olan tek başına */
const pack = (l, max) => l.reduce((o, r) => { const last = o[o.length - 1], n = last ? last.reduce((a, x) => a + x.text.length + 4, 0) + r.text.length : 99; if (n <= max) last.push(r); else o.push([r]); return o }, [])
/** Satırları iki sütuna böl: kısa olanlar yan yana, adres hep tek başına */
const halves = (l) => { const wide = l.filter((r) => r.part === "address"), n = l.filter((r) => r.part !== "address"); return [n.filter((_, k) => k % 2 === 0), n.filter((_, k) => k % 2), wide] }

export const DRAW = {
  // İki yana açılan eksen: solda kim, sağda nasıl ulaşılır, arada işaretten dökülen ışık
  cizgi({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), L = full ? 272 : 170
    if (!full) return T(420, tr(td("", T(0, tr(name(i, S(SANS, 14, 19, p.ink, "font-weight:600;text-align:right"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 12, 17, p.accentInk, "text-align:right"), link(r, p.accentInk), 'data-part="role"'))).join("")), `width="${L}" align="right" valign="middle"`), sp(14) + td("", on("mark") ? img("mark", im.mark, 26, 26, i.companyName) : "&nbsp;", 'width="26" valign="middle"') + sp(14), td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "company"), ...how].map((r) => bit(r, p.muted)).join("<br>"), 'valign="middle"')))
    return T(580, tr(
      td("", T(0, tr(name(i, S(LIGHT, 25, 32, p.ink, "font-weight:300;letter-spacing:-0.4px;text-align:right"))) + who.map((r) => tr(td(r.part === "role" ? S(SANS, 14, 22, p.accentInk, "text-align:right") : S(SANS, 11, 16, p.muted, "padding-top:7px;text-align:right"), link(r, p.accentInk), `data-part="${r.part}"`))).join("")), `width="${L}" align="right" valign="top"`),
      td("", img("mark", im.mark, 46, 132, i.companyName), 'width="46" valign="top"'),
      td("padding-top:4px", T(0, how.map((r) => tr(td(S(SANS, 12, 20, p.ink), link(r, p.ink), `data-part="${r.part}"`))).join("")), 'valign="top"')))
  },
  // Kitabın son sayfası: ortalanmış, serifli, tek nefeste okunan künye
  kunye({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), dot = `<span style="color:${p.accent}">${DOT}</span>`, c = 'align="center"'
    if (!full) return T(400, tr(td(S(SERIF, 14, 20, p.ink), `<span data-part="name">${esc(i.name)}</span>${who.map((r) => `<span style="color:${p.muted}">, ${bit(r, p.muted, "font-style:italic")}</span>`).join("")}`)) + tr(td(S(SERIF, 12, 19, p.muted), how.map((r) => bit(r, p.muted)).join(dot))))
    return T(460, (on("mark") ? tr(td("padding-bottom:12px", img("mark", im.mark, 34, 34, i.companyName, "margin:0 auto"), c)) : "") + tr(name(i, S(SERIF, 24, 30, p.ink, "text-align:center")))
      + tr(td(S(SERIF, 14, 22, p.accentInk, "text-align:center"), who.filter((r) => r.part === "role").map((r) => link(r, p.accentInk, "font-style:italic")).join(""), `data-part="role"`)) + gap(10)
      + tr(td("", T(28, tr(`<td height="1" bgcolor="${p.accent}" style="padding:0;height:1px;font-size:0;line-height:0;background-color:${p.accent}">&nbsp;</td>`), "margin:0 auto"), c)) + gap(10)
      + who.filter((r) => r.part === "company").map((r) => tr(td(S(SERIF, 12, 20, p.ink, "text-align:center"), link(r, p.ink), 'data-part="company"'))).join("")
      + pack(how, 56).map((l) => tr(td(S(SERIF, 12, 21, p.muted, "text-align:center"), l.map((r) => bit(r, p.muted)).join(dot)))).join(""))
  },
  // Önce yüz: ışığı tutulmuş dairede portre, yanında iri ad
  portre({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), face = (s) => (on("photo") ? td("", img("photo", im.photo, s, s, i.name, `border-radius:${s / 2}px`), `width="${s}" valign="middle"`) + sp(s > 60 ? 28 : 14) : "")
    if (!full) return T(360, tr(face(46), td("", T(0, tr(name(i, S(SANS, 15, 20, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, p.muted)).join(DOT)))), 'valign="middle"')))
    const [a, b, wide] = halves(how), col = (l, w) => td("", T(0, l.map((r) => tr(td(S(SANS, 12, 20, p.ink), link(r, p.ink), `data-part="${r.part}"`))).join("")), `width="${w}" valign="top"`)
    return T(560, tr(face(128), td("", T(0,
      tr(name(i, S(SANS, 28, 34, p.ink, "font-weight:600;letter-spacing:-0.8px"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 15, 24, p.accentInk), link(r, p.accentInk), 'data-part="role"'))).join("") + gap(10)
      + tr(td("", T(0, tr(col(a, 196) + sp(14), col(b, 180))))) + wide.map((r) => tr(td(S(SANS, 12, 20, p.muted), link(r, p.muted), 'data-part="address"'))).join("")
      + who.filter((r) => r.part === "company").map((r) => tr(td("padding-top:8px", T(0, tr(on("mark") ? td("", img("mark", im.mark, 18, 18, i.companyName), 'width="18" valign="middle"') + sp(8) : "", td(S(SANS, 11, 18, p.muted), link(r, p.muted), 'data-part="company" valign="middle"')))))).join("")), 'valign="middle"')))
  },
  // Gece hâli: vurgu karosundan taşan işaret, koyu zeminde açık yazı
  ters({ i, rows, im, full, on }) {
    const p = pal(i.palette, true), [who, how] = split(rows), bg = `bgcolor="${p.ground}"`
    if (!full) return T(440, tr(on("mark") ? td("", img("mark", im.mark, 44, 44, i.companyName), `width="44" valign="top" bgcolor="${pal(i.palette).accent}"`) : "", td(`background-color:${p.ground};padding:0 16px;${S(SANS, 13, 20, p.ink)}`, `<b data-part="name" style="font-weight:600;color:${p.ink}">${esc(i.name)}</b>${SEP}${[...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP)}`, `${bg} height="44" valign="middle"`)))
    const w = on("mark") ? 124 : 0, rest = how.filter((r) => r.part !== "address"), low = [...who.filter((r) => r.part === "company").map((r) => ({ ...r, text: i.companyName })), ...how.filter((r) => r.part === "address")]
    return T(600, tr(w ? td(`background-color:${pal(i.palette).accent}`, img("mark", im.mark, 124, tall(i), i.companyName), `width="124" valign="top" bgcolor="${pal(i.palette).accent}"`) : "", sp(26, bg),
      td(`background-color:${p.ground};padding:10px 0`, T(0, tr(name(i, S(SANS, 24, 30, p.ink, "font-weight:600;letter-spacing:-0.4px"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 14, 21, p.accentInk), link(r, p.accentInk), 'data-part="role"'))).join("") + low.map((r, k) => tr(td(S(SANS, 11, 16, p.muted, k ? "" : "padding-top:10px"), link(r, p.muted), `data-part="${r.part}"`))).join("")), `width="${362 - w}" height="${tall(i)}" valign="middle" ${bg}`), sp(12, bg),
      td(`background-color:${p.ground}`, T(0, rest.map((r) => tr(td(S(SANS, 12, 20, p.ink), link(r, p.ink), `data-part="${r.part}"`))).join("")), `width="188" height="${tall(i)}" valign="middle" ${bg}`), sp(12, bg)), `background-color:${p.ground}`)
  },
  // Önce afiş: duyuru varsa o, yoksa kişinin kendi eseri; altında üç sütun künye
  afis({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows)
    if (!full) return T(320, tr(td("", img("mark", im.strip, 320, 10, i.companyName))) + gap(8) + tr(td(S(SANS, 13, 20, p.ink), `<b data-part="name" style="font-weight:600">${esc(i.name)}</b>${SEP}${[...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, p.muted)).join(SEP)}`)))
    const n = how.filter((r) => r.part !== "address"), a = n.filter((r) => ["phone", "office"].includes(r.part)), b = n.filter((r) => !["phone", "office"].includes(r.part)), wide = how.filter((r) => r.part === "address"), col = (l, w, last) => td(last ? "" : "padding-right:16px", T(0, l.map((r) => tr(td(S(SANS, 12, 20, p.ink, whole(r)), link(r, p.ink), `data-part="${r.part}"`))).join("")), `width="${w}" valign="top"`)
    const head = i.banner && on("banner") && im.banner ? `<a href="${esc(i.banner.url)}">${img("banner", im.banner, 600, 150, i.lang === "en" ? i.banner.titleEn : i.banner.title)}</a>` : img("mark", im.strip, 600, 120, i.companyName)
    return T(600, tr(td("", head, 'colspan="3"')) + gap(16, "", 3) + tr(td("padding-right:16px", T(0, tr(name(i, S(SANS, 19, 24, p.ink, "font-weight:600;letter-spacing:-0.3px"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 13, 20, p.accentInk), link(r, p.accentInk), 'data-part="role"'))).join("")), 'width="250" valign="top"'), col(a, 160), col(b, 190, true))
      + [...who.filter((r) => r.part === "company"), ...wide].map((r) => tr(td(S(SANS, 11, 17, p.muted, r.part === "company" ? "padding-top:8px" : ""), link(r, p.muted), `data-part="${r.part}" colspan="3"`))).join(""))
  },
  // Yalnız iki satır: söylenmesi gereken kadar. Sıradaki ilk üç bilgi görünür
  fisilti({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), orb = on("mark") ? td("padding-top:7px", img("mark", im.mark, 10, 10, i.companyName), 'width="10" valign="top"') + sp(10) : ""
    const first = td(S(SANS, 14, 22, p.ink), `<span data-part="name" style="font-weight:600">${esc(i.name)}</span>${(full ? who : [...who.filter((r) => r.part === "role"), ...how]).map((r) => `<span style="color:${p.muted}">, ${bit(r.part === "company" ? { ...r, text: i.companyName } : r, p.muted)}</span>`).join("")}`)
    return T(full ? 460 : 340, tr(orb, first) + (full ? tr(orb ? sp(10) + sp(10) : "", td(S(SANS, 12, 20, p.muted), how.slice(0, 3).map((r) => bit(r, p.accentInk)).join("&nbsp;&nbsp;&nbsp;&nbsp; "))) : ""))
  },
  // Kartvizitin kendisi: solda boydan boya portre, sağda tek eksende ad ve ikonlu bilgiler
  kartvizit({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows)
    if (!full) return frame(420, p, tr(on("photo") ? td("", img("photo", im.photo, 52, 52, i.name, "border-radius:9px 0 0 9px"), 'width="52" valign="top"') : "", sp(14), td("", T(0, gap(7) + tr(name(i, S(SANS, 14, 19, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 17, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP))) + gap(7)), 'height="52" valign="middle"'), on("mark") ? td("", img("mark", im.mark, 22, 22, i.companyName), 'width="22" valign="middle"') + sp(14) : ""), 10)
    const c = cardPlan(i, rows), lead = who.map((r) => tr(td(S(SANS, r.part === "role" ? 13 : 11, r.part === "role" ? 20 : 17, r.part === "role" ? p.accentInk : p.muted), link(r, r.part === "role" ? p.accentInk : p.muted), `data-part="${r.part}"`))).join("")
    const cell = (r, w, span) => td("", img("ico", im[`ico_${r.part}`], 14, 14, r.label), 'width="14" valign="middle"') + sp(8) + td(`${S(SANS, 12, 20, p.ink)}${whole(r)}`, link(r, p.ink), `data-part="${r.part}" ${span ? 'colspan="4"' : `width="${w}"`} valign="middle"`)
    const body = c.list.map(([a, b]) => tr(b ? cell(a, c.col - 22) + cell(b, c.text - c.col - 22) : cell(a, 0, true))).join("")
    return frame(c.w, p, tr(on("photo") ? td(`background-color:${p.tint};border-radius:11px 0 0 11px`, img("photo", im.photo, c.photo, c.h, i.name, "border-radius:11px 0 0 11px"), `width="${c.photo}" valign="top" bgcolor="${p.tint}"`) : "", sp(24), td("", T(c.text, gap(20) + tr(td("", T(c.text, tr(td("", T(0, tr(name(i, S(SANS, 22, 27, p.ink, "font-weight:600;letter-spacing:-0.4px"))) + lead), 'valign="top"'), on("mark") ? td("", img("mark", im.mark, 30, 30, i.companyName, "margin:0 0 0 auto"), 'width="46" align="right" valign="top"') : ""))))
      + (body ? gap(11) + gap(11, `border-top:1px solid ${p.line}`) + tr(td("", T(c.text, body))) : "") + gap(20)), `width="${c.text}" valign="top"`), sp(22)), 12)
  },
  // Klasik kurumsal: solda amblem ve kurum, ince çizgi, sağda etiketi ve değeri hizalı künye
  kurumsal({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), rule = (h) => td(`background-color:${p.accent}`, `<div style="width:2px;height:${h}px;font-size:0;line-height:0">&nbsp;</div>`, `width="2" bgcolor="${p.accent}"`)
    if (!full) return T(380, tr(on("mark") ? td("", img("mark", im.mark, 32, 32, i.companyName), 'width="32" valign="middle"') + sp(14) : "", rule(38), sp(14), td("", T(0, tr(name(i, S(SANS, 14, 20, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, p.muted)).join(SEP)))), 'valign="middle"')))
    const logo = on("mark"), text = logo ? 412 : 480
    return T(logo ? 560 : 500, tr(logo ? td("", T(104, tr(td("", img("mark", im.mark, 64, 64, i.companyName, "margin:0 auto"), 'align="center"')) + gap(12) + tr(td(S(SANS, 13, 18, p.ink, "font-weight:600;text-align:center"), esc(i.companyName), 'align="center"'))), 'width="104" valign="middle"') + sp(20) : "", rule(1), sp(20),
      td("", T(text, tr(name(i, S(SANS, 20, 26, p.ink, "font-weight:600;letter-spacing:-0.3px"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 13, 20, p.accentInk), link(r, p.accentInk), 'data-part="role"'))).join("") + gap(10)
        + tr(td("", T(text, [...who.filter((r) => r.part === "company"), ...how].map((r) => tr(td(`${S(SANS, 11, 19, p.muted)}white-space:nowrap;`, esc(r.label), 'width="64" valign="top"'), td(`${S(SANS, 12, 19, p.ink)}${whole(r)}`, link(r, p.ink), `data-part="${r.part}" width="${text - 64}" valign="top"`))).join(""))))), `width="${text}" valign="middle"`)))
  },
  // Kartın iki yüzü yan yana: önde kişinin eseri ve kurum, arkada bilgi
  ikiyuz({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows)
    if (!full) return T(400, tr(on("mark") ? td("", img("mark", im.face, 76, 48, i.companyName, "border-radius:8px"), 'width="76" valign="middle"') + sp(14) : "", td("", T(0, tr(name(i, S(SANS, 14, 20, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP)))), 'valign="middle"')))
    const c = facePlan(i, rows), line = (r, size, lh, color, css = "") => tr(td(`${S(SANS, size, lh, color, css)}${whole(r)}`, link(r, color), `data-part="${r.part}"`))
    return T(600, tr(td("", img("mark", im.face, c.w, c.h, i.companyName, "border-radius:12px"), `width="${c.w}" valign="top"`), sp(12), td("", frame(c.w, p, tr(sp(21), td("", T(c.text, gap(20) + tr(name(i, S(SANS, 19, 25, p.ink, "font-weight:600;letter-spacing:-0.3px"))) + (c.role ? line(c.role, 13, 19, p.accentInk) : "") + (c.co ? line({ ...c.co, text: i.companyName }, 12, 18, p.muted) : "") + gap(12)
      + c.flat.map((r) => line(r, 12, 19, p.ink)).join("") + (c.adr ? gap(5) + tr(td(S(SANS, 11, 16, p.muted), link(c.adr, p.muted), 'data-part="address"')) : "")), `width="${c.text}" height="${c.h - 2}" valign="top"`), sp(21)), 12), `width="${c.w}" valign="top"`)))
  },
  // Telefon okur, kişi kaydolur: sakin zeminde bilgi, sağda karekod
  karekod({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows)
    if (!full) return frame(420, p, tr(sp(16), on("mark") ? td("", img("mark", im.mark, 24, 24, i.companyName), 'width="24" valign="middle"') + sp(12) : "", td("", T(0, gap(7) + tr(name(i, S(SANS, 14, 19, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 17, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP))) + gap(7)), 'height="54" valign="middle"'), sp(16)), 12, p.ground)
    const c = codePlan(i, rows), co = who.find((r) => r.part === "company"), cell = (r, w, span) => td(`${S(SANS, 12, 20, p.ink)}${whole(r)}`, link(r, p.ink), `data-part="${r.part}" ${span ? 'colspan="2"' : `width="${w}"`} valign="top"`)
    const tile = c.code ? sp(24) + td("", T(c.size, tr(td("", img("qr", im.qr, c.size, c.size, i.lang === "en" ? "QR code: save contact" : "Karekod: kişiyi kaydet", "border-radius:10px"))) + gap(8) + tr(td(S(SANS, 11, 15, p.muted, "text-align:center"), i.lang === "en" ? "Save contact" : "Kişiyi kaydet", 'align="center"'))), `width="${c.size}" valign="middle"`) : ""
    return frame(c.w, p, tr(sp(26), td("", T(c.text, gap(22) + (co || on("mark") ? tr(td("", T(0, tr((on("mark") ? td("", img("mark", im.mark, 20, 20, i.companyName), 'width="20" valign="middle"') + sp(8) : "") + td(S(SANS, 12, 20, p.ink), co ? link(co, p.ink) : esc(i.companyName), `${co ? 'data-part="company" ' : ""}valign="middle"`))))) + gap(10) : "")
      + tr(name(i, S(LIGHT, 27, 33, p.ink, "font-weight:300;letter-spacing:-0.5px"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 14, 21, p.accentInk), link(r, p.accentInk), 'data-part="role"'))).join("") + gap(12)
      + tr(td("", T(c.text, c.list.map(([a, b]) => tr(b ? cell(a, c.col) + cell(b, c.col) : cell(a, 0, true))).join("")))) + gap(22)), `width="${c.text}" valign="middle"`), tile, sp(26)), 14, p.ground)
  },
}
