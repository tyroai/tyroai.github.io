/**
 * DEMO: sohbet asistanının (sahte Copilot Studio istemcisi, `demo/mock/copilot.js`) senaryosu.
 * İstemci `window.__DEMO__.dataset.assistant` altındaki cevapları okur; cevaplar kurgusal sefer
 * dünyasından (demoTrade.js) üretilir, yani ekrandaki rakamlarla tutarlıdır. Dil arayüzü izler.
 */
import { dayMs, tradeWorld } from "./demoTrade"
import { buildFinance } from "./demoFinance"
import { savedDecisions } from "./fleet"
import { buildShips, worldLegs } from "@tyro/trade-home/state/core.js"
import { rankNeeds } from "@tyro/trade-home/state/needs.js"
import { bestBerth } from "@tyro/trade-home/state/berth.js"
import { DAY, fmtTime, wall } from "@tyro/trade-home/state/time.js"
import { ACCOUNTS, DEFAULT_CATEGORIES, subsidiaryAccount } from "./world"

const TODAY = dayMs(0)
const lang = () => (document.documentElement.lang === "tr" ? "tr" : "en")
const say = (tr, en) => (lang() === "tr" ? tr : en)
const locale = () => say("tr-TR", "en-US")

const fmtT = (n) => `${Math.round(n).toLocaleString(locale())} t`
const fmtUsd = (n) => `$${Math.round(n).toLocaleString("en-US")}`
const fmtDay = (ms) => new Date(ms).toLocaleDateString(locale(), { day: "numeric", month: "long", timeZone: "UTC" })
/** "Demurrage 1120000.00 USD" → "Demurrage $1,120,000" */
const prettyUsd = (text) => String(text).replace(/(\d+(?:\.\d+)?) USD/g, (_, n) => fmtUsd(Number(n)))

const chip = {
  needs: () => say("Hangi gemi şimdi beni istiyor?", "Which ship needs me now?"),
  voyages: () => say("Yoldaki seferler", "Voyages under way"),
  period: () => say("Dönem performansı", "Period performance"),
  centers: () => say("Bütçeyi aşan merkezler", "Centers over budget"),
  demurrage: () => say("Demuraj durumu", "Demurrage status"),
}

/** Karar anındaki gemiler: anasayfayla aynı hesap, kaydedilmiş kararlarla */
function fleetNow() {
  const d = savedDecisions() ?? {}, now = wall(), legs = worldLegs(), ships = buildShips(legs, d, now)
  return { now, ships, berths: d.berth, whatIf: (patch) => buildShips(legs, { ...d, ...patch }, now) }
}
/** İşin tek cümlesi */
const why = (n, s, now) => {
  const days = (t) => Math.abs(Math.round((t / DAY) * 10) / 10)
  if (n.kind === "demurrage") return say(`${days(now - n.by)} gündür demurajda, günü ${fmtUsd(n.perDay)}`, `on demurrage for ${days(now - n.by)} days at ${fmtUsd(n.perDay)} a day`)
  if (n.kind === "clock") return say(`süresi ${Math.round(s.clock.leftH)} saat sonra doluyor`, `laytime runs out in ${Math.round(s.clock.leftH)} hours`)
  if (n.kind === "laycan") return say(`${fmtDay(n.by)} laycan'ını kaçırıyor`, `misses her ${fmtDay(n.by)} laycan`)
  if (n.kind === "eta") return say(`varışı ${s.report.days} gün kaydı, onay bekliyor`, `ETA slipped ${s.report.days} days, waiting for your yes`)
  if (n.kind === "vessel") return say(`gemisi yok, laycan ${fmtDay(n.by)}`, `no vessel yet, laycan ${fmtDay(n.by)}`)
  return say("belgesi taslakta", "a document is still in draft")
}

