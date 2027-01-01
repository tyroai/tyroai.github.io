/**
 * DEMO: kurgusal sefer dünyası — gemiler, projeler, ürün satırları, tahmini giderler,
 * faturalar, gerçekleşen giderler, segment bütçesi ve döviz kurları.
 *
 * Adlar, kodlar ve segmentler `world.js`teki kurgusal dünyadan gelir; limanlar ve deniz yolları gerçektir.
 * Tarihler bugüne göre: bir kısmı tamamlanmış, bir kısmı yolda, bir kısmı yüklemede, bir kısmı planda.
 */
import { BUYERS, COMPANIES, EXPENSES, FX_DIRECT, FX_INVERTED, OWNERS, PORTS, PRODUCTS, SELLERS, recordNo, voyageNo } from "./world"
import { hqBudget, rng } from "./emBudget"
import { SPLIT_BUYERS, VOYAGES, carrierOf, laytime, rowBase, rowPatch, savedDecisions } from "./fleet"
import { DELIVERY } from "./loads"

const FV = "@OData.Community.Display.V1.FormattedValue"
const DAY = 86400000
// Ziyaretçinin takvim günü (UTC gece yarısı olarak): ekranın "bugün"ü ve "bu ay"ıyla aynı olsun.
const TODAY = (() => {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
})()

export { rng }
const sea = rng(20261128)
let R = sea
/** Gemi dışı yükün rastgele sayıları kendi tohumundan gelir: yeni yük eklenince gemilerin rakamları kıpırdamaz */
const rollFor = (call, i, salt) => { R = call?.mode ? rng(salt + i * 31) : sea }
const between = (a, b) => a + (b - a) * R()
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d

/* ── Tarih yardımcıları ── */
export const isoAt = (ms, h = 0) => new Date(ms + h * 3600000).toISOString().slice(0, 19) + "Z"
export const dayMs = (offset) => TODAY + Math.round(offset) * DAY
export function monthEnd(ms) {
  const d = new Date(ms)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)
}
/** Günün mali yılının ilk günü (yıl Temmuz'da başlar). */
export const fiscalStart = (ms) => {
  const d = new Date(ms)
  return Date.UTC(d.getUTCFullYear() - (d.getUTCMonth() < 6 ? 1 : 0), 6, 1)
}
const fvDate = (ms) => {
  const d = new Date(ms)
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}/${d.getUTCFullYear()}`
}
const fvDateTime = (ms) => {
  const d = new Date(ms)
  const h = d.getUTCHours()
  const hh = h % 12 || 12
  return `${fvDate(ms)} ${hh}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}
const formats = new Map()
const fvNum = (n, dec = 6) => {
  if (!formats.has(dec)) formats.set(dec, new Intl.NumberFormat("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec }))
  return formats.get(dec).format(Number(n))
}

/** Tarih alanı + biçimli değer (null → null). */
function putDate(row, field, ms, withTime = false) {
  if (ms == null) {
    row[field] = null
    return
  }
  // ERP saat dilimi: gece yarısı İstanbul = 21:00Z
  const t = withTime ? ms - 3 * 3600000 : ms
  row[field] = isoAt(t)
  row[`${field}${FV}`] = withTime ? fvDateTime(t) : fvDate(t)
}
function putNum(row, field, v, dec = 6) {
  row[field] = v
  row[`${field}${FV}`] = fvNum(v, dec)
}
function putOpt(row, field, v, label) {
  row[field] = v
  row[`${field}${FV}`] = label
}

/* ── Sabitler ── */
const TRADER = "TRD-OGM"
const TRY_PER_USD = 40
const OPT = 200000000

// Liman kayıt kimliği: kurgusal, sıradan
const portRec = (name) => 7100 + Object.keys(PORTS).indexOf(name)

const pad = (n, w) => String(n).padStart(w, "0")

const docDay = (ms) => new Date(ms).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })

/** Gerçek hiçbir gemiye ait olamayacak numara: son hane, IMO denetim hanesini bilerek tutmaz. */
function fictionalImo() {
  const six = String(940000 + Math.floor(R() * 58000))
  const check = [...six].reduce((sum, c, k) => sum + Number(c) * (7 - k), 0) % 10
  return six + ((check + 3) % 10)
}

