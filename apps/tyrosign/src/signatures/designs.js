// On imzanın kuruluşu. Kural: yalnız <table>, satır içi stil, sistem yazı tipi, sabit genişlik ≤ 600; eski Outlook'ta da aynı durur.
import { pal } from "../brand/palettes.js"
import { cardUrl } from "../state/links.js"
import { tall } from "./images.js"
import { codePlan, knobsOf, split, wide } from "./plan.js"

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
const whole = (r) => (r.part === "role" || (r.part === "company" && r.text.length > 24) ? "" : "white-space:nowrap;")
const SEP = "&nbsp;&nbsp; ", DOT = "&nbsp;&nbsp;&middot;&nbsp; "
const bit = (r, color, css = "") => `<span data-part="${r.part}" style="${whole(r)}color:${color}">${link(r, color, css)}</span>`
const name = (i, css) => td(css, esc(i.name), 'data-part="name"')
/** Çerçeveli kart: kenarı ince, köşesi yuvarlak; klasik Outlook köşeyi düz çizer, ölçü değişmez */
const frame = (w, p, rows, r, ground = "#ffffff") => T(w, rows, `border-collapse:separate;border-spacing:0;border:1px solid ${p.line};border-radius:${r}px;background-color:${ground}`).replace("<table ", `<table bgcolor="${ground}" `)
/** İkon düğmesi: adres yazılmaz, düğmenin arkasındadır. Posta görseli açmazsa adı bağlantı olarak kalır */
const knob = (r, im, s) => `<a href="${esc(r.href)}" title="${esc(r.text)}" style="text-decoration:none">${img(r.part, im[`btn_${r.part}`], s, s, r.label)}</a>`
/** Dijital karta giden düğme */
const cardRow = (i) => (i.hidden.includes("qr") ? [] : [{ part: "qr", href: cardUrl(i.id), text: i.lang === "en" ? "Digital card, save contact" : "Dijital kart, kişiyi kaydet", label: i.lang === "en" ? "Card" : "Kart" }])
/** Düğmeler yan yana, aralarında g */
const inRow = (l, im, s, g) => l.map((r, k) => (k ? sp(g) : "") + td("", knob(r, im, s), `width="${s}" valign="middle"`)).join("")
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
  // Mektup başlığı: serifli ad solda, numaralar sağda; altında işaretten düğmelere uzanan ince çizgi
  antet({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), dot = `<span style="color:${p.accent}">${DOT}</span>`
    if (!full) return T(400, tr(td(S(SERIF, 14, 20, p.ink), `<span data-part="name">${esc(i.name)}</span>${who.map((r) => `<span style="color:${p.muted}">, ${bit(r, p.muted, "font-style:italic")}</span>`).join("")}`)) + tr(td(S(SANS, 12, 19, p.muted), how.map((r) => bit(r, p.muted)).join(dot))))
    const [say, go] = knobsOf(how), W = 500, adr = say.filter((r) => r.part === "address"), num = say.filter((r) => r.part !== "address"), R = num.length ? Math.min(330, Math.max(200, Math.ceil(Math.max(...num.map((r) => wide(r.text, 12)))) + 12)) : 0, L = W - R, logo = on("mark"), B = go.length ? go.length * 24 + (go.length - 1) * 8 : 0, rule = W - (logo ? 34 : 0) - (B ? B + 14 : 0)
    return T(W, tr(td("", T(W, tr(
      td("", T(L, tr(name(i, S(SERIF, 23, 29, p.ink))) + (who.length ? tr(td(S(SERIF, 14, 20, p.muted), who.map((r) => bit(r.part === "company" ? { ...r, text: i.companyName } : r, r.part === "role" ? p.accentInk : p.muted, r.part === "role" ? "font-style:italic" : "")).join(", "))) : "") + adr.map((r) => tr(td(S(SANS, 11, 18, p.muted), link(r, p.muted), 'data-part="address"'))).join("")), `width="${L}" valign="top"`),
      num.length ? td("padding-top:5px", T(R, num.map((r) => tr(td(`${S(SANS, 12, 20, p.ink, "text-align:right;")}white-space:nowrap;`, link(r, p.ink), `data-part="${r.part}" align="right"`))).join("")), `width="${R}" valign="top"`) : "")))) + gap(11)
      + tr(td("", T(W, tr(logo ? td("", img("mark", im.mark, 22, 22, i.companyName), 'width="22" valign="middle"') + sp(12) : "", td("", T(rule, tr(`<td height="1" bgcolor="${p.accent}" style="padding:0;height:1px;font-size:0;line-height:0;background-color:${p.accent}">&nbsp;</td>`)), `width="${rule}" valign="middle"`), B ? sp(14) + inRow(go, im, 24, 8) : "")))))
  },
  // Önce yüz: ışığı tutulmuş dairede portre, yanında iri ad
  portre({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), face = (s) => (on("photo") ? td("", img("photo", im.photo, s, s, i.name, `border-radius:${s / 2}px`), `width="${s}" valign="middle"`) + sp(s > 60 ? 28 : 14) : "")
    if (!full) return T(360, tr(face(46), td("", T(0, tr(name(i, S(SANS, 15, 20, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, p.muted)).join(DOT)))), 'valign="middle"')))
    const [say, go] = knobsOf(how), co = who.find((r) => r.part === "company"), [a, b, wide] = halves(say), col = (l, w) => td("", T(0, l.map((r) => tr(td(S(SANS, 12, 20, p.ink), link(r, p.ink), `data-part="${r.part}"`))).join("")), `width="${w}" valign="top"`)
    return T(560, tr(face(128), td("", T(0,
      tr(name(i, S(SANS, 28, 34, p.ink, "font-weight:600;letter-spacing:-0.8px"))) + who.filter((r) => r.part === "role").map((r) => tr(td(S(SANS, 15, 24, p.accentInk), link(r, p.accentInk), 'data-part="role"'))).join("") + gap(10)
      + tr(td("", T(0, tr(col(a, 196) + sp(14), col(b, 180))))) + wide.map((r) => tr(td(S(SANS, 12, 20, p.muted), link(r, p.muted), 'data-part="address"'))).join("")
      + (co || go.length || on("mark") ? gap(9) + tr(td("", T(0, tr(inRow(go, im, 24, 8), go.length ? sp(14) : "", on("mark") ? td("", img("mark", im.mark, 20, 20, i.companyName), 'width="20" valign="middle"') + sp(8) : "", co ? td(S(SANS, 11, 18, p.muted), link(co, p.muted), 'data-part="company" valign="middle"') : "")))) : "")), 'valign="middle"')))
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
  // Telefondaki kartın postadaki hâli: rozetli fotoğraf, iki nefeste okunan bilgi, sağda tıklanan üç düğme
  dijital({ i, p, rows, im, full, on }) {
    const [who, how] = split(rows), s = full ? 96 : 40, face = on("photo") ? img("photo", im.photo, s, s, i.name, `border-radius:${full ? 14 : 9}px`) : on("mark") ? img("mark", im.mark, full ? 64 : 40, full ? 64 : 40, i.companyName) : "", f = on("photo") ? s : full ? 64 : 40
    if (!full) return frame(420, p, tr(sp(7), face ? td("padding-top:7px;padding-bottom:7px", face, `width="${f}" valign="middle"`) + sp(13) : sp(9), td("", T(0, tr(name(i, S(SANS, 14, 19, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP)))), 'height="54" valign="middle"'), sp(14)), 13)
    const [say, go] = knobsOf(how), btn = [...go, ...cardRow(i)], W = face ? (on("photo") ? 510 : 478) : 410, text = W - 2 - (face ? 14 + f + 20 : 24) - (btn.length ? 12 + 28 + 16 : 20), adr = say.filter((r) => r.part === "address"), lines = pack(say.filter((r) => r.part !== "address"), 46)
    const column = btn.map((r, k) => (k ? gap(8) : "") + tr(td("", knob(r, im, 28), 'width="28"'))).join("")
    return frame(W, p, tr(sp(face ? 14 : 24), face ? td("padding-top:14px;padding-bottom:14px", face, `width="${f}" valign="middle"`) + sp(20) : "", td("", T(text, gap(12)
      + tr(name(i, S(SANS, 20, 26, p.ink, "font-weight:600;letter-spacing:-0.4px"))) + (who.length ? tr(td(S(SANS, 13, 19, p.muted), who.map((r) => bit(r.part === "company" ? { ...r, text: i.companyName } : r, r.part === "role" ? p.accentInk : p.muted)).join(DOT))) : "") + (say.length ? gap(8) : "")
      + lines.map((l) => tr(td(S(SANS, 12, 19, p.ink), l.map((r) => bit(r, p.ink)).join("&nbsp;&nbsp;&nbsp;&nbsp; ")))).join("") + adr.map((r) => tr(td(S(SANS, 11, 17, p.muted), link(r, p.muted), 'data-part="address"'))).join("") + gap(12)), `width="${text}" valign="middle"`),
      btn.length ? sp(12) + td("", T(28, column), 'width="28" valign="middle"') + sp(16) : sp(20)), 18)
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
  // Koyu, ince bir kart: solda bilgi, sağda koyu küreden çıkan demet, sağ alt köşede düğmeler
  gecekart({ i, rows, im, full, on }) {
    const p = pal(i.palette, true), [who, how] = split(rows), q = { ...p, line: p.tint }
    if (!full) return frame(420, q, tr(sp(16), on("mark") ? td("", img("mark", im.mark, 22, 22, i.companyName), 'width="22" valign="middle"') + sp(13) : "", td("", T(0, tr(name(i, S(SANS, 14, 19, p.ink, "font-weight:600"))) + tr(td(S(SANS, 12, 18, p.muted), [...who.filter((r) => r.part === "role"), ...how].map((r) => bit(r, r.part === "role" ? p.accentInk : p.muted)).join(SEP)))), 'height="52" valign="middle"'), sp(16)), 13, p.ground)
    const [say, go] = knobsOf(how), W = 500, A = 168, text = W - 2 - 24 - 12 - A, adr = say.filter((r) => r.part === "address"), lines = pack(say.filter((r) => r.part !== "address"), 44), B = go.length * 26 + (go.length - 1) * 8, TWO = 'rowspan="2"'
    // Sağ sütun iki sıra: ışık üstte, düğmeler kartın sağ altında; soldaki yazı ne kadar uzarsa uzasın köşede kalırlar
    return frame(W, q, tr(sp(24, TWO), td("", T(text, gap(13)
      + tr(name(i, S(LIGHT, 22, 28, p.ink, "font-weight:300;letter-spacing:-0.3px"))) + (who.length ? tr(td(S(SANS, 12, 18, p.muted), who.map((r) => bit(r.part === "company" ? { ...r, text: i.companyName } : r, r.part === "role" ? p.accentInk : p.muted)).join(DOT))) : "") + (say.length ? gap(9) : "")
      + lines.map((l) => tr(td(S(SANS, 12, 19, p.ink), l.map((r) => bit(r, p.ink)).join("&nbsp;&nbsp;&nbsp;&nbsp; ")))).join("") + adr.map((r) => tr(td(S(SANS, 11, 17, p.muted), link(r, p.muted), 'data-part="address"'))).join("") + gap(13)), `${TWO} width="${text}" valign="middle"`), sp(12, TWO),
      td("", img("mark", im.mark, A, 84, i.companyName, "border-radius:0 15px 0 0"), `width="${A}" height="84" valign="top"`))
      + tr(td("", go.length ? T(A, tr(td("", T(B, tr(inRow(go, im, 26, 8)), "margin:0 0 0 auto"), `width="${A - 18}" align="right"`), sp(18)) + gap(18, "", 2)) : "&nbsp;", `width="${A}" valign="bottom"`)), 16, p.ground)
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