/** Tek gemi: durumu, parası ve yapılacak iş. Her gemi kendi adıyla ve sefer numarasıyla bulunur. */
function shipAnswers() {
  const w = fleetNow()
  return w.ships.map((s) => {
    const n = s.needs[0], best = s.stage === "wait" ? bestBerth(w, s) : null, offer = s.offers?.find((o) => o.best), doc = s.docs.find((d) => d.status === "missing" || d.status === "draft")
    const en = [], tr = []
    const put = (t, e) => { tr.push(t); en.push(e) }
    const state = n ? why(n, s, w.now) : say("şu an bir iş beklemiyor", "needs nothing from you now")
    if (s.risk.total > 0) put(`Boşaltma bitene kadar risk **${fmtUsd(s.risk.total)}**, bugüne kadarki kısmı ${fmtUsd(s.risk.soFar)}.`, `**${fmtUsd(s.risk.total)}** is at risk until she finishes, ${fmtUsd(s.risk.soFar)} of it so far.`)
    if (s.hold) put(`Bekleme nedeni: ${s.hold.text}.`, `Reason: ${s.hold.text.toLowerCase()}.`)
    if (best) put(`Öneri: ${s.to} rıhtımında öne al, limanda ${fmtUsd(best.saving)} kurtarır.`, `Berth her earlier in ${s.to}: it saves ${fmtUsd(best.saving)} across that line.`)
    else if (n?.kind === "vessel" && offer) put(`Öneri: **${offer.label}**, laycan içinde en düşük navlun.`, `Name **${offer.label}**: the lowest freight inside the laycan.`)
    else if (n?.kind === "laycan") put("Öneri: laycan'ı uzat.", "Extend the laycan with the owner.")
    else if (n?.kind === "eta") put(`Öneri: ${fmtDay(s.report.eta)} varışını kabul et.`, `Accept the new arrival, ${fmtDay(s.report.eta)}.`)
    else if (doc && n) put(`Öneri: ${s.agent.name} adlı acenteden belgeyi iste: ${doc.name.toLowerCase()}.`, `Ask ${s.agent.name} for the ${doc.name.toLowerCase()}.`)
    else if (n) put(`Öneri: acente ${s.agent.name} ile yanaşma saatini netleştir.`, `Ask the agent, ${s.agent.name}, for a firm berth time.`)
    return {
      match: [s.label, ...s.nos].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"),
      steps: say(["Sefer okunuyor…", "Demuraj saati hesaplanıyor…"], ["Reading the voyage…", "Running the demurrage clock…"]),
      text: `**${s.label}**: ${state}.\n\n${say(tr, en).join(" ")}`,
      chips: [chip.needs(), chip.demurrage()],
    }
  })
}

/**
 * Anasayfanın sorusu: hangi gemi şimdi beni istiyor ve bana ne kaybettiriyor? Gemiler, sıra ve para anasayfayla aynı
 * hesaptan (`home/state/core.js`) gelir; verilen kararlar cevaba yansısın diye her soruluşta yeniden kurulur.
 */
function needsAnswer() {
  const text = () => {
    const { now, ships } = fleetNow()
    const byId = new Map(ships.map((s) => [s.id, s]))
    const needs = rankNeeds(ships)
    const live = ships.filter((s) => s.stage !== "done")
    const total = live.reduce((a, s) => a + s.risk.total, 0), soFar = live.reduce((a, s) => a + s.risk.soFar, 0)
    if (!needs.length) return say("Şu an seni bekleyen gemi yok.", "No ship is waiting for you right now.")
    const first = byId.get(needs[0].ship)
    const list = needs.slice(0, 6).map((n) => { const s = byId.get(n.ship); return `- **${s.label}**${s.stage === "open" ? "" : ` (${s.to})`}: ${why(n, s, now)}${s.risk.total ? ` · ${fmtUsd(s.risk.total)}` : ""}` }).join("\n")
    const hold = first.hold ? say(`Bekleme nedeni: ${first.hold.text}. `, `Reason: ${first.hold.text.toLowerCase()}. `) : ""
    return say(
      `Önce **${first.label}**. ${hold}Bütün filoda risk **${fmtUsd(total)}**: bugüne kadar ${fmtUsd(soFar)}, kalanı bu rıhtım planıyla gelecek.\n\n${list}\n\nSaat ${fmtTime(now).slice(-5)} itibarıyla; anasayfadaki rakamlarla aynı.`,
      `**${first.label}** first. ${hold}**${fmtUsd(total)}** is at risk across the fleet: ${fmtUsd(soFar)} so far, the rest still to come under the current berth plan.\n\n${list}\n\nAs of ${fmtTime(now).slice(-5)}, the same figures as your home page.`,
    )
  }
  return {
    match: "which (of my )?(ship|vessel)|needs? me|needs? (my )?attention|hangi gemi|ilgi bekle|bekleyen gemi|beni bekl|waiting|bekleme|at risk|risk",
    steps: say(["Gemiler ve süreler okunuyor…", "Demuraj saati hesaplanıyor…"], ["Reading ships and laytime…", "Running the demurrage clock…"]),
    get text() { return text() },
    chips: [chip.demurrage(), chip.voyages(), chip.period()],
  }
}