/* ── Seferleri kur ── */
function buildVoyages() {
  const out = []
  const decided = savedDecisions()
  VOYAGES.forEach((v, i) => {
    const [vessel, segment, product, from, to, kmt, ldOffset, transit, term, bi, si, company, call] = v
    const mode = call?.mode ?? "ship", sails = mode === "ship"
    rollFor(call, i, 41000)
    // Bir gemi iki partiyle gidiyorsa (ikinci satırında `parcel`) tarihler geminin toplam yüküne göre
    const lead = call?.parcel ? i - 1 : i
    const shipKmt = VOYAGES.reduce((a, o, k) => a + (k === lead || (k === lead + 1 && o[12]?.parcel) ? o[5] : 0), 0)
    const p = PRODUCTS[product]
    const projid = voyageNo(i)
    const qtyT = sails ? Math.round(kmt * 1000 + between(-400, 400)) : round(kmt * 1000)
    const shipT = call ? shipKmt * 1000 : qtyT
    const fob = round(between(p.fob[0], p.fob[1]))
    const freight = call?.freight ?? round((8 + transit * 1.05) * between(0.92, 1.08) * (kmt < 10 ? 1.7 : 1))
    // Küçük bedelli yükte marj da küçük: bedelin payı kadar, en az 2,4 USD/t
    const margin = call?.margin ?? round(Math.max(between(2.4, 3.2), fob * between(0.042, 0.07)))
    const cfr = round(fob + (term === "FOB" ? 0 : freight) + margin)
    const ld = dayMs(ldOffset)
    const loadDays = sails ? Math.max(2, Math.round(shipT / 9000)) : call.loadDays ?? 1
    const loadEnd = ld + loadDays * DAY
    const blDate = loadEnd + (sails ? DAY : 0)
    const eta = blDate + transit * DAY
    const jitter = Math.round(between(-1, 2)) * DAY
    const arrival = call ? (call.arr == null ? eta : dayMs(call.arr)) : eta + jitter
    // Gemi dışında "boşaltma" serbest kaldıktan sonra kapıya teslimdir
    const dischDays = sails ? Math.max(3, Math.round(shipT / 6500)) : call.out
    const dischStart = call?.berth == null ? arrival + (sails ? 2 : 1) * DAY : dayMs(call.berth)
    const waiting = arrival <= TODAY && dischStart > TODAY
    const dischEnd = dischStart + dischDays * DAY
    const contract = Math.min(ld - Math.round(between(35, 70)) * DAY, TODAY - (4 + (i % 9)) * DAY)
    const exec = monthEnd(dischEnd)
    const notice = arrival + (call?.hour ?? 0) * 3600000
    // Süre hesabı gemiye aittir: bölünen yükte ikinci partiye yazılmaz
    const clock = call && !call.parcel ? { notice, tons: shipT, perDay: call.perDay, except: call.except ?? 0, rate: call.rate, ...(!sails && { freeH: call.free * 24 }) } : null
    const overUsd = clock && arrival <= TODAY ? laytime(clock, Math.min(TODAY, sails ? dischEnd : dischStart)).usd : 0
    const done = (ms) => (ms <= TODAY ? ms : null)

    // Durum
    let status
    if (!vessel) status = [OPT, "To be nominated", ""]
    else if (dischEnd < TODAY - 75 * DAY) status = [OPT + 4, "Closed", "Discharge process completed."]
    else if (dischEnd < TODAY) status = [OPT + 3, "Completed", "Discharge process completed."]
    else if (dischStart <= TODAY) status = [OPT + 2, "Commenced", "Discharge process started."]
    else if (arrival <= TODAY) status = [OPT + 2, "Commenced", sails ? "Vessel at anchorage, awaiting berth." : "Arrived, awaiting release."]
    else if (blDate <= TODAY) status = [OPT + 2, "Commenced", sails ? "Vessel sailing to discharge port." : "In transit to destination."]
    else if (ld <= TODAY) status = [OPT + 2, "Commenced", "Loading in progress."]
    else if (call || ld <= TODAY + 30 * DAY) status = [OPT + 1, "Nominated", sails ? "Vessel nominated, awaiting laycan." : "Booked, awaiting loading."]
    else status = [OPT, "To be nominated", ""]

    const outturn = dischEnd < TODAY ? round(qtyT * between(0.996, 1.002) , 2) : 0
    const buyer = call?.parcel ?? BUYERS[bi]
    const seller = SELLERS[si]
    const vesselRec = vessel && sails ? 7400 + lead * 3 : 0
    const ownImo = sails ? fictionalImo() : ""
    const imo = call?.parcel ? out[lead].meta.imo : vessel ? ownImo : ""
    const monthName = new Date(exec).toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase()
    const projname = `${product} · ${sails ? `${kmt.toLocaleString("en-US", { maximumFractionDigits: 1 })} kt` : `${qtyT.toLocaleString("en-US", { maximumFractionDigits: 1 })} t`} · ${buyer.split(" ")[0]} · ${monthName}${vessel ? ` · ${sails ? "MV " : ""}${vessel}` : ""}`

    // Demuraj notları
    let demLoad = ""
    let demDisch = ""
    if (dischEnd < TODAY) {
      const r = R()
      if (call) demDisch = overUsd ? `${overUsd.toFixed(2)} USD` : "no demm"
      else if (i % 7 === 3) demDisch = `Detention ${Math.round(between(22, 46)) * 1000} USD`
      else if (r < 0.3) demDisch = `${fvNum(round(between(16000, 96000)), 2).replace(/,/g, "")} USD`
      else if (r < 0.5) demLoad = `LP Despatch: ${Math.round(between(8000, 42000))} USD`
      else demDisch = "no demm"
    }

    if (call && dischEnd >= TODAY && overUsd) demDisch = `${overUsd.toFixed(2)} USD`
    const unpaid = call?.unpaid ?? between(0.08, 0.3)

    const row = {
      mserp_dmoaivoyageentityid: `00012be9-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_projid: projid,
      mserp_projname: projname,
      mserp_projgroupid: p.l2,
      mserp_traderid: TRADER,
      mserp_maintraderid: TRADER,
      mserp_currencycode: "USD",
      mserp_dlvmode: DELIVERY[mode],
      mserp_dlvmodeid: DELIVERY[mode],
      mserp_dlvterm: term,
      mserp_dlvtermid: term,
      mserp_vendaccount: recordNo.supplier(1100 + si * 13),
      mserp_dmoprojectsegment: segment,
      mserp_shipdmoprojectsegment: segment,
      mserp_companyid: company,
      mserp_dmoshipprojid: projid,
      mserp_dmolinenum: 1,
      mserp_assignmentid: recordNo.assignment(1400 + i * 3),
      mserp_dmoassignmentid: "",
      mserp_vesselname: vessel,
      mserp_imonumber: imo,
      mserp_vesselvoyagenumber: String(1 + (i % 3)),
      mserp_dmocargogoods: product,
      mserp_dmoloadingport: from,
      mserp_loadingcountryregionid: PORTS[from][0],
      mserp_dmodischargeport: to,
      mserp_dischargecountryregionid: PORTS[to][0],
      mserp_dmobuyer: buyer,
      mserp_dmoseller: seller,
      mserp_charterepartyname: vessel ? carrierOf(mode, lead) : "",
      mserp_charterer: "",
      mserp_paymtermid: i % 3 === 0 ? "CAD" : "LC90",
      mserp_paymentsched: i % 3 === 0 ? "100% at sight" : "30% advance, 70% on B/L",
      // Ödeme durumu: yoldaki birkaç seferde kalan bakiye yazılı
      // Uygulamanın kendi yazım biçimi: "durum - $kalan - gg.aa.yyyy" (`paymentStatus.ts`)
      mserp_dmopaymentstatus:
        dischEnd < TODAY
          ? `Completed - ${docDay(blDate + 12 * DAY)}`
          : blDate <= TODAY
            ? `Pending - $${Math.round(qtyT * cfr * unpaid).toLocaleString("de-DE")} - ${docDay(blDate + 2 * DAY)}`
            : "",
      mserp_dmodescription:
        dischEnd < TODAY
          ? "Discharged and paid in full."
          : waiting
            ? `${sails ? `At anchorage off ${to}` : `Waiting at ${call.gate?.[0] ?? to}`}. ${call?.hold?.[1] ?? "Waiting for a berth"}.`
            : arrival <= TODAY
              ? sails ? `Alongside at ${to}, discharging.` : `Released, on the way to ${to}.`
              : blDate <= TODAY
                ? sails ? "Bill of lading issued, vessel under way." : "Waybill issued, in transit."
                : ld <= TODAY
                  ? `Loading at ${from}.`
                  : "",
      mserp_dmodemurragereasondesc: demLoad,
      mserp_dmodischargedemurragedesc: demDisch,
      mserp_dmodemurragereasonexp: demDisch && demDisch !== "no demm" ? "Operational – Port/Warehouse-Related Issues" : "No demurrage",
      mserp_dmodischargedemurragereasonexp: demDisch && demDisch !== "no demm" ? "Operational – Port/Warehouse-Related Issues" : "No demurrage",
      mserp_dmoshipmentstatus: status[2],
      mserp_paymentstatus: undefined,
      mserp_primaryfield: recordNo.assignment(1400 + i * 3),
      mserp_refrecid: 7600 + i,
      mserp_reftableid: 1,
      mserp_vesselvoyage: undefined,
      mserp_vessel: vesselRec,
      mserp_vessel_bigint: vesselRec,
      mserp_loadingport: portRec(from),
      mserp_loadingport_bigint: portRec(from),
      mserp_dischargeporting: portRec(to),
      mserp_dischargeporting_bigint: portRec(to),
      mserp_shipoperator: 0,
      mserp_shipoperator_bigint: 0,
      mserp_cargogood: 0,
      mserp_cargogood_bigint: 0,
      mserp_chartererpartys: 0,
      mserp_chartererpartys_bigint: 0,
      mserp_tradedesk: 0,
      mserp_tradedesk_bigint: 0,
      mserp_buyerrec: 0,
      mserp_buyerrec_bigint: 0,
      mserp_sellerrec: 0,
      mserp_sellerrec_bigint: 0,
      mserp_purchqty: 0,
      mserp_laycanfrom: call?.laycan ? isoAt(dayMs(call.laycan[0])) : null,
      mserp_bookingdate: null,
    }
    delete row.mserp_paymentstatus
    delete row.mserp_vesselvoyage
    // Sefer kapansa da projenin hesabı mali yılı kapanana kadar açıktır: yılın tablosu bütün yılı görsün
    const booked = exec < fiscalStart(fiscalStart(TODAY) - DAY)
    putOpt(row, "mserp_status", booked ? OPT + 1 : OPT, booked ? "Closed" : "Open")
    putOpt(row, "mserp_voyagestatus", status[0], status[1])
    const ept = term === "FOB" ? [OPT + 1, "Purchase"] : [OPT + 2, "Sales"] // ERP seçenekleri hep İngilizce, öteki sütunlar gibi
    putOpt(row, "mserp_dmoexpenseprojecttype", ept[0], ept[1])
    putOpt(row, "mserp_shipdmoexpenseprojecttype", ept[0], ept[1])
    putOpt(row, "mserp_voyageouttype", OPT, "None")
    putOpt(row, "mserp_dmodemurragereason", OPT, "Null")
    putOpt(row, "mserp_dmodischargedemurragereason", OPT, "Null")
    putDate(row, "mserp_contractdate", contract)
    putDate(row, "mserp_executionperiod", exec)
    putDate(row, "mserp_dmoloadstartdate", done(ld))
    putDate(row, "mserp_dmoloadenddate", done(loadEnd))
    putDate(row, "mserp_dmodeparturedatebl", done(blDate), true)
    putDate(row, "mserp_departuredate", done(blDate), true)
    putDate(row, "mserp_dmoestimatedtimeofdeparture", blDate > TODAY ? blDate : null)
    // Kilometre taşları (ERP formu): LP-ETA = dmoestimatedtimeofarrival, LP-NOR = dmonoraccepteddate,
    // DP-ETA = arrivaldate (planlı da olur), DP-NOR = dmoarrivalconfirmdate
    putDate(row, "mserp_dmoestimatedtimeofarrival", call?.loadEta == null ? ld - 2 * DAY : dayMs(call.loadEta))
    putDate(row, "mserp_dmonoraccepteddate", done(ld - DAY))
    putDate(row, "mserp_arrivaldate", arrival <= TODAY || call ? arrival : eta, true)
    // Boşaltma bitene kadar boş: dolu olunca ekranlar gemiyi limandan ayrılmış sayıyor
    putDate(row, "mserp_dmoarrivalconfirmdate", dischEnd <= TODAY ? arrival + DAY : null, true)
    putDate(row, "mserp_dmodischargestartdate", done(dischStart), true)
    putDate(row, "mserp_dmodischargeenddate", done(dischEnd), true)
    putNum(row, "mserp_cargoquantity", blDate <= TODAY ? round(qtyT * between(0.995, 1.005), 2) : qtyT)
    putNum(row, "mserp_outturnquantity", outturn)
    // ERP'de bu alan yükün tahmini bedeli (miktar × fiyat), navlun değil
    putNum(row, "mserp_netfreightamount", round(cfr * qtyT))
    putNum(row, "mserp_loadingtime", loadDays, 0)
    putNum(row, "mserp_transittime", transit, 0)
    putNum(row, "mserp_evacuationtime", dischDays, 0)
    putNum(row, "mserp_transfertime", Math.round((dischEnd - contract) / DAY), 0)
    putNum(row, "mserp_dmolinenum", 1, 10)

    const base = rowBase(row)
    Object.assign(row, rowPatch(call?.parcel ? out[lead].meta.projid : projid, decided))
    out.push({
      row,
      base,
      meta: { i, ship: call?.parcel ? out[lead].meta.projid : projid, call, clock, overUsd, owner: vessel ? carrierOf(mode, lead) : "", shipT, loadDays, dischDays, transit, notice, freightNow: round(freight + (decided?.vessel?.[projid]?.delta ?? 0)), projid, vessel, imo, segment, product, p, from, to, qtyT, fob, cfr, freight, term, company, buyer, seller, ld, loadEnd, blDate, eta, arrival, dischStart, dischEnd, exec, projname, status: status[1] },
    })
  })
  R = sea
  return out
}

/* ── Alt projeler ── */

/**
 * Yükü iki alıcıya bölünen seferler. ERP'de böyle bir seferin gemi planı, gideri ve faturası ana projede değil
 * alt projelerdedir; uygulama da listede ana projenin yerine alt projeleri gösterir. Yalnız bitmiş seferler
 * bölünür: yoldaki bir gemi Vessel Ops'ta tek satır kalsın.
 */
const isSplit = (m) => m.vessel in SPLIT_BUYERS

function splitVoyage({ row, meta: m }) {
  const first = Math.round(m.qtyT * (m.i % 2 ? 0.6 : 0.55))
  return [first, m.qtyT - first].map((qtyT, k) => {
    const share = qtyT / m.qtyT
    const projid = `${m.projid}-${"AB"[k]}`
    const buyer = k === 0 ? m.buyer : SPLIT_BUYERS[m.vessel]
    const parts = m.projname.split(" · ")
    parts[1] = `${(qtyT / 1000).toLocaleString("en-US", { maximumFractionDigits: 1 })} kt`
    parts[2] = buyer.split(" ")[0]
    const projname = parts.join(" · ")
    const r = { ...row, mserp_projid: projid, mserp_dmoshipprojid: projid, mserp_projname: projname, mserp_dmobuyer: buyer }
    // Demuraj notu gemiye aittir: bir kez, ilk partide sayılır.
    if (k) Object.assign(r, { mserp_dmodemurragereasondesc: "", mserp_dmodischargedemurragedesc: "no demm", mserp_dmodemurragereasonexp: "No demurrage", mserp_dmodischargedemurragereasonexp: "No demurrage" })
    for (const f of ["mserp_cargoquantity", "mserp_outturnquantity", "mserp_netfreightamount"]) putNum(r, f, round(row[f] * share))
    return { row: r, meta: { ...m, projid, projname, buyer, qtyT, parent: m.projid, part: k } }
  })
}

/** Seferlerin parti düzeyi: bölünmeyen sefer kendisi, bölünen seferin iki alt projesi. */
const splitVoyages = (vs) => vs.flatMap((v) => (isSplit(v.meta) ? splitVoyage(v) : [v]))

function subProjects(leaves) {
  const rows = []
  const details = []
  for (const { row: v, meta: m } of leaves) {
    if (!m.parent) continue
    const b = m.part ? BUYERS.length + m.i : BUYERS.indexOf(m.buyer)
    const line = {
      mserp_subprojectid: m.projid,
      mserp_projid: m.parent,
      mserp_maintraderid: TRADER,
      mserp_traderid: TRADER,
      mserp_description: m.projname,
      mserp_dlvmodeid: "Gemi",
      mserp_dlvtermid: m.term,
      mserp_vendaccount: v.mserp_vendaccount,
      mserp_custaccount: recordNo.customer(2100 + b * 11),
      mserp_segmentid: m.segment,
      mserp_subsegmentid: m.p.l2,
      mserp_inventsiteid: m.company,
      mserp_extcustchainbranchcode: `B${pad(b + 1, 2)}`,
      mserp_exttmsrouteid: `R-${m.projid.slice(3)}`,
      mserp_portissue: v.mserp_dmoloadingport,
      mserp_portreceipt: v.mserp_dmodischargeport,
    }
    putNum(line, "mserp_dmolinenum", m.part + 1, 0)
    putOpt(line, "mserp_dmoexpenseprojecttype", v.mserp_dmoexpenseprojecttype, v[`mserp_dmoexpenseprojecttype${FV}`])
    putDate(line, "mserp_startdate", m.ld)
    putDate(line, "mserp_enddate", m.dischEnd)
    rows.push({ ...line, mserp_dmosubprojectentityid: `00012bf1-0000-4000-8000-${pad(rows.length + 1, 12)}` })
    const steps = [
      ["Loading & draft survey", m.ld, m.blDate],
      ["Discharge & delivery", m.dischStart, m.dischEnd],
    ]
    steps.forEach(([step, from, to], k) => {
      const det = { ...line, mserp_subprojectdetailsid: `${m.projid}-${k + 1}`, mserp_description: `${step} · ${m.qtyT.toLocaleString("en-US")} t ${m.product}` }
      putNum(det, "mserp_dmolinenum", k + 1, 0)
      putDate(det, "mserp_startdate", from)
      putDate(det, "mserp_enddate", to)
      details.push(det)
    })
  }
  return { rows, details }
}

/* ── Proje ürün satırları ── */
function projLines(vs) {
  return vs.map(({ meta: m }, i) => {
    const r = {
      mserp_dmoaiprojlineentityid: `00012be5-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_projid: m.projid,
      mserp_maintraderid: TRADER,
      mserp_itemid: m.p.item,
      mserp_qty: m.qtyT * 1000,
      mserp_unitid: "KG",
      mserp_unitprice: m.cfr,
      mserp_salesprice: m.fob,
      mserp_priceunit: 1,
      mserp_currencycode: "USD",
      mserp_extproductlevel01: m.p.l1,
      mserp_extproductlevel02: m.p.l2,
      mserp_extproductlevel03: m.p.l3,
      mserp_qualitycategoryid: "Q1",
    }
    putDate(r, "mserp_startdate", m.ld)
    putDate(r, "mserp_enddate", m.dischEnd)
    return r
  })
}

