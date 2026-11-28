/**
 * DEMO: sohbet asistanının (sahte Copilot Studio istemcisi, `demo/mock/copilot.js`) senaryosu.
 * İstemci `window.__DEMO__.dataset.assistant` altındaki cevapları okur; cevaplar kurgusal sefer
 * dünyasından (demoTrade.js) üretilir, yani ekrandaki rakamlarla tutarlıdır.
 */
import { dayMs, tradeWorld } from "./demoTrade"
import { buildFinance } from "./demoFinance"

const TODAY = dayMs(0)
const fmtT = (n) => `${Math.round(n).toLocaleString("tr-TR")} t`
const fmtUsd = (n) => `$${Math.round(n).toLocaleString("en-US")}`
const fmtDay = (ms) => new Date(ms).toLocaleDateString("tr-TR", { day: "numeric", month: "long" })

function voyagesAnswer(metas) {
  const sailing = metas.filter((m) => m.blDate <= TODAY && m.arrival > TODAY)
  const port = metas.filter((m) => m.arrival <= TODAY && m.dischEnd > TODAY)
  const loading = metas.filter((m) => m.ld <= TODAY && m.blDate > TODAY)
  const line = (m) => `| ${m.vessel} | ${m.segment} | ${m.product} | ${m.p ? fmtT(m.qtyT) : ""} | ${fmtDay(m.eta)} |`
  const rows = [...sailing, ...port, ...loading]
  return {
    match: "yolda|seyir|sefer|voyage|transit|gemi|eta|vessel",
    steps: ["Sefer planı okunuyor…", "ETA ve konşimento tarihleri karşılaştırılıyor…"],
    text:
      `Şu an **${sailing.length} gemi seyirde**, **${port.length} gemi tahliye limanında**, **${loading.length} gemi yüklemede**.\n\n` +
      "| Gemi | Segment | Ürün | Miktar | ETA |\n|---|---|---|---|---|\n" +
      rows.map(line).join("\n") +
      "\n\nAyrıntı için Sefer Takibi'nde gemiye tıklayıp sefer dosyasını açabilirsin.",
    chips: ["Demuraj durumu", "Dönem performansı", "Bütçeyi aşan merkezler"],
  }
}

function demurrageAnswer(metas, rows) {
  const dem = rows.filter((r) => r.mserp_trydischargedemurragedesc && /USD/.test(r.mserp_trydischargedemurragedesc))
  const list = dem.map((r) => `- **${r.mserp_vesselname}** (${r.mserp_tryprojectsegment}): ${r.mserp_trydischargedemurragedesc}`)
  return {
    match: "demuraj|demurrage|detention|bekleme",
    steps: ["Tahliye notları taranıyor…"],
    text: dem.length
      ? `Tahliye tarafında not düşülmüş **${dem.length} sefer** var:\n\n${list.join("\n")}\n\nE.M Bakış'taki Demuraj kartı bu notlardan beslenir.`
      : "Şu an not düşülmüş bir demuraj kaydı yok.",
    chips: ["Yoldaki seferler", "Dönem performansı"],
  }
}

function periodAnswer() {
  const months = buildFinance().tyro_tradepnlmonths.filter((r) => r.tyro_segment === null && r.tyro_month)
  const fy = months.map((r) => r.tyro_fiscalyear).sort().pop()
  const real = months.filter((r) => r.tyro_kind === "realized" && r.tyro_fiscalyear === fy)
  const bud = months.filter((r) => r.tyro_kind === "budget" && r.tyro_fiscalyear === fy)
  const sum = (list, f) => list.reduce((a, r) => a + (r[f] ?? 0), 0)
  const keys = new Set(real.map((r) => r.tyro_month))
  const realNet = sum(real, "tyro_netplusd")
  const budNet = sum(bud.filter((r) => keys.has(r.tyro_month)), "tyro_netplusd")
  const diff = realNet - budNet
  return {
    match: "p&l|kar|kâr|performans|donem|dönem|budget|butce|bütçe|ebitda|period",
    steps: ["Yönetim P&L'i okunuyor…", "Bütçeyle karşılaştırılıyor…"],
    text:
      `${fy} mali yılında kapanan **${real.length} ayda** gerçekleşen net P&L **${fmtUsd(realNet)}**; aynı ayların bütçesi **${fmtUsd(budNet)}**. ` +
      `Fark **${diff >= 0 ? "+" : "−"}${fmtUsd(Math.abs(diff))}**.\n\n` +
      `Hacim: ${fmtT(sum(real, "tyro_volumeton"))} · Ciro: ${fmtUsd(sum(real, "tyro_revenueusd"))}.\n\nAyrıntılı tablo E.M Bakış › Dönem Performansı'nda.`,
    chips: ["Yoldaki seferler", "Bütçeyi aşan merkezler"],
  }
}

