/**
 * DEMO: kurgusal sefer dünyası — gemiler, projeler, ürün satırları, tahmini giderler,
 * faturalar, gerçekleşen giderler, segment bütçesi ve döviz kurları.
 *
 * Bütün adlar (gemi, karşı taraf, şirket) uydurmadır; limanlar ve deniz yolları gerçektir.
 * Tarihler bugüne göre: bir kısmı tamamlanmış, bir kısmı yolda, bir kısmı yüklemede, bir kısmı planda.
 */

const FV = "@OData.Community.Display.V1.FormattedValue"
const DAY = 86400000
const TODAY = (() => {
  const d = new Date()
  d.setUTCHours(0, 0, 0, 0)
  return d.getTime()
})()

/* ── Tohumlu rastgele (mulberry32) ── */
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const R = rng(20261128)
const between = (a, b) => a + (b - a) * R()
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d

/* ── Tarih yardımcıları ── */
export const isoAt = (ms, h = 0) => new Date(ms + h * 3600000).toISOString().slice(0, 19) + "Z"
export const dayMs = (offset) => TODAY + Math.round(offset) * DAY
export function monthEnd(ms) {
  const d = new Date(ms)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)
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
const fvNum = (n, dec = 6) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec })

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
const TRADER = "TRD-FTB"
const OPT = 200000000

export const COMPANY_NAMES = {
  DTRK: "TYRO AGRO GIDA SAN. VE TİC. A.Ş.",
  DMES: "TYRO MEZOPOTAMYA GIDA A.Ş.",
  TMES: "TYRO MESO TRADING FZE",
  AFZE: "TYRO EM TRADING FZE",
  MFZC: "TYRO MIDDLE EAST FZC",
  TEMA: "TYRO EM DMCC",
  GANA: "TYRO GHANA LTD",
  TNGA: "TYRO NIGERIA LTD",
  DARG: "TYRO ARGENTINA S.A.",
  PAGD: "TYRO PAPER TRADE DMCC",
  TUSA: "TYRO ENERGY USA INC.",
}

// Ürünler: kod, ad, seviyeler, fiyat aralığı (USD/t, FOB), birim
const PRODUCTS = {
  WHEAT: { item: "110012", name: "BUĞDAY - EKMEKLİK 12,5 PROTEİN", l1: "TCR", l2: "THL", l3: "BGD", fob: [218, 242] },
  CORN: { item: "110031", name: "MISIR - SARI DENT", l1: "TCR", l2: "THL", l3: "MSR", fob: [196, 214] },
  BARLEY: { item: "110044", name: "ARPA - YEMLİK", l1: "TCR", l2: "THL", l3: "ARP", fob: [184, 198] },
  SOYBEAN: { item: "112005", name: "SOYA FASULYESİ", l1: "TCR", l2: "YYT", l3: "SOY", fob: [372, 398] },
  "SUNFLOWER SEED OIL": { item: "307210", name: "AYÇİÇEK YAĞI - HAM", l1: "TCR", l2: "YYT", l3: "AYC", fob: [1015, 1085] },
  "LENTIL RED": { item: "331604", name: "KIRMIZI MERCİMEK - FUTBOL", l1: "TCR", l2: "BKL", l3: "MRC", fob: [612, 655] },
  CHICKPEA: { item: "331702", name: "NOHUT - KABULİ 9MM", l1: "TCR", l2: "BKL", l3: "NHT", fob: [690, 735] },
  RICE: { item: "104111", name: "PİRİNÇ - UZUN TANE CİLALI", l1: "TCR", l2: "THL", l3: "PIR", fob: [468, 505] },
}

// Limanlar: ad, ülke, kayıt kimliği
const PORT = {
  Novorossiysk: ["Russia", 5637144701],
  Taman: ["Russia", 5637144702],
  Kavkaz: ["Russia", 5637144703],
  Constanța: ["Romania", 5637144704],
  Odesa: ["Ukraine", 5637144705],
  Chornomorsk: ["Ukraine", 5637144706],
  Varna: ["Bulgaria", 5637144707],
  Burgas: ["Bulgaria", 5637144708],
  Santos: ["Brazil", 5637144709],
  Paranaguá: ["Brazil", 5637144710],
  Rosario: ["Argentina", 5637144711],
  "Bahia Blanca": ["Argentina", 5637144712],
  "New Orleans": ["United States", 5637144713],
  Vancouver: ["Canada", 5637144714],
  Rouen: ["France", 5637144715],
  Astrakhan: ["Russia", 5637144716],
  "Umm Qasr": ["Iraq", 5637144801],
  "Bandar Imam Khomeini": ["Iran", 5637144802],
  Amirabad: ["Iran", 5637144803],
  Djibouti: ["Djibouti", 5637144804],
  Massawa: ["Eritrea", 5637144805],
  "Dar es Salaam": ["Tanzania", 5637144806],
  Tema: ["Ghana", 5637144807],
  Apapa: ["Nigeria", 5637144808],
  "Puerto Cabello": ["Venezuela", 5637144809],
  Mersin: ["Turkey", 5637144810],
  İskenderun: ["Turkey", 5637144811],
  Alexandria: ["Egypt", 5637144812],
  Aqaba: ["Jordan", 5637144813],
  Jeddah: ["Saudi Arabia", 5637144814],
  Chittagong: ["Bangladesh", 5637144815],
}