/* ── Tahmini giderler (USD/t) ── */
function estimates(vs) {
  const out = []
  let n = 0
  for (const { meta: m } of vs) {
    rollFor(m.call, m.i, 52000)
    const items = [
      ["freight", m.term === "FOB" ? 0 : m.freightNow],
      ["loadSurvey", round(between(0.22, 0.4))],
      ["dischargeSurvey", round(between(0.25, 0.45))],
      ["insurance", round(m.cfr * 0.0012)],
      ["broker", round(between(0.4, 0.75))],
      ["interest", round(m.fob * between(0.006, 0.012))],
      ["agency", round(between(0.15, 0.35))],
    ].filter(([, v]) => v > 0)
    for (const [k, v] of items) {
      const [code, name] = EXPENSES[k]
      n++
      out.push({
        mserp_dmoaiprojestexpenseentityid: `00012be6-0000-4000-8000-${pad(n, 12)}`,
        mserp_projid: m.projid,
        mserp_dmoplanprojectid: m.projid,
        mserp_extdmoprojid: "",
        mserp_maintraderid: TRADER,
        mserp_dmoexpensetype: code,
        // Bütçe kartı navlun ve sigortayı bu etiketten ayırır (`composeProjects.ts`)
        "mserp_dmoexpensetype@OData.Community.Display.V1.FormattedValue": name,
        mserp_expensename: name,
        mserp_expamountusdd: v,
      })
    }
  }
  return out
}