function voyagesAnswer(allMetas) {
  // İki partiyle giden gemi tek satır; varış Vessel Operations'taki varış
  const metas = allMetas.filter((m) => !m.call?.parcel).map((m) => (m.call ? { ...m, qtyT: m.shipT, eta: m.arrival } : m))
  const sailing = metas.filter((m) => m.blDate <= TODAY && m.arrival > TODAY)
  const port = metas.filter((m) => m.arrival <= TODAY && m.dischEnd > TODAY)
  const loading = metas.filter((m) => m.ld <= TODAY && m.blDate > TODAY)
  const line = (m) => `| ${m.vessel} | ${m.to} | ${m.product} | ${fmtT(m.qtyT)} | ${fmtDay(m.eta)} |`
  const rows = [...sailing, ...port, ...loading].map(line).join("\n")
  return {
    match: "yolda|seyir|sefer|voyage|transit|gemi|\\beta\\b|vessel|under way",
    steps: say(
      ["Sefer planı okunuyor…", "ETA ve konşimento tarihleri karşılaştırılıyor…"],
      ["Reading the voyage plan…", "Comparing ETA and bill of lading dates…"],
    ),
    text: say(
      `Şu an **${sailing.length} gemi seyirde**, **${port.length} gemi tahliye limanında**, **${loading.length} gemi yüklemede**.\n\n` +
        `| Gemi | Varış | Yük | Miktar | ETA |\n|---|---|---|---|---|\n${rows}` +
        "\n\nAyrıntı için Sefer Takibi'nde gemiye tıklayıp sefer dosyasını açabilirsin.",
      `Right now **${sailing.length} vessels are at sea**, **${port.length} are at the discharge port** and **${loading.length} ${loading.length === 1 ? "is" : "are"} loading**.\n\n` +
        `| Vessel | Destination | Cargo | Quantity | ETA |\n|---|---|---|---|---|\n${rows}` +
        "\n\nFor details, click a vessel in Vessel Operations to open its voyage file.",
    ),
    chips: [chip.demurrage(), chip.period(), chip.centers()],
  }
}