const BUYERS = [
  "MERIDIAN GRAIN DMCC",
  "SILVERLINE FOODS FZE",
  "HARBORSTONE COMMODITIES S.A.",
  "BLUEWATER FLOUR MILLS LTD",
  "CRESCENT AGRI TRADING LLC",
  "EASTGATE FOOD INDUSTRIES PLC",
  "KESTREL FEED & OILSEEDS S.R.L.",
  "OAKRIDGE PROVISIONS INC.",
  "RIVERBEND GRAIN CO. LTD",
  "SUNVALE COMMODITIES GMBH",
]
const SELLERS = [
  "PAMPAS GRAIN EXPORT S.A.",
  "BLACK SEA AGRO LLC",
  "CERRADO COMMODITIES LTDA",
  "DANUBE CEREALS S.R.L.",
  "VOLGA FIELDS TRADING LLC",
  "PRAIRIE PULSES INC.",
  "GULF COAST GRAIN CORP.",
  "NORMANDIE CÉRÉALES SAS",
]
const OWNERS = ["ANCHORLINE SHIPPING B.V.", "MARINUS BULK CARRIERS LTD", "SEAGATE CHARTERING S.A.", "ORION BULK PTE LTD"]

/**
 * Seferler: gemi, segment, ürün, yükleme → tahliye, miktar (bin ton), yükleme başlangıcı (bugünden gün),
 * teslim şekli, alıcı/satıcı sırası, şirket.
 * Gün değerleri tamamlanmış (<-60), tahliyede/yolda (-40…-5), yüklemede (~0) ve planlı (>0) seferleri karıştırır.
 */
const VOYAGES = [
  ["AEGEAN HARVEST", "Iraq Wheat", "WHEAT", "Novorossiysk", "Umm Qasr", 52, -310, "CFR", 0, 1, "DMES"],
  ["NORDIC TIDE", "Iraq", "SOYBEAN", "Santos", "Umm Qasr", 48, -280, "CFR", 1, 2, "DTRK"],
  ["CORAL MERIDIAN", "Iran", "CORN", "Paranaguá", "Bandar Imam Khomeini", 61, -255, "CFR", 2, 2, "AFZE"],
  ["BLUE ANATOLIA", "Djibouti", "WHEAT", "Constanța", "Djibouti", 33, -232, "CIF", 3, 3, "TEMA"],
  ["SILVER CRESCENT", "International", "LENTIL RED", "Vancouver", "Mersin", 14, -214, "FOB", 4, 5, "DTRK"],
  ["OCEAN PEARL", "Eritrea", "WHEAT", "Odesa", "Massawa", 27, -190, "CFR", 5, 1, "TEMA"],
  ["CASPIAN DAWN", "Iran", "WHEAT", "Astrakhan", "Amirabad", 5.2, -172, "FOB", 2, 4, "AFZE"],
  ["LEVANT STAR", "East Africa", "WHEAT", "Varna", "Dar es Salaam", 38, -150, "CFR", 6, 3, "AFZE"],
  ["GOLDEN FURROW", "Iraq", "CORN", "Rosario", "Umm Qasr", 55, -131, "CFR", 0, 0, "DMES"],
  ["IONIAN WIND", "Ghana", "WHEAT", "Rouen", "Tema", 29, -112, "CFR", 7, 7, "GANA"],
  ["AMBER HORIZON", "Nigeria", "WHEAT", "Novorossiysk", "Apapa", 44, -96, "CFR", 8, 1, "TNGA"],
  ["CAPE OLIVE", "International", "SUNFLOWER SEED OIL", "Chornomorsk", "Alexandria", 8.5, -82, "CIF", 9, 1, "DTRK"],
  ["MISTRAL GRACE", "Central America", "CORN", "New Orleans", "Puerto Cabello", 42, -68, "CFR", 1, 6, "DARG"],
  ["EMERALD SOWER", "Iraq Wheat", "WHEAT", "Taman", "Umm Qasr", 58, -54, "CFR", 0, 4, "DMES"],
  ["BALTIC MEADOW", "Wheat", "WHEAT", "Kavkaz", "İskenderun", 31, -41, "CFR", 3, 4, "DTRK"],
  ["TAURUS VOYAGER", "Iran", "SOYBEAN", "Santos", "Bandar Imam Khomeini", 63, -33, "CFR", 2, 2, "AFZE"],
  ["PONTUS BREEZE", "Djibouti", "WHEAT", "Burgas", "Djibouti", 36, -24, "CIF", 3, 3, "TEMA"],
  ["SAFFRON SKY", "International", "CHICKPEA", "Vancouver", "Jeddah", 12, -16, "CFR", 4, 5, "DTRK"],
  ["AZURE HARVEST", "Iraq", "SOYBEAN", "Paranaguá", "Umm Qasr", 60, -9, "CFR", 1, 2, "DMES"],
  ["LYCIAN SPIRIT", "East Africa", "BARLEY", "Constanța", "Djibouti", 34, -2, "CFR", 6, 3, "AFZE"],
  ["KESTREL BAY", "Ghana", "RICE", "Chittagong", "Tema", 18, 9, "CFR", 7, 0, "GANA"],
  ["SEA MARMARA", "Iraq Wheat", "WHEAT", "Novorossiysk", "Umm Qasr", 55, 21, "CFR", 0, 1, "DMES"],
  ["OPAL TRADER", "Nigeria", "WHEAT", "Rouen", "Apapa", 40, 38, "CFR", 8, 7, "TNGA"],
  ["GRANITE CAPE", "Iran", "CORN", "Bahia Blanca", "Bandar Imam Khomeini", 58, 55, "CFR", 2, 0, "AFZE"],
]