/* ── Faturalar: satış (1) ve satınalma (2) ── */
function invoiceLines(vs) {
  const out = []
  let n = 0
  let inv = 4100
  for (const { meta: m } of vs) {
    if (m.blDate > TODAY) continue
    rollFor(m.call, m.i, 63000)
    const qtyKg = Math.round(m.qtyT * 1000 * between(0.996, 1.004))
    const area = m.company.toLowerCase()
    const common = {
      mserp_projid: m.projid,
      mserp_projname: m.projname,
      mserp_maintraderid: TRADER,
      mserp_traderid: TRADER,
      mserp_ordermaintraderid: TRADER,
      mserp_ordertraderid: TRADER,
      mserp_itemid: m.p.item,
      mserp_itemname: m.p.name,
      mserp_unit: "KG",
      mserp_priceunit: 1000,
      mserp_qty: qtyKg,
      mserp_currencycode: "USD",
      mserp_imonumber: m.imo,
      mserp_vesselname: m.vessel,
      mserp_dmoprojectsegment: m.segment,
      mserp_isfinancing: 0,
      mserp_isintercompany: 0,
      mserp_intercompanyinventtransid: null,
      mserp_dataareaid: area,
      mserp_dmodataareaid: area,
      mserp_linenum: 1,
    }
    putDate(common, "mserp_executionperiod", m.exec)
    // Haziran'da yüklenip Temmuz'da biten sefer, kârının yazıldığı yılda faturalanır: yılın toplamı eksilmesin
    const billed = Math.min(TODAY, Math.max(m.blDate, fiscalStart(m.exec)))
    // Satınalma (yükleme sonrası)
    n++
    const pAmt = round((qtyKg / 1000) * m.fob)
    const pur = {
      ...common,
      mserp_dmoaiprojinvoicelineentityid: `00012beb-0000-4000-8000-${pad(n, 12)}`,
      mserp_side: 2,
      mserp_ordertype: OPT + 2,
      mserp_orderid: recordNo.purchaseOrder(4100 + n * 3),
      mserp_ordername: m.seller,
      mserp_invoiceid: recordNo.supplierInvoice(20000 + inv++),
      mserp_price: m.fob,
      mserp_lineamount: pAmt,
      mserp_lineamountmst: round(pAmt * TRY_PER_USD),
      mserp_linerecid: 8100 + n,
      mserp_primaryfield: `${8100 + n} | 2`,
      mserp_dlvdate: null,
    }
    putDate(pur, "mserp_invoicedate", billed)
    out.push(pur)
    // Satış (konşimento + 2 gün)
    n++
    const sAmt = round((qtyKg / 1000) * m.cfr)
    const sal = {
      ...common,
      mserp_dmoaiprojinvoicelineentityid: `00012beb-0000-4000-8000-${pad(n, 12)}`,
      mserp_side: 1,
      mserp_ordertype: OPT + 2,
      mserp_orderid: recordNo.salesOrder(6200 + n * 3),
      mserp_ordername: m.buyer,
      mserp_invoiceid: recordNo.salesInvoice(30000 + inv++),
      mserp_price: m.cfr,
      mserp_lineamount: sAmt,
      mserp_lineamountmst: round(sAmt * TRY_PER_USD),
      mserp_linerecid: 8100 + n,
      mserp_primaryfield: `${8100 + n} | 1`,
    }
    // Alışla aynı ayda kalır: fatura ayına göre kâr tablosunda maliyet ve gelir ayrı aylara düşmesin.
    const soldAt = Math.min(TODAY, billed + 2 * DAY, monthEnd(billed))
    putDate(sal, "mserp_invoicedate", soldAt)
    putDate(sal, "mserp_dlvdate", soldAt)
    out.push(sal)
  }
  return out
}