function demurrageAnswer(metas, rows) {
  const dem = rows.filter((r) => /USD/.test(r.mserp_dmodischargedemurragedesc ?? ""))
  const list = dem
    .map((r) => `- **${r.mserp_vesselname}** (${r.mserp_dmoprojectsegment}): ${prettyUsd(r.mserp_dmodischargedemurragedesc)}`)
    .join("\n")
  return {
    match: "demuraj|demurrage|detention",
    steps: [say("Tahliye notları taranıyor…", "Scanning the discharge notes…")],
    text: dem.length
      ? say(
          `Tahliye tarafında not düşülmüş **${dem.length} sefer** var:\n\n${list}\n\nE.M Bakış'taki Demuraj kartı bu notlardan beslenir.`,
          `**${dem.length} voyages** carry a note on the discharge side:\n\n${list}\n\nThe Demurrage card on E.M Overview reads these notes.`,
        )
      : say("Şu an not düşülmüş bir demuraj kaydı yok.", "There is no demurrage note right now."),
    chips: [chip.voyages(), chip.period()],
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
  const gap = `${diff >= 0 ? "+" : "−"}${fmtUsd(Math.abs(diff))}`
  const volume = fmtT(sum(real, "tyro_volumeton"))
  const revenue = fmtUsd(sum(real, "tyro_revenueusd"))
  return {
    match: "p&l|kar|kâr|performans|performance|donem|dönem|budget|butce|bütçe|ebitda|period",
    steps: say(
      ["Yönetim P&L'i okunuyor…", "Bütçeyle karşılaştırılıyor…"],
      ["Reading the management P&L…", "Comparing it with the budget…"],
    ),
    text: say(
      `${fy} mali yılında kapanan **${real.length} ayda** gerçekleşen net P&L **${fmtUsd(realNet)}**; aynı ayların bütçesi **${fmtUsd(budNet)}**. ` +
        `Fark **${gap}**.\n\nHacim: ${volume} · Ciro: ${revenue}.\n\nAyrıntılı tablo E.M Bakış › Dönem Performansı'nda.`,
      `In fiscal year ${fy}, the **${real.length} closed months** made a net P&L of **${fmtUsd(realNet)}** against a budget of **${fmtUsd(budNet)}**. ` +
        `The gap is **${gap}**.\n\nVolume: ${volume} · Revenue: ${revenue}.\n\nThe full table is in E.M Overview › Period Performance.`,
    ),
    chips: [chip.voyages(), chip.centers()],
  }
}

const CATEGORY_OF = new Map(ACCOUNTS.flatMap(([acc, , category], i) => [[acc, category], [subsidiaryAccount(i), category]]))

/** Bu ay bütçesini aşan merkezler: Notifications ve Budget vs Actual ile aynı hesap (bütçesi olan dört kategori). */
function fixedCostAnswer() {
  const { mserp_dmoaifixedcostlineentities: lines, mserp_dmoaimonthlybudgetplanningtableentities: budget } = buildFinance()
  const month = new Date(TODAY).toISOString().slice(0, 7)
  const label = new Map(DEFAULT_CATEGORIES)
  const total = new Map()
  const add = (center, category, field, usd) => {
    if (!label.has(category)) return
    const t = total.get(center) ?? { center, actual: 0, budget: 0, by: new Map() }
    t[field] += usd
    t.by.set(category, (t.by.get(category) ?? 0) + (field === "actual" ? usd : -usd))
    total.set(center, t)
  }
  for (const l of lines) {
    if ((l.mserp_documentdate ?? "").startsWith(month)) add(l.mserp_costcenter, CATEGORY_OF.get(l.mserp_mainaccountid), "actual", l.mserp_reportingcurrencyamount)
  }
  for (const b of budget) {
    if (b.mserp_fiscalperioddate.startsWith(month)) add(b.mserp_costcenter, b.mserp_ledgercategory, "budget", b.mserp_annualbudgetamount)
  }
  const over = [...total.values()].filter((x) => x.budget > 0 && x.actual > x.budget).sort((x, y) => y.actual - y.budget - (x.actual - x.budget))
  const rows = over
    .map((x) => {
      const main = label.get([...x.by].sort((p, q) => q[1] - p[1])[0][0])
      return say(
        `- **${x.center}**: gerçekleşen ${fmtUsd(x.actual)} / bütçe ${fmtUsd(x.budget)} · en çok ${main}`,
        `- **${x.center}**: actual ${fmtUsd(x.actual)} / budget ${fmtUsd(x.budget)} · mostly ${main}`,
      )
    })
    .join("\n")
  return {
    match: "sabit gider|fixed cost|maliyet merkez|merkez|center|asan|aşan|over budget|gider",
    steps: say(
      ["Fiş satırları toplanıyor…", "Aylık bütçeyle karşılaştırılıyor…"],
      ["Adding up the voucher lines…", "Comparing them with the monthly budget…"],
    ),
    text: over.length
      ? say(
          `Bu ay bütçesini aşan **${over.length} merkez** var:\n\n${rows}\n\nSabit Giderler › Bütçe ve Gerçekleşen görünümünde fişlerini açabilirsin.`,
          `**${over.length} ${over.length === 1 ? "center is" : "centers are"} over budget** this month:\n\n${rows}\n\nOpen Fixed Costs › Budget vs Actual to see the vouchers.`,
        )
      : say("Bu ay bütçesini aşan merkez yok.", "No center is over budget this month."),
    chips: [chip.period(), chip.voyages()],
  }
}

function freightAnswer(metas) {
  const sea = metas.filter((m) => m.term !== "FOB" && m.vessel && !m.call?.parcel)
  const avg = sea.reduce((a, m) => a + m.freight, 0) / Math.max(1, sea.length)
  const top = [...sea]
    .sort((a, b) => b.freight - a.freight)
    .slice(0, 3)
    .map((m) => `- ${m.vessel} · ${m.from} → ${m.to}: ${m.freight.toFixed(1)} $/t`)
    .join("\n")
  return {
    match: "navlun|freight|fiyat|price|maliyet|cost per",
    steps: [say("Navlun tahminleri okunuyor…", "Reading the freight estimates…")],
    text: say(
      `CFR/CIF seferlerde ortalama tahmini navlun **${avg.toFixed(1)} $/t**. En yüksek üç:\n\n${top}`,
      `The average estimated freight on CFR/CIF voyages is **${avg.toFixed(1)} $/t**. The three highest:\n\n${top}`,
    ),
    chips: [chip.voyages(), chip.period()],
  }
}

const cache = {}
export function demoAssistant() {
  cache[lang()] ??= (() => {
    const { voyages } = tradeWorld()
    const metas = voyages.map((v) => v.meta)
    const rows = voyages.map((v) => v.row)
    const greeting = {
      greeting: say(
        "Merhaba Ömer! Seferler, dönem performansı ve sabit giderler hakkında sorabilirsin.",
        "Hello Ömer! Ask me about voyages, period performance or fixed costs.",
      ),
      chips: [chip.needs(), chip.voyages(), chip.period(), chip.centers()],
    }
    let general = null // ilk soruda kurulur: karşılama için bütün defteri okumak açılışı geciktiriyordu
    return {
      office: greeting,
      sales: greeting,
      // Gemi adı geçen soru önce; kararlar yansısın diye gemiler ve bekleyen işler her soruluşta yeniden kurulur
      get answers() {
        general ??= [voyagesAnswer(metas), demurrageAnswer(metas, rows), fixedCostAnswer(), periodAnswer(), freightAnswer(metas)]
        return [...shipAnswers(), needsAnswer(), ...general]
      },
      fallback: say(
        "Bu demoda seferler, demuraj, dönem performansı, navlun ve sabit giderler hakkında cevap verebiliyorum. Örneğin \"yoldaki seferler\" yazabilirsin.",
        "In this demo I can answer about voyages, demurrage, period performance, freight and fixed costs. Try \"voyages under way\".",
      ),
    }
  })()
  return cache[lang()]
}