// Seyir süresi (gün) kabaca liman çiftine göre
function transitDays(from, to) {
  const far = ["Santos", "Paranaguá", "Rosario", "Bahia Blanca", "New Orleans", "Vancouver", "Chittagong"]
  const mid = ["Rouen"]
  if (from === "Astrakhan") return 6
  if (far.includes(from)) return to === "Puerto Cabello" ? 9 : to === "Mersin" || to === "Jeddah" ? 36 : 42
  if (mid.includes(from)) return 16
  if (["Umm Qasr", "Bandar Imam Khomeini"].includes(to)) return 19
  if (["Djibouti", "Massawa", "Jeddah"].includes(to)) return 11
  if (["Dar es Salaam"].includes(to)) return 18
  if (["Tema", "Apapa"].includes(to)) return 17
  return 5
}

// Tahmini gider kalemleri: kod, ad, USD/t aralığı
const EXPENSES = {
  freight: ["721024", "İHRACAT BULK - NAVLUN"],
  loadSurvey: ["721035", "İHRACAT BULK - YÜKLEME GÖZETİM GİDERLERİ"],
  dischargeSurvey: ["721036", "İHRACAT BULK - TAHLİYE GÖZETİM GİDERLERİ"],
  insurance: ["721040", "İHRACAT BULK - SİGORTA GİDERİ"],
  broker: ["730007", "İTHALAT BULK - BROKER KOMİSYONU"],
  interest: ["730050", "İTHALAT BULK - SATICI FAİZ GİDERİ"],
  demurrage: ["730060", "İTHALAT BULK - TAHLİYE DEMURAJI"],
  despatch: ["730004", "İTHALAT BULK - YÜKLEME DESPATCH"],
  agency: ["721050", "İHRACAT BULK - ACENTE GİDERLERİ"],
}

const pad = (n, w) => String(n).padStart(w, "0")