/* ── Gerçekleşen giderler ── */
function realizedExpenses(vs) {
  const out = []
  let n = 0
  for (const { meta: m } of vs) {
    if (m.blDate > TODAY) continue
    const area = m.company.toLowerCase()
    rollFor(m.call, m.i, 74000)
    const items = [], ship = m.call?.mode ? m.vessel : `MV ${m.vessel}`
    if (m.term !== "FOB") items.push(["freight", m.freight * m.qtyT * between(0.98, 1.01), m.blDate, `Freight invoice, ${ship}`, 200000000, "E0.01.1"])
    items.push(["loadSurvey", m.qtyT * between(0.2, 0.38), m.loadEnd, "Loading supervision", 200000003, recordNo.supplier(1301)])
    items.push(["insurance", m.qtyT * m.cfr * 0.0011, m.blDate, `Cargo insurance, ${ship}`, 200000003, recordNo.supplier(1314)])
    items.push(["broker", m.qtyT * between(0.4, 0.7), m.blDate + 3 * DAY, "Broker commission", 200000003, recordNo.supplier(1327)])
    if (m.arrival <= TODAY) items.push(["agency", m.qtyT * between(0.15, 0.3), m.arrival, `${m.call?.mode ? "Customs agency" : "Port agency"}, ${m.to}`, 200000003, recordNo.supplier(1340)])
    if (m.dischEnd <= TODAY) {
      items.push(["dischargeSurvey", m.qtyT * between(0.22, 0.42), m.dischEnd, "Discharge supervision", 200000003, recordNo.supplier(1301)])
      items.push(["interest", m.qtyT * m.fob * between(0.0055, 0.011), m.dischEnd + 5 * DAY, `Supplier interest, ${ship}`, 200000003, recordNo.supplier(1301)])
      // Demuraj armatöre ödenir, erken bitirme primi ondan alınır: biri gideri artırır, öteki azaltır
      if (m.call) {
        if (m.overUsd) items.push(["demurrage", m.overUsd, m.dischEnd + 9 * DAY, `Demurrage at ${m.to}, ${ship}`, 200000003, recordNo.supplier(1353)])
      } else if (R() < 0.35) items.push(["demurrage", between(16000, 84000), m.dischEnd + 9 * DAY, `Demurrage at ${m.to}, ${ship}`, 200000003, recordNo.supplier(1353)])
      else if (R() < 0.4) items.push(["despatch", -between(8000, 40000), m.dischEnd + 9 * DAY, `Despatch at ${m.from}, ${ship}`, 200000003, recordNo.supplier(1353)])
    }
    for (const [k, amount, when, desc, accType, acc] of items) {
      if (when > TODAY) continue
      const [code, name] = EXPENSES[k]
      n++
      const amt = round(amount)
      const r = {
        mserp_dmoaiprojrealizedexpenseentityid: `00012bea-0000-4000-8000-${pad(n, 12)}`,
        mserp_projid: m.projid,
        mserp_dimprojid: m.projid,
        mserp_projname: m.projname,
        mserp_maintraderid: TRADER,
        mserp_traderid: TRADER,
        mserp_isowner: 1,
        mserp_projshare: 1,
        mserp_distribtype: OPT,
        mserp_attributionsource: 1,
        mserp_posted: OPT + 1,
        mserp_isreturned: OPT,
        mserp_dataareaid: area,
        mserp_dmodataareaid: area,
        mserp_expensenum: recordNo.expense(10400 + n),
        mserp_documentnum: recordNo.document(820000 + n * 3),
        mserp_expenselinerecid: 9100 + n,
        mserp_expenselinerecid_bigint: 9100 + n,
        mserp_primaryfield: `${9100 + n} | ${m.projid} | 1`,
        mserp_linenum: 1,
        mserp_accounttype: accType,
        mserp_accountnum: acc,
        mserp_expenseid: code,
        mserp_expensename: name,
        mserp_description: desc,
        mserp_dmodescription: "",
        mserp_refexpenseid: "",
        mserp_voucher: "",
        mserp_currencycode: "USD",
        mserp_amountcur: amt,
        mserp_projamountcur: amt,
        mserp_amountmst: round(amt * TRY_PER_USD),
        mserp_exchrate: TRY_PER_USD,
        mserp_exchratesecond: 1,
        mserp_imonumber: m.imo,
        mserp_vesselname: m.vessel,
        mserp_dmoprojectsegment: m.segment,
      }
      putDate(r, "mserp_transdate", when)
      out.push(r)
    }
  }
  return out
}