function fixedCostAnswer() {
  const { mserp_tryaifixedcostlineentities: lines, mserp_tryaimonthlybudgetplanningtableentities: budget } = buildFinance()
  const key = new Date(TODAY).toISOString().slice(0, 7)
  const actual = new Map()
  for (const l of lines) if ((l.mserp_documentdate ?? "").startsWith(key)) actual.set(l.mserp_costcenter, (actual.get(l.mserp_costcenter) ?? 0) + l.mserp_reportingcurrencyamount)
  const bud = new Map()
  for (const b of budget) if (b.mserp_fiscalperioddate.startsWith(key)) bud.set(b.mserp_costcenter, (bud.get(b.mserp_costcenter) ?? 0) + b.mserp_annualbudgetamount)
  const over = [...actual.entries()]
    .map(([c, a]) => ({ c, a, b: bud.get(c) ?? 0 }))
    .filter((x) => x.b > 0 && x.a > x.b)
    .sort((x, y) => y.a - y.b - (x.a - x.b))
  return {
    match: "sabit gider|fixed cost|maliyet merkez|merkez|asan|aşan|over budget|gider",
    steps: ["Fiş satırları toplanıyor…", "Aylık bütçeyle karşılaştırılıyor…"],
    text: over.length
      ? `Bu ay bütçeyi aşan **${over.length} merkez** var:\n\n` +
        over.map((x) => `- **${x.c}**: gerçekleşen ${fmtUsd(x.a)} / bütçe ${fmtUsd(x.b)} (${fmtUsd(x.a - x.b)} fazla)`).join("\n") +
        "\n\nSabit Giderler › Bütçe ve Gerçekleşen görünümünde kalem kalem açabilirsin."
      : "Bu ay bütçeyi aşan merkez yok.",
    chips: ["Dönem performansı", "Yoldaki seferler"],
  }
}

function freightAnswer(metas) {
  const sea = metas.filter((m) => m.term !== "FOB")
  const avg = sea.reduce((a, m) => a + m.freight, 0) / Math.max(1, sea.length)
  const top = [...sea].sort((a, b) => b.freight - a.freight).slice(0, 3)
  return {
    match: "navlun|freight|fiyat|price|maliyet",
    steps: ["Navlun tahminleri okunuyor…"],
    text:
      `CFR/CIF seferlerde ortalama tahmini navlun **${avg.toFixed(1)} $/t**. En yüksek üç:\n\n` +
      top.map((m) => `- ${m.vessel} · ${m.loadPort ?? ""}${m.segment} — ${m.freight.toFixed(1)} $/t`).join("\n"),
    chips: ["Yoldaki seferler", "Dönem performansı"],
  }
}

let cached = null
export function demoAssistant() {
  cached ??= (() => {
    const { voyages } = tradeWorld()
    const metas = voyages.map((v) => v.meta)
    const rows = voyages.map((v) => v.row)
    const greeting = {
      greeting: "Merhaba Ömer! Seferler, dönem performansı ve sabit giderler hakkında sorabilirsin.",
      chips: ["Yoldaki seferler", "Dönem performansı", "Bütçeyi aşan merkezler"],
    }
    return {
      office: greeting,
      sales: greeting,
      answers: [voyagesAnswer(metas), demurrageAnswer(metas, rows), fixedCostAnswer(), periodAnswer(), freightAnswer(metas)],
      fallback:
        "Bu demoda seferler, demuraj, dönem performansı, navlun ve sabit giderler hakkında cevap verebiliyorum. Örneğin \"yoldaki seferler\" yazabilirsin.",
    }
  })()
  return cached
}