/* ── Seferleri kur ── */
function buildVoyages() {
  const out = []
  VOYAGES.forEach((v, i) => {
    const [vessel, segment, product, from, to, kmt, ldOffset, term, bi, si, company] = v
    const p = PRODUCTS[product]
    const projid = `PRJ00000${2600 + i * 7}`
    const qtyT = Math.round(kmt * 1000 + between(-400, 400))
    const fob = round(between(p.fob[0], p.fob[1]))
    const transit = transitDays(from, to)
    const freight = round(product === "SUNFLOWER SEED OIL" ? between(48, 62) : transit > 30 ? between(46, 64) : transit > 14 ? between(28, 38) : between(14, 24))
    const margin = round(between(7, 19))
    const cfr = round(fob + (term === "FOB" ? 0 : freight) + margin)
    const ld = dayMs(ldOffset)
    const loadDays = Math.max(2, Math.round(qtyT / 9000))
    const loadEnd = ld + loadDays * DAY
    const blDate = loadEnd + DAY
    const eta = blDate + transit * DAY
    const arrival = eta + Math.round(between(-1, 2)) * DAY
    const dischDays = Math.max(3, Math.round(qtyT / 6500))
    const dischStart = arrival + 2 * DAY
    const dischEnd = dischStart + dischDays * DAY
    const contract = Math.min(ld - Math.round(between(35, 70)) * DAY, TODAY - (4 + (i % 9)) * DAY)
    const exec = monthEnd(dischEnd)
    const done = (ms) => (ms <= TODAY ? ms : null)

    // Durum
    let status
    if (dischEnd < TODAY - 75 * DAY) status = [OPT + 4, "Closed", "Discharge process completed."]
    else if (dischEnd < TODAY) status = [OPT + 3, "Completed", "Discharge process completed."]
    else if (dischStart <= TODAY) status = [OPT + 2, "Commenced", "Discharge process started."]
    else if (blDate <= TODAY) status = [OPT + 2, "Commenced", "Vessel sailing to discharge port."]
    else if (ld <= TODAY) status = [OPT + 2, "Commenced", "Loading in progress."]
    else if (ld <= TODAY + 30 * DAY) status = [OPT + 1, "Nominated", "Vessel nominated, awaiting laycan."]
    else status = [OPT, "To be nominated", ""]
    const closed = status[1] === "Closed"

    const outturn = dischEnd < TODAY ? round(qtyT * between(0.996, 1.002) , 2) : 0
    const buyer = BUYERS[bi]
    const seller = SELLERS[si]
    const vesselRec = 5637460000 + i * 113
    const imo = String(9400000 + Math.floor(R() * 580000))
    const monthName = new Date(exec).toLocaleString("en-US", { month: "short", timeZone: "UTC" }).toUpperCase()
    const projname = `${(kmt).toLocaleString("de-DE", { maximumFractionDigits: 1 })}KMT // ${product} // ${buyer.split(" ")[0]} // ${monthName} // MV ${vessel}`

    // Demuraj notları
    let demLoad = ""
    let demDisch = ""
    if (dischEnd < TODAY) {
      const r = R()
      if (i % 7 === 3) demDisch = `Detention ${Math.round(between(22, 61)) * 1000} USD`
      else if (r < 0.3) demDisch = `${fvNum(round(between(18000, 140000)), 2).replace(/,/g, "")} USD`
      else if (r < 0.5) demLoad = `LP Despatch: ${Math.round(between(8000, 42000))} USD`
      else demDisch = "no demm"
    }

    const row = {
      mserp_tryaivoyageentityid: `00012be9-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_projid: projid,
      mserp_projname: projname,
      mserp_projgroupid: p.l2 === "YYT" ? "YAGLITOHUM" : p.l2 === "BKL" ? "BAKLIYAT" : "TAHIL",
      mserp_traderid: TRADER,
      mserp_maintraderid: TRADER,
      mserp_currencycode: "USD",
      mserp_dlvmode: "Gemi",
      mserp_dlvmodeid: "Gemi",
      mserp_dlvterm: term,
      mserp_dlvtermid: term,
      mserp_vendaccount: `C${pad(41000 + si * 37, 5)}`,
      mserp_tryprojectsegment: segment,
      mserp_shiptryprojectsegment: segment,
      mserp_companyid: company,
      mserp_tryshipprojid: projid,
      mserp_trylinenum: 1,
      mserp_assignmentid: `FFIX${pad(1400 + i * 3, 6)}`,
      mserp_tryassignmentid: "",
      mserp_vesselname: vessel,
      mserp_imonumber: imo,
      mserp_vesselvoyagenumber: String(1 + (i % 3)),
      mserp_trycargogoods: product,
      mserp_tryloadingport: from,
      mserp_loadingcountryregionid: PORT[from][0],
      mserp_trydischargeport: to,
      mserp_dischargecountryregionid: PORT[to][0],
      mserp_trybuyer: buyer,
      mserp_tryseller: seller,
      mserp_charterepartyname: OWNERS[i % OWNERS.length],
      mserp_charterer: "",
      mserp_paymtermid: i % 3 === 0 ? "CAD" : "LC90",
      mserp_paymentsched: i % 3 === 0 ? "%100P" : "%100P-37 gün",
      // Ödeme durumu: yoldaki birkaç seferde kalan bakiye yazılı
      mserp_trypaymentstatus:
        dischEnd < TODAY - 20 * DAY
          ? "Ödeme tamamlandı"
          : blDate <= TODAY
            ? `%${[70, 80, 90][i % 3]} ÖDENDİ, KALAN ${Math.round(qtyT * cfr * between(0.08, 0.3)).toLocaleString("de-DE")} USD BEKLİYOR`
            : "",
      mserp_trydescription: dischEnd < TODAY ? "TAHLİYE VE ÖDEME TAMAMLANDI" : blDate <= TODAY ? "Konşimento kesildi, gemi yolda." : "",
      mserp_trydemurragereasondesc: demLoad,
      mserp_trydischargedemurragedesc: demDisch,
      mserp_trydemurragereasonexp: demDisch && demDisch !== "no demm" ? "Operational – Port/Warehouse-Related Issues" : "No demurrage",
      mserp_trydischargedemurragereasonexp: demDisch && demDisch !== "no demm" ? "Operational – Port/Warehouse-Related Issues" : "No demurrage",
      mserp_tryshipmentstatus: status[2],
      mserp_paymentstatus: undefined,
      mserp_primaryfield: `FFIX${pad(1400 + i * 3, 6)} |  | 1,00`,
      mserp_refrecid: 5638840000 + i * 17,
      mserp_reftableid: 67016,
      mserp_vesselvoyage: undefined,
      mserp_vessel: vesselRec,
      mserp_vessel_bigint: vesselRec,
      mserp_loadingport: PORT[from][1],
      mserp_loadingport_bigint: PORT[from][1],
      mserp_dischargeporting: PORT[to][1],
      mserp_dischargeporting_bigint: PORT[to][1],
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
      mserp_laycanfrom: null,
      mserp_bookingdate: null,
    }
    delete row.mserp_paymentstatus
    delete row.mserp_vesselvoyage
    putOpt(row, "mserp_status", closed ? OPT + 1 : OPT, closed ? "Closed" : "Open")
    putOpt(row, "mserp_voyagestatus", status[0], status[1])
    const ept = term === "FOB" ? [OPT + 1, "Satınalma"] : [OPT + 2, "Satış"]
    putOpt(row, "mserp_tryexpenseprojecttype", ept[0], ept[1])
    putOpt(row, "mserp_shiptryexpenseprojecttype", ept[0], ept[1])
    putOpt(row, "mserp_voyageouttype", OPT, "None")
    putOpt(row, "mserp_trydemurragereason", OPT, "Null")
    putOpt(row, "mserp_trydischargedemurragereason", OPT, "Null")
    putDate(row, "mserp_contractdate", contract)
    putDate(row, "mserp_executionperiod", exec)
    putDate(row, "mserp_tryloadstartdate", done(ld))
    putDate(row, "mserp_tryloadenddate", done(loadEnd))
    putDate(row, "mserp_trydeparturedatebl", done(blDate), true)
    putDate(row, "mserp_departuredate", done(blDate), true)
    putDate(row, "mserp_tryestimatedtimeofdeparture", blDate > TODAY ? blDate : null)
    // Kilometre taşları (ERP formu): LP-ETA = tryestimatedtimeofarrival, LP-NOR = trynoraccepteddate,
    // DP-ETA = arrivaldate (planlı da olur), DP-NOR = tryarrivalconfirmdate
    putDate(row, "mserp_tryestimatedtimeofarrival", ld - 2 * DAY)
    putDate(row, "mserp_trynoraccepteddate", done(ld - DAY))
    putDate(row, "mserp_arrivaldate", arrival <= TODAY ? arrival : eta, true)
    putDate(row, "mserp_tryarrivalconfirmdate", done(arrival + DAY), true)
    putDate(row, "mserp_trydischargestartdate", done(dischStart), true)
    putDate(row, "mserp_trydischargeenddate", done(dischEnd), true)
    putNum(row, "mserp_cargoquantity", blDate <= TODAY ? round(qtyT * between(0.995, 1.005), 2) : qtyT)
    putNum(row, "mserp_outturnquantity", outturn)
    // ERP'de bu alan yükün tahmini bedeli (miktar × fiyat), navlun değil
    putNum(row, "mserp_netfreightamount", round(cfr * qtyT))
    putNum(row, "mserp_loadingtime", loadDays, 0)
    putNum(row, "mserp_transittime", transit, 0)
    putNum(row, "mserp_evacuationtime", dischDays, 0)
    putNum(row, "mserp_transfertime", Math.round((dischEnd - contract) / DAY), 0)
    putNum(row, "mserp_trylinenum", 1, 10)

    out.push({
      row,
      meta: { i, projid, vessel, imo, segment, product, p, qtyT, fob, cfr, freight, term, company, buyer, seller, ld, loadEnd, blDate, eta, arrival, dischStart, dischEnd, exec, projname, status: status[1] },
    })
  })
  return out
}

/* ── Proje ürün satırları ── */
function projLines(vs) {
  return vs.map(({ meta: m }, i) => {
    const r = {
      mserp_tryaiprojlineentityid: `00012be5-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_projid: m.projid,
      mserp_maintraderid: TRADER,
      mserp_itemid: m.p.item,
      mserp_qty: m.qtyT * 1000,
      mserp_unitid: "KG",
      mserp_unitprice: m.cfr,
      mserp_salesprice: m.fob,
      mserp_priceunit: 1,
      mserp_currencycode: "USD",
      mserp_etgproductlevel01: m.p.l1,
      mserp_etgproductlevel02: m.p.l2,
      mserp_etgproductlevel03: m.p.l3,
      mserp_qualitycategoryid: "K1",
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
    const items = [
      ["freight", m.term === "FOB" ? 0 : m.freight],
      ["loadSurvey", round(between(0.22, 0.4))],
      ["dischargeSurvey", round(between(0.25, 0.45))],
      ["insurance", round(m.cfr * 0.0012)],
      ["broker", round(between(0.4, 0.75))],
      ["interest", round(between(1.6, 3.4))],
      ["agency", round(between(0.15, 0.35))],
    ].filter(([, v]) => v > 0)
    for (const [k, v] of items) {
      const [code, name] = EXPENSES[k]
      n++
      out.push({
        mserp_tryaiprojestexpenseentityid: `00012be6-0000-4000-8000-${pad(n, 12)}`,
        mserp_projid: m.projid,
        mserp_tryplanprojectid: m.projid,
        mserp_etgtryprojid: "",
        mserp_maintraderid: TRADER,
        mserp_tryexpensetype: code,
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
      mserp_tryprojectsegment: m.segment,
      mserp_isfinancing: 0,
      mserp_isintercompany: 0,
      mserp_intercompanyinventtransid: null,
      mserp_dataareaid: area,
      mserp_trydataareaid: area,
      mserp_linenum: 1,
    }
    putDate(common, "mserp_executionperiod", m.exec)
    // Satınalma (yükleme sonrası)
    n++
    const pAmt = round((qtyKg / 1000) * m.fob)
    const pur = {
      ...common,
      mserp_tryaiprojinvoicelineentityid: `00012beb-0000-4000-8000-${pad(n, 12)}`,
      mserp_side: 2,
      mserp_ordertype: OPT + 2,
      mserp_orderid: `${m.company}TAS${pad(340000 + n * 11, 9)}`,
      mserp_ordername: m.seller,
      mserp_invoiceid: `SI${pad(26000 + inv++, 7)}`,
      mserp_price: m.fob,
      mserp_lineamount: pAmt,
      mserp_lineamountmst: round(pAmt * 41.8),
      mserp_linerecid: 5641400000 + n,
      mserp_primaryfield: `${5641400000 + n} | 2`,
      mserp_dlvdate: null,
    }
    putDate(pur, "mserp_invoicedate", m.blDate)
    out.push(pur)
    // Satış (konşimento + 2 gün)
    n++
    const sAmt = round((qtyKg / 1000) * m.cfr)
    const sal = {
      ...common,
      mserp_tryaiprojinvoicelineentityid: `00012beb-0000-4000-8000-${pad(n, 12)}`,
      mserp_side: 1,
      mserp_ordertype: OPT + 2,
      mserp_orderid: `${m.company}SSS${pad(162000 + n * 7, 9)}`,
      mserp_ordername: m.buyer,
      mserp_invoiceid: `TAR2026${pad(inv++, 9)}`,
      mserp_price: m.cfr,
      mserp_lineamount: sAmt,
      mserp_lineamountmst: round(sAmt * 41.8),
      mserp_linerecid: 5641400000 + n,
      mserp_primaryfield: `${5641400000 + n} | 1`,
    }
    putDate(sal, "mserp_invoicedate", Math.min(TODAY, m.blDate + 2 * DAY))
    putDate(sal, "mserp_dlvdate", Math.min(TODAY, m.blDate + 2 * DAY))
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
    const items = []
    if (m.term !== "FOB") items.push(["freight", m.freight * m.qtyT * between(0.98, 1.01), m.blDate, `MV ${m.vessel} FREIGHT INVOICE`, 200000000, "198.011.017"])
    items.push(["loadSurvey", m.qtyT * between(0.2, 0.38), m.loadEnd, "LOADING SUPERVISION", 200000003, "C04288"])
    items.push(["insurance", m.qtyT * m.cfr * 0.0011, m.blDate, `CARGO INSURANCE MV ${m.vessel}`, 200000003, "C05120"])
    items.push(["broker", m.qtyT * between(0.4, 0.7), m.blDate + 3 * DAY, "BROKER COMMISSION", 200000003, "C07311"])
    if (m.arrival <= TODAY) items.push(["agency", m.qtyT * between(0.15, 0.3), m.arrival, `PORT AGENCY ${m.vessel}`, 200000003, "C09123"])
    if (m.dischEnd <= TODAY) {
      items.push(["dischargeSurvey", m.qtyT * between(0.22, 0.42), m.dischEnd, "DISCHARGE SUPERVISION", 200000003, "C04288"])
      items.push(["interest", m.qtyT * between(1.4, 3.1), m.dischEnd + 5 * DAY, `MV ${m.vessel} INTEREST`, 200000003, "C04288"])
      if (R() < 0.35) items.push(["demurrage", between(18000, 120000), m.dischEnd + 9 * DAY, `MV ${m.vessel} DEMURRAGE AT ${m.eta ? "DISCHARGE PORT" : ""}`.trim(), 200000001, "C25344"])
      else if (R() < 0.4) items.push(["despatch", -between(8000, 40000), m.dischEnd + 9 * DAY, `MV ${m.vessel} LOADPORT DESPATCH`, 200000001, "C25344"])
    }
    for (const [k, amount, when, desc, accType, acc] of items) {
      if (when > TODAY) continue
      const [code, name] = EXPENSES[k]
      n++
      const amt = round(amount)
      const r = {
        mserp_tryaiprojrealizedexpenseentityid: `00012bea-0000-4000-8000-${pad(n, 12)}`,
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
        mserp_trydataareaid: area,
        mserp_expensenum: `${m.company}MSN${pad(1000 + n, 6)}`,
        mserp_documentnum: `D${pad(820000 + n * 3, 7)}`,
        mserp_expenselinerecid: 5641600000 + n,
        mserp_expenselinerecid_bigint: 5641600000 + n,
        mserp_primaryfield: `${5641600000 + n} | ${m.projid} | 1`,
        mserp_linenum: 1,
        mserp_accounttype: accType,
        mserp_accountnum: acc,
        mserp_expenseid: code,
        mserp_expensename: name,
        mserp_description: desc,
        mserp_trydescription: "",
        mserp_refexpenseid: "",
        mserp_voucher: "",
        mserp_currencycode: "USD",
        mserp_amountcur: amt,
        mserp_projamountcur: amt,
        mserp_amountmst: round(amt * 41.8),
        mserp_exchrate: 41.8,
        mserp_exchratesecond: 1,
        mserp_imonumber: m.imo,
        mserp_vesselname: m.vessel,
        mserp_tryprojectsegment: m.segment,
      }
      putDate(r, "mserp_transdate", when)
      out.push(r)
    }
  }
  return out
}

/* ── Segment bütçesi (aylık) ── */
const BUDGET_SEGMENTS = {
  "Iraq Wheat": [52000, 245],
  Iraq: [48000, 330],
  Iran: [55000, 300],
  Djibouti: [30000, 260],
  Eritrea: [22000, 255],
  "East Africa": [30000, 250],
  Ghana: [20000, 330],
  Nigeria: [36000, 262],
  "Central America": [32000, 248],
  International: [16000, 640],
  Wheat: [25000, 252],
}
function budgetLines() {
  const out = []
  const now = new Date(TODAY)
  const fyStart = now.getUTCMonth() >= 6 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
  let n = 0
  for (let fy = fyStart - 1; fy <= fyStart; fy++) {
    for (let k = 0; k < 12; k++) {
      const y = fy + (k >= 6 ? 1 : 0)
      const mo = ((6 + k) % 12) + 1
      const end = Date.UTC(y, mo, 0)
      for (const [seg, [qty, price]] of Object.entries(BUDGET_SEGMENTS)) {
        const season = 0.75 + 0.5 * Math.abs(Math.sin((k + seg.length) * 0.9))
        const q = Math.round((qty * season) / 1000) * 1000
        const revenue = round(q * price)
        const cogs = round(revenue * between(0.905, 0.93))
        const trade = round(revenue * between(0.02, 0.035))
        const lines = [
          ["Sales Budget", revenue, q],
          ["Purchase Budget", cogs, q],
          ["Trade", trade, 0],
          ["Other Fixed Costs", round(between(18000, 60000)), 0],
          ["Finance Income/(Expe", round(revenue * 0.006), 0],
        ]
        for (const [id, amount, qq] of lines) {
          n++
          out.push({
            mserp_tryaiprojectbudgetlineentityid: `00012551-0000-4000-8000-${pad(n, 12)}`,
            mserp_segment: seg,
            mserp_year: isoAt(end),
            mserp_projectexpenseid: id,
            mserp_amount: amount,
            mserp_qty: qq,
          })
        }
      }
    }
  }
  return out
}

/* ── Döviz kurları (TCMB tipi çiftler) ── */
const PAIRS = [
  // çift kimliği, başlangıç, yıllık kayma, ham değer dönüşümü
  [5637146171, 1.08, 0.03, (v) => v * 100], // EUR → USD
  [5637146180, 1.27, 0.02, (v) => v * 100], // GBP
  [5637146192, 0.0112, -0.05, (v) => v * 100], // RUB
  [5637146184, 0.000763, 0, (v) => v * 100], // IQD
  [5637146139, 34.2, 0.24, (v) => v * 100], // USD → TRY (ters)
]
function fxRates() {
  const out = []
  const from = Date.UTC(2024, 10, 1)
  let n = 0
  for (const [pair, start, drift, raw] of PAIRS) {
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
        mserp_exchangerate: round(raw(v), 6),
        mserp_validfrom: isoAt(t),
      })
    }
  }
  return out
}

/* ── Gider türü kurulumu (ad sözlüğü) ── */
function expenseSetup() {
  const areas = ["dtrk", "dmes", "tmes", "afze", "tema", "gana", "tnga", "darg", "pagd"]
  const out = []
  for (const a of areas) for (const [code, name] of Object.values(EXPENSES)) out.push({ mserp_dataareaid: a, mserp_expenseid: code, mserp_name: name })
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
      cust.push({ ...base, mserp_etgtryprojid: l.mserp_projid, mserp_etgtraderid: TRADER, mserp_salesid: l.mserp_orderid, mserp_salesname: l.mserp_ordername, mserp_salesprice: l.mserp_price, mserp_dlvdate: l.mserp_dlvdate })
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
    const invoices = invoiceLines(voyages)
    return { voyages, invoices, realized: realizedExpenses(voyages) }
  })()
  return cached
}

