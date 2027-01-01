// On imzanın kuruluşu. Kural: yalnız <table>, satır içi stil, sistem yazı tipi, sabit genişlik ≤ 600; eski Outlook'ta da aynı durur.
import { fold } from "@tyro/ui"
import { pal } from "../brand/palettes.js"
import { tall } from "./images.js"

export const SANS = "'Segoe UI', Helvetica, Arial, sans-serif", LIGHT = "'Segoe UI Light', 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif", SERIF = "Georgia, 'Times New Roman', serif", MONO = "Consolas, Menlo, 'Courier New', monospace"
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
const HEAD = ["role", "company"], split = (rows) => [rows.filter((r) => HEAD.includes(r.part)), rows.filter((r) => !HEAD.includes(r.part))]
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
  // Belgenin altı: imza çizgisi ve üstüne basılmış mühür
  muhur({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows)
    if (!full) return T(380, tr(on("mark") ? td("", img("mark", im.mark, 46, 46, i.companyName), 'width="46" valign="middle"') + sp(14) : "", td("", T(0, tr(name(i, S(SANS, 14, 20, p.ink, "font-weight:700"))) + tr(td(S(SANS, 12, 18, p.muted), [...who, ...how].filter((r) => r.part !== "company").map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP)))), 'valign="middle"')))
    return T(520, tr(
      td("", T(382, tr(name(i, S(SANS, 22, 30, p.ink, `font-weight:700;letter-spacing:-0.3px`))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 14, 21, p.accentInk, "padding-bottom:12px"), link(r, p.accentInk), 'data-part="role"'))).join("") + gap(12, `border-top:1px solid ${p.ink}`)
        + who.filter((r) => r.part === "company").map((r) => tr(td(S(SANS, 12, 19, p.ink, "font-weight:600"), link(r, p.ink), 'data-part="company"'))).join("")
        + tr(td(S(SANS, 12, 20, p.muted), how.map((r) => bit(r, p.muted)).join("&nbsp;&nbsp;&nbsp; ")))), 'width="382" valign="top"'),
      td("", on("mark") ? img("mark", im.mark, 138, 138, i.companyName) : "&nbsp;", 'width="138" valign="top"')))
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
  // Kimlik sayfası: etiketli alanlar ve makinenin okuduğu iki satır
  pasaport({ i, p, rows, im, full, on }) {
    const code = (s) => fold(String(s ?? "")).toUpperCase().replace(/[^A-Z0-9]+/g, "<"), line = (s) => esc(s.slice(0, 44).padEnd(44, "<")), mrz = S(MONO, 12, 18, p.muted, "letter-spacing:3.7px;white-space:nowrap")
    const l1 = line(`K<TYR${code(i.last)}<<${code(i.first)}`), l2 = line(`${i.companyId}${i.ext || ""}<<${code(i.city)}<<<<<<<<<<<<<<<<<<<<<<<<<<<<`.padEnd(44, "<").slice(0, 40) + `<${String(i.seal?.no ?? 0).padStart(3, "0")}`)
    if (!full) return T(400, tr(on("photo") ? td("", img("photo", im.photo, 36, 44, i.name), 'width="36" valign="middle"') + sp(12) : "", td("", T(0, tr(td(S(SANS, 13, 19, p.ink), `<b data-part="name" style="font-weight:600">${esc(i.name)}</b>${rows.filter((r) => r.part !== "company").map((r) => `${SEP}${bit(r, p.muted)}`).join("")}`)) + tr(td(S(MONO, 11, 18, p.muted, "letter-spacing:1.6px;white-space:nowrap"), l1.replace(/(&lt;){20}$/, "")))), 'valign="middle"')))
    const f = (part, label, body, w, span = 1) => td(`padding:0 12px 8px 0;${whole({ part })}`, `<span style="${S(SANS, 10, 14, p.muted, "display:block")}">${esc(label)}</span><span style="${S(SANS, 13, 18, p.ink, part === "name" ? "font-weight:600;display:block" : "display:block")}">${body}</span>`, `data-part="${part}"${span > 1 ? ' colspan="2"' : ` width="${w}"`} valign="top"`)
    const cells = [{ part: "name", label: i.lang === "en" ? "Name" : "Ad", text: i.name }, ...rows], out = []
    for (let k = 0; k < cells.length;) { const a = cells[k], b = cells[k + 1], solo = ["company", "address"].includes(a.part) || !b || ["company", "address"].includes(b.part); out.push(tr(solo ? f(a.part, a.label, link(a, p.ink), 0, 2) : f(a.part, a.label, link(a, p.ink), 200) + f(b.part, b.label, link(b, p.ink), 170))); k += solo ? 1 : 2 }
    return T(540, tr(td(`background-color:${p.ground};padding:20px 20px 9px 20px`, T(500, tr(on("photo") ? td("", img("photo", im.photo, 108, 136, i.name) + (on("mark") ? `<div style="font-size:0;line-height:0;height:14px">&nbsp;</div>${img("mark", im.mark, 22, 22, i.companyName)}` : ""), 'width="108" valign="top"') + sp(22) : "", td("", T(0, out.join("")), 'valign="top"'))), `bgcolor="${p.ground}"`))
      + tr(td(`background-color:${p.tint};padding:9px 20px 10px 20px`, T(500, tr(td(mrz + `color:${p.ink}`, l1)) + tr(td(mrz + `color:${p.ink}`, l2))), `bgcolor="${p.tint}"`)))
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
  // Gazetenin başlığı: ad manşet, altında üç sütun haber
  manset({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), thick = `border-top:3px solid ${p.ink}`, thin = `border-top:1px solid ${p.ink}`
    if (!full) return T(380, gap(6, `border-top:2px solid ${p.ink}`) + tr(td(S(SERIF, 13, 20, p.ink), `<b data-part="name">${esc(i.name)}</b>&nbsp; ${[...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, p.muted)).join("&nbsp; ")}`)))
    const role = who.filter((r) => r.part === "role"), co = who.filter((r) => r.part === "company"), a = how.filter((r) => ["phone", "office", "mail"].includes(r.part)), b = how.filter((r) => !["phone", "office", "mail"].includes(r.part))
    const deck = (role[0]?.text.length ?? 0) > 38, col = (l, w, o = "", a = "") => td(o, l.map((r) => `<span data-part="${r.part}" style="display:block;color:${p.ink}${r.part === "address" ? "" : ";white-space:nowrap"}">${link(r, p.ink)}</span>`).join(""), `${a} width="${w}" valign="top"`), body = S(SERIF, 12, 19, p.ink)
    return T(560, gap(5, thick, 3) + tr(td(S(SERIF, 11, 16, p.muted), co.map((r) => `<span data-part="company">${link(r, p.muted)}</span>`).join(""), 'colspan="2"'), td(S(SERIF, 11, 16, p.muted, "text-align:right"), on("mark") ? img("mark", im.mark, 18, 18, i.companyName, "margin:0 0 0 auto") : "&nbsp;", 'align="right"')) + gap(5, "", 3)
      + tr(td(S(SERIF, 42, 50, p.ink, `font-weight:700;letter-spacing:-1.4px;${thin};padding:4px 0 6px 0`), esc(i.name), 'data-part="name" colspan="3"')) + gap(10, thin, 3)
      + (deck && role.length ? tr(td(S(SERIF, 16, 24, p.accentInk, "font-style:italic"), role.map((r) => link(r, p.accentInk)).join(""), 'data-part="role" colspan="3"')) + gap(10, "", 3) + gap(10, thin, 3) : "")
      + tr(deck || !role.length ? "" : td(S(SERIF, 15, 21, p.accentInk, "padding-right:16px;font-style:italic"), role.map((r) => link(r, p.accentInk)).join(""), 'data-part="role" width="150" valign="top"'), col(a, deck ? 280 : 202, deck || !role.length ? `${body}padding-right:16px` : `${body}padding:0 16px;border-left:1px solid ${p.line}`), col(b, deck ? 264 : 208, `${body}padding-left:16px;border-left:1px solid ${p.line}`, deck || !role.length ? 'colspan="2"' : "")))
  },
  // Baş harfler: dev, incecik, ışık renginde; bilgi harfin dibine yaslanır
  harf({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows)
    if (!full) return T(380, tr(on("mark") ? td("", img("mark", im.mark, 58, 48, i.companyName), 'width="58" valign="middle"') + sp(8) : "", td("", T(0, tr(name(i, S(SANS, 14, 19, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, p.muted)).join(SEP)))), 'valign="middle"')))
    return T(560, tr(on("mark") ? td("", img("mark", im.mark, 152, 132, i.companyName), 'width="152" valign="bottom"') + sp(24) : "",
      td("padding-bottom:6px", T(0, tr(name(i, S(SANS, 16, 22, p.ink, "font-weight:600"))) + who.map((r) => tr(td(S(SANS, r.part === "role" ? 13 : 11, r.part === "role" ? 20 : 17, r.part === "role" ? p.accentInk : p.muted), link(r, p.accentInk), `data-part="${r.part}"`))).join("") + gap(9) + tr(td(S(SANS, 12, 20, p.ink), how.map((r) => bit(r, p.ink)).join("&nbsp;&nbsp;&nbsp; ")))), 'valign="bottom"')))
  },
}