/* ── Segment bütçesi (aylık) ── */
function budgetLines() {
  const out = []
  const start = new Date(fiscalStart(TODAY)).getUTCFullYear()
  for (let k = 0; k < 24; k++) {
    const end = Date.UTC(start - 1, 7 + k, 0)
    for (const b of hqBudget(new Date(end).toISOString().slice(0, 7))) {
      const lines = [
        ["Sales Budget", b.sales, b.tons],
        ["Purchase Budget", b.purchase, b.tons],
        ["Trade costs", b.trade, 0],
        ["Other Fixed Costs", b.fixed, 0],
        ["Finance result", b.finance, 0],
      ]
      for (const [id, amount, qty] of lines) {
        out.push({
          mserp_dmoaiprojectbudgetlineentityid: `00012551-0000-4000-8000-${pad(out.length + 1, 12)}`,
          mserp_segment: b.segment,
          mserp_year: isoAt(end),
          mserp_projectexpenseid: id,
          mserp_amount: amount,
          mserp_qty: qty,
        })
      }
    }
  }
  return out
}

/* ── Döviz kurları (günlük, çift başına) ── */
const PAIRS = [
  // çift kimliği, başlangıç, yıllık kayma
  [FX_DIRECT.EUR, 1.09, 0.012],
  [FX_DIRECT.GBP, 1.27, 0.014],
  [FX_INVERTED.TRY, 36.2, 0.045],
]
function fxRates() {
  const out = []
  const from = Date.UTC(2024, 10, 1)
  let n = 0
  for (const [pair, start, drift] of PAIRS) {
    const r = rng(pair)
    let v = start
    for (let t = from; t <= TODAY; t += DAY) {
      const years = (t - from) / (365 * DAY)
      const base = start * (1 + drift * years)
      v = base * (1 + (r() - 0.5) * 0.012)
      n++
      out.push({
        mserp_exchangeratebientityid: `000115bb-0000-4000-8000-${pad(n, 12)}`,
        mserp_exchangeratecurrencypair: pair,
        mserp_exchangerate: round(v * 100, 6),
        mserp_validfrom: isoAt(t),
      })
    }
  }
  return out
}