export function buildTrade() {
  const { voyages, invoices, realized } = tradeWorld()
  const legacy = legacyInvoices(invoices)
  return {
    mserp_tryaivoyageentities: voyages.map((v) => v.row),
    // Gemi planı satır kimlikleri (düzenleme için)
    mserp_tryaiprojectshiprelationentities: voyages.map((v, i) => ({
      ...v.row,
      mserp_tryaiprojectshiprelationentityid: `00012553-0000-4000-8000-${pad(i + 1, 12)}`,
    })),
    mserp_etgtryprojecttableentities: voyages.map((v) => {
      const r = { ...v.row }
      r.mserp_etgtryprojecttableentityid = r.mserp_tryaivoyageentityid
      return r
    }),
    mserp_tryvlxvesseltableentities: voyages.map((v, i) => ({
      mserp_tryvlxvesseltableentityid: `000121bb-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_vesseltable_recid: v.row.mserp_vessel,
      mserp_vesselname: v.row.mserp_vesselname,
      mserp_imonumber: v.row.mserp_imonumber,
    })),
    mserp_tryaiprojlineentities: projLines(voyages),
    mserp_tryaiprojectlineentities: projLines(voyages),
    mserp_tryaiprojsubprojectentities: [],
    mserp_tryaiprojsubprojectdetailentities: [],
    mserp_trysubprojectentities: [],
    mserp_trysubprojectdetailsentities: [],
    mserp_tryaiprojestexpenseentities: estimates(voyages),
    mserp_tryaiprojinvoicelineentities: invoices,
    mserp_tryaicustinvoicetransentities: legacy.cust,
    mserp_tryaivendinvoicetransentities: legacy.vend,
    // Eski (legacy) gider tabloları: v2 gerçekleşen gider tablosu yetiyor, bunlar boş
    mserp_tryaiexpenselineentities: [],
    mserp_tryaiexpensetableentities: [],
    mserp_tryaifrtexpenselinedistlineentities: [],
    mserp_tryaiotherexpenseentities: [],
    mserp_tryaiotherexpenseprojectlineentities: [],
    mserp_tryaietgextracostdistributingentities: [],
    mserp_tryaisalestableentities: [],
    mserp_tryaipurchtableentities: [],
    mserp_tryaiprojrealizedexpenseentities: realized,
    mserp_tryaiprojectbudgetlineentities: budgetLines(),
    mserp_exchangeratebientities: fxRates(),
    mserp_paxexpensesetupentities: expenseSetup(),
    mserp_inventdimbientities: [],
    mserp_companyinfocdrentities: Object.entries(COMPANY_NAMES).map(([code, name], i) => ({
      mserp_companyinfocdrentityid: `000127c9-0000-4000-8000-${pad(i + 1, 12)}`,
      mserp_dataarea: code,
      mserp_name: name,
      mserp_namealias: name.slice(0, 20),
    })),
  }
}