/* ── Gider türü kurulumu (ad sözlüğü) ── */
function expenseSetup() {
  const out = []
  for (const { area: a } of COMPANIES) for (const [code, name] of Object.values(EXPENSES)) out.push({ mserp_dataareaid: a, mserp_expenseid: code, mserp_name: name })
  return out
}

/* ── Eski yol (legacy) tabloları: v2 düşerse ve $apply toplamları için ── */
function legacyInvoices(lines) {
  const cust = []
  const vend = []
  for (const l of lines) {
    const base = {
      mserp_invoiceid: l.mserp_invoiceid,
      mserp_invoicedate: l.mserp_invoicedate,
      mserp_itemid: l.mserp_itemid,
      mserp_name: l.mserp_itemname,
      mserp_qty: l.mserp_qty,
      mserp_lineamount: l.mserp_lineamount,
      mserp_currencycode: l.mserp_currencycode,
      mserp_intercompanyinventtransid: null,
    }
    if (l.mserp_side === 1) {
      cust.push({ ...base, mserp_extdmoprojid: l.mserp_projid, mserp_exttraderid: TRADER, mserp_salesid: l.mserp_orderid, mserp_salesname: l.mserp_ordername, mserp_salesprice: l.mserp_price, mserp_dlvdate: l.mserp_dlvdate })
    } else {
      vend.push({ ...base, mserp_purchtable_etgtryprojid: l.mserp_projid, mserp_purchtable_etgtraderid: TRADER, mserp_purchtable_etgmaintraderid: TRADER, mserp_purchid: l.mserp_orderid, mserp_purchtable_purchname: l.mserp_ordername, mserp_purchprice: l.mserp_price })
    }
  }
  return { cust, vend }
}

let cached = null
/** Sefer dünyası: diğer modüller (finans, P&L) aynı seferleri kullanır. */
export function tradeWorld() {
  cached ??= (() => {
    const voyages = buildVoyages()
    const leaves = splitVoyages(voyages)
    const invoices = invoiceLines(leaves)
    const realized = realizedExpenses(leaves)
    return { voyages, leaves, invoices, realized, estimated: estimates(leaves) }
  })()
  return cached
}

export function buildTrade() {
  const { voyages, leaves, invoices, realized, estimated } = tradeWorld()
  const legacy = legacyInvoices(invoices)
  const subs = subProjects(leaves)
  return {
    // Bölünen seferin gemi planı alt projelerindedir
    mserp_dmoaivoyageentities: voyages.map(({ row, meta }) => (isSplit(meta) ? { ...row, mserp_dmoshipprojid: "" } : row)),
    // Gemi planı satır kimlikleri (düzenleme için)
    mserp_dmoaiprojectshiprelationentities: leaves.map((v, i) => ({
      ...v.row,
      mserp_dmoaiprojectshiprelationentityid: `00012553-0000-4000-8000-${pad(i + 1, 12)}`,
    })),
    mserp_extdmoprojecttableentities: voyages.map((v) => {
      const r = { ...v.row }
      r.mserp_extdmoprojecttableentityid = r.mserp_dmoaivoyageentityid
      return r
    }),
    mserp_dmofleetvesseltableentities: voyages.filter((v) => v.meta.vessel && !v.meta.call?.parcel).map((v, i) => ({
      mserp_dmofleetvesseltableentityid: `000121bb-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_vesseltable_recid: v.row.mserp_vessel,
      mserp_vesselname: v.row.mserp_vesselname,
      mserp_imonumber: v.row.mserp_imonumber,
    })),
    mserp_dmoaiprojlineentities: projLines(voyages),
    mserp_dmoaiprojectlineentities: projLines(voyages),
    mserp_dmoaiprojsubprojectentities: subs.rows,
    mserp_dmoaiprojsubprojectdetailentities: subs.details,
    mserp_dmosubprojectentities: subs.rows,
    mserp_dmosubprojectdetailsentities: subs.details,
    mserp_dmoaiprojestexpenseentities: estimated,
    mserp_dmoaiprojinvoicelineentities: invoices,
    mserp_dmoaicustinvoicetransentities: legacy.cust,
    mserp_dmoaivendinvoicetransentities: legacy.vend,
    // Eski (legacy) gider tabloları: v2 gerçekleşen gider tablosu yetiyor, bunlar boş
    mserp_dmoaiexpenselineentities: [],
    mserp_dmoaiexpensetableentities: [],
    mserp_dmoaifrtexpenselinedistlineentities: [],
    mserp_dmoaiotherexpenseentities: [],
    mserp_dmoaiotherexpenseprojectlineentities: [],
    mserp_dmoaiextextracostdistributingentities: [],
    mserp_dmoaisalestableentities: [],
    mserp_dmoaipurchtableentities: [],
    mserp_dmoaiprojrealizedexpenseentities: realized,
    mserp_dmoaiprojectbudgetlineentities: budgetLines(),
    mserp_exchangeratebientities: fxRates(),
    mserp_paxexpensesetupentities: expenseSetup(),
    mserp_inventdimbientities: [],
    mserp_companyinfocdrentities: COMPANIES.map(({ code, name }, i) => ({
      mserp_companyinfocdrentityid: `000127c9-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_dataarea: code,
      mserp_name: name,
      mserp_namealias: name.slice(0, 20),
    })),
  }
}
