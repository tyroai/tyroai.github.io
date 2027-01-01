/**
 * DEMO: tyro Trade'in seferleri ve liman çağrıları — TAMAMEN KURGU. Günler bugünden ofsettir.
 *
 * Süre hesabı (`laytime`) ve kararların gemi satırına yazılışı (`rowPatch`) da burada: fixtures, anasayfa
 * ("The Watch") ve sohbet asistanı aynı işlevi kullanır, aynı rakam iki ayrı yoldan hesaplanmaz.
 */
import { CARRIERS, DESKS, LOADS } from "./loads.js"
import { callOf, good, loaded, market, second, setKey } from "./sets.js"
import { OWNERS } from "./world.js"

const HOUR = 3600000
const DAY = 24 * HOUR
/** Süre, varış bildiriminden bu kadar saat sonra işlemeye başlar. */
export const TURN_HOURS = 12

/**
 * Seferler: gemi, segment, ürün, yükleme → tahliye, miktar (bin ton), yükleme başlangıcı (bugünden gün),
 * seyir süresi (gün), teslim şekli, alıcı/satıcı sırası, şirket, liman çağrısı.
 *
 * Liman çağrısı (yalnız bugünün çevresindeki seferlerde):
 * `arr` varış günü, `hour` saati, `berth` yanaşma günü, `perDay` anlaşılan tahliye hızı (t/gün), `except` sayılmayan saat,
 * `rate` günlük demuraj (despatch yarısı), `hold` bekleme nedeni, `unpaid` ödenmemiş pay, `margin` ton başına marj,
 * `laycan` [baş, son], `loadEta` yükleme limanına varış, `report` acentenin bildirdiği yeni varış, `docs` bekleyen belge,
 * `offers` gemisiz yükün teklifleri, `parcel` önceki satırdaki geminin ikinci partisi.
 */
const SHIPS = [
  ["AEGEAN LANTERN", "Philippines Cement", "CLINKER", "Hai Phong", "Manila", 48, -310, 4, "CFR", 1, 3, "TYPH"],
  ["NORDIC TIDE", "Poland", "KAOLIN", "Savannah", "Gdańsk", 32, -280, 16, "CFR", 5, 1, "TYPL"],
  ["CORAL MERIDIAN", "Thailand", "SODA ASH", "Derince", "Laem Chabang", 41, -255, 24, "CFR", 2, 0, "TYSG"],
  ["BLUE ANATOLIA", "Namibia", "WHITE CEMENT", "Casablanca", "Walvis Bay", 18, -232, 14, "CIF", 3, 5, "TYNA"],
  ["SILVER CRESCENT", "Home Plants", "ILMENITE", "Richards Bay", "Derince", 26, -214, 24, "FOB", 4, 2, "TYDZ"],
  ["COPPER PARASOL", "South Africa", "BARITE", "Casablanca", "Cape Town", 21, -190, 16, "CFR", 11, 5, "TYNL"],
  ["CELTIC DAWN", "UK & Ireland", "WOOD PELLETS", "Riga", "Liverpool", 14, -172, 6, "FOB", 6, 7, "TYUK"],
  ["LEVANT STAR", "Malaysia", "BENTONITE", "Kandla", "Port Klang", 30, -150, 8, "CFR", 7, 6, "TYSG"],
  ["GOLDEN ASTROLABE", "Philippines Cement", "CLINKER", "Hai Phong", "Cebu", 46, -131, 5, "CFR", 1, 3, "TYPH"],
  ["IONIAN WIND", "Andes", "WHITE CEMENT", "Aalborg", "Callao", 27, -112, 25, "CFR", 8, 4, "TYNL"],
  ["AMBER HORIZON", "Poland", "ILMENITE", "Richards Bay", "Gdańsk", 38, -98, 27, "CFR", 5, 2, "TYPL"],
  ["CAPE OLIVINE", "Iberia", "ZIRCON SAND", "Bunbury", "Valencia", 8.5, -92, 26, "CIF", 9, 8, "TYNL"],
  ["MISTRAL GRACE", "Thailand", "TALC", "Karachi", "Laem Chabang", 24, -75, 13, "CFR", 2, 6, "TYSG"],

  // Son altı haftada biten
  ["MARBLE FINCH", "South Africa", "BARITE", "Casablanca", "Cape Town", 20, -40, 16, "CFR", 11, 5, "TYNL",
    { arr: -21, hour: 15, berth: -19, perDay: 2600, rate: 11800 }],
  ["BALTIC AMULET", "UK & Ireland", "WHITE CEMENT", "Aalborg", "Waterford", 17, -30, 4, "CFR", 10, 4, "TYUK",
    { arr: -22, hour: 9, berth: -18, perDay: 4250, rate: 10400 }],
  ["INDIGO SPARROW", "UK & Ireland", "WOOD PELLETS", "Riga", "Liverpool", 15, -24, 6, "FOB", 6, 7, "TYUK",
    { arr: -15, hour: 4, berth: -13, perDay: 3000, rate: 9650 }],

  // Limanda
  ["EMERALD SEXTANT", "Philippines", "SODA ASH", "Derince", "Manila", 44, -45, 25, "CFR", 0, 0, "TYPH",
    { arr: -13, hour: 6, berth: 8, perDay: 8000, rate: 21750, unpaid: 0.7, hold: ["Berth", "Berth given to an earlier booking"] }],
  ["TAURUS VOYAGER", "Thailand", "SODA ASH", "Derince", "Laem Chabang", 58, -41, 24, "CFR", 2, 0, "TYSG",
    { arr: -9, hour: 10, berth: 2, perDay: 10500, except: 11, rate: 19250, margin: 2.1, hold: ["Documents", "Certificate of origin not released"], docs: { "Certificate of origin": "missing" } }],
  ["WESTERLY BREEZE", "Namibia", "WHITE CEMENT", "Casablanca", "Walvis Bay", 22, -22, 14, "CIF", 3, 5, "TYNA",
    { arr: -4, hour: 7, berth: 4, perDay: 4480, rate: 12400, hold: ["Receiver", "Receiver's silo is full"] }],
  ["SAFFRON SKY", "Iberia", "FELDSPAR", "İzmir", "Valencia", 19, -11, 5, "CFR", 9, 9, "TYDZ",
    { arr: -3, hour: 8, berth: -1, perDay: 2500, rate: 10900 }],
  ["PEARL MANDOLIN", "Philippines Cement", "CLINKER", "Hai Phong", "Manila", 48, -11, 3, "CFR", 1, 3, "TYPH",
    { arr: -2, hour: 11, berth: 1, perDay: 4400, rate: 15600, hold: ["Berth", "First in the berth line"] }],

  // Denizde
  ["GRANITE CAPE", "Andes", "SODA ASH", "Derince", "Callao", 40, -20, 26, "CFR", 8, 0, "TYNL",
    { arr: 11, hour: 9, perDay: 6000, rate: 17300, docs: { "Weight certificate": "draft" } }],
  ["AZURE HALYARD", "Philippines", "ILMENITE", "Richards Bay", "Cebu", 47, -17, 21, "CFR", 0, 2, "TYPH",
    { arr: 10, hour: 13, perDay: 6600, rate: 18600, report: { days: 3, hoursAgo: 14, why: "Headwind south of the Sunda Strait" } }],
  ["CALYPSO REED", "Poland", "KAOLIN", "Savannah", "Gdańsk", 20, -11, 16, "CFR", 5, 1, "TYPL",
    { arr: 10, hour: 5, perDay: 5600, rate: 16200 }],
  ["CALYPSO REED", "Poland", "KAOLIN", "Savannah", "Gdańsk", 14, -11, 16, "CFR", 5, 1, "TYPL",
    { arr: 10, hour: 5, perDay: 5600, rate: 16200, parcel: "VISTULA CERAMIKA SP. Z O.O." }],
  ["QUARTZ HERON", "Malaysia", "BENTONITE", "Kandla", "Port Klang", 31, -7, 8, "CFR", 7, 6, "TYSG",
    { arr: 5, hour: 16, perDay: 6200, rate: 13900, docs: { "Certificate of origin": "draft" } }],

  // Yüklemede ve gemisi belli
  ["LYCIAN SPIRIT", "South Africa", "BENTONITE", "Kandla", "Cape Town", 34, -2, 17, "CFR", 11, 6, "TYNL",
    { arr: 20, hour: 10, perDay: 6000, rate: 14700 }],
  ["KESTREL BAY", "Malaysia", "TALC", "Karachi", "Port Klang", 18, 8, 10, "CFR", 7, 6, "TYSG",
    { hour: 8, perDay: 4200, rate: 10800, laycan: [1, 5], loadEta: 6 }],
  ["SEA MARMARA", "Philippines Cement", "CLINKER", "Hai Phong", "Manila", 50, 21, 3, "CFR", 1, 3, "TYPH",
    { hour: 9, perDay: 5600, rate: 15900, laycan: [18, 23] }],

  // Gemisi henüz belli olmayan yükler
  ["", "Poland", "KAOLIN", "Savannah", "Gdańsk", 36, 11, 16, "CFR", 5, 1, "TYPL",
    { hour: 9, perDay: 5800, rate: 16000, laycan: [9, 14], offers: [["VELVET COMPASS", 0, -0.9, 16, 20], ["QUILLON BAY", 2, 0.6, 9, 31], ["JUNIPER MAST", 3, 2.3, 11, 52]] }],
  ["", "Andes", "WHITE CEMENT", "Aalborg", "Callao", 27, 22, 23, "CFR", 8, 4, "TYNL",
    { hour: 9, perDay: 5100, rate: 13600, laycan: [20, 25], offers: [["OCHRE PILGRIM", 1, 1.4, 20, 44], ["LINDEN TIDE", 3, -0.4, 23, 27], ["BRASS NIGHTJAR", 0, 3.1, 19, 70]] }],
  ["", "Home Plants", "ILMENITE", "Richards Bay", "Derince", 26, 35, 20, "CFR", 4, 2, "TYDZ",
    { hour: 9, perDay: 5400, rate: 12900, laycan: [33, 38], offers: [["CINDER WREN", 2, 0.8, 32, 60], ["TESSEL DAWN", 1, -1.1, 41, 36], ["HOLLOW LARK", 0, 1.9, 34, 90]] }],
]
/** Bütün seferler: önce gemiler, sonra öteki taşıma türleri (`loads.js`). Tırın ve kutunun aldığı yük sete göre değişmez. */
export const VOYAGES = [...SHIPS, ...LOADS].map(([vessel, segment, product, from, to, tons, ...rest], i) => {
  const name = vessel || `#${i}`, call = typeof rest.at(-1) === "object" ? rest.pop() : null
  return [vessel, market(segment), good(product), from, to, call?.mode ? tons : loaded(name, tons), ...rest, ...(call ? [callOf(name, call.parcel ? { ...call, parcel: second(call.parcel) } : call)] : [])]
})

/** Yükü iki alıcıya bölünen (bitmiş) seferler: ikinci partinin alıcısı. */
export const SPLIT_BUYERS = {
  "AEGEAN LANTERN": "MINDORO READY MIX CORP.",
  "NORDIC TIDE": "VISTULA CERAMIKA SP. Z O.O.",
  "CORAL MERIDIAN": "CHAO LAYAN FLOAT GLASS LTD",
}
for (const ship of Object.keys(SPLIT_BUYERS)) SPLIT_BUYERS[ship] = second(SPLIT_BUYERS[ship])

/** Yolun iki durağı: [ad, seyrin payı, bekleme günü]. Ad, pay ve sıra gerçek coğrafyaya göre; deniz mili yaklaşık. */
const WAY = {
  "Hai Phong>Manila": [950, ["Hainan Strait", 0.18, 0], ["South China Sea", 0.55, 0]],
  "Derince>Laem Chabang": [6650, ["Suez Canal", 0.14, 0.8], ["Indian Ocean", 0.55, 0]],
  "Derince>Manila": [7110, ["Suez Canal", 0.13, 0.8], ["Indian Ocean", 0.52, 0]],
  "Derince>Callao": [7600, ["Gibraltar", 0.24, 0], ["Panama Canal", 0.78, 1.2]],
  "Casablanca>Walvis Bay": [4150, ["Canary Islands", 0.14, 0], ["Gulf of Guinea", 0.55, 0]],
  "Casablanca>Cape Town": [4850, ["Canary Islands", 0.12, 0], ["Gulf of Guinea", 0.48, 0]],
  "Richards Bay>Cebu": [6100, ["Mascarene Basin", 0.28, 0], ["Sunda Strait", 0.74, 0]],
  "Richards Bay>Derince": [5400, ["Gulf of Aden", 0.5, 0], ["Suez Canal", 0.84, 0.8]],
  "Savannah>Gdańsk": [4700, ["Grand Banks", 0.3, 0], ["Danish Straits", 0.9, 0]],
  "Aalborg>Waterford": [1250, ["Skagerrak", 0.14, 0], ["English Channel", 0.62, 0]],
  "Aalborg>Callao": [6650, ["English Channel", 0.1, 0], ["Panama Canal", 0.78, 1.2]],
  "Riga>Liverpool": [1700, ["Danish Straits", 0.36, 0], ["Pentland Firth", 0.76, 0]],
  "İzmir>Valencia": [1330, ["Cape Matapan", 0.2, 0], ["Strait of Sicily", 0.55, 0]],
  "Kandla>Port Klang": [2450, ["Cape Comorin", 0.36, 0], ["Malacca Strait", 0.82, 0]],
  "Kandla>Cape Town": [4650, ["Arabian Sea", 0.2, 0], ["Mozambique Channel", 0.64, 0]],
  "Karachi>Port Klang": [2750, ["Cape Comorin", 0.42, 0], ["Malacca Strait", 0.84, 0]],
}
export function wayOf(from, to, own) {
  const [nm, gate, sea] = own ?? WAY[`${from}>${to}`] ?? [0, ["Coastal waters", 0.2, 0], ["Open sea", 0.55, 0]]
  return { nm, gate: { name: gate[0], frac: gate[1], days: gate[2] }, sea: { name: sea[0], frac: sea[1], days: sea[2] } }
}

/** Liman acenteleri (kurgusal): kişi, şirket, e-posta */
const AGENTS = {
  Manila: ["Liza Marasigan", "Bayline Port Agency", "ops@bayline-manila.example"],
  Cebu: ["Liza Marasigan", "Bayline Port Agency", "ops@bayline-manila.example"],
  "Laem Chabang": ["Niran Chaiyo", "Lotus Quay Agency", "desk@lotusquay.example"],
  "Walvis Bay": ["Ndapewa Shikongo", "Dune Coast Agency", "ops@dunecoast.example"],
  Valencia: ["Inés Roldán", "Levante Quay Agency", "ops@levantequay.example"],
  Gdańsk: ["Marek Zielny", "Amber Quay Agency", "ops@amberquay.example"],
  "Port Klang": ["Faiz Rahmat", "Straitline Agency", "ops@straitline.example"],
  "Cape Town": ["Thandi Mokoena", "Mesa Bay Agency", "ops@mesabay-agency.example"],
  Callao: ["Rosa Quintana", "Pacífico Quay Agency", "ops@pacificoquay.example"],
  Karachi: ["Sana Qureshi", "Indus Anchorage Agency", "ops@indusanchorage.example"],
}
export const agentOf = (port, mode = "ship") => {
  const [name, firm, mail] = (mode === "ship" ? AGENTS[port] : DESKS[port] ?? AGENTS[port]) ?? ["Duty desk", `${port} Port Agency`, "duty@port-agency.example"]
  return { name, firm, mail }
}

/** Taşıyıcı: gemide armatör, ötekilerde `loads.js`teki şirket */
export const carrierOf = (mode, i) => { const list = CARRIERS[mode] ?? OWNERS; return list[i % list.length] }

/** Teklif edilen gemi: IMO denetim hanesi bilerek tutmaz, gerçek bir gemiye ait olamaz. */
export function offeredShip(name, mode = "ship") {
  if (mode !== "ship") return { imo: "", rec: 0 }
  const h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const six = String(940000 + (h % 58000))
  const check = [...six].reduce((a, c, k) => a + Number(c) * (7 - k), 0) % 10
  return { imo: six + ((check + 3) % 10), rec: 7900 + (h % 90) }
}

/* ── Süre ve demuraj: tek tanım ── */
/**
 * İzinli süre = ton / anlaşılan hız. Süre varıştan 12 saat sonra işler, sayılmayan saatler düşülür; dolunca demuraj
 * başlar ve artık hiçbir saat düşülmez. `at`: hesabın anı (ms).
 */
export function laytime({ notice, tons, perDay, except = 0, rate, freeH }, at) {
  // Gemi dışında süre tona bağlı değildir: varışla başlayan ücretsiz gün (`freeH`)
  const start = notice + (freeH ? 0 : TURN_HOURS) * HOUR
  const allowedH = freeH ?? (tons / perDay) * 24
  const due = start + (allowedH + except) * HOUR
  const ran = Math.max(0, (at - start) / HOUR)
  const overH = Math.max(0, (at - due) / HOUR)
  const usedH = overH > 0 ? allowedH + overH : Math.max(0, ran - except)
  const savedH = Math.max(0, (due - at) / HOUR)
  return { start, due, allowedH, usedH, overH, savedH, usd: Math.round((overH / 24) * rate * 100) / 100, despatchUsd: Math.round((savedH / 24) * (rate / 2) * 100) / 100 }
}

/* ── Kararlar: anasayfanın deposu (`state/decisions.js`) buradan da okunur ki yenileyince bütün sayfalar tutsun ── */
export const DECISIONS_KEY = setKey("tyrotrade.watch.v1")
export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
/** Kayıtlı kararlar. Kurgusal dünya her gün bugüne göre kurulduğundan kararlar da o günündür. */
export function savedDecisions() {
  try {
    const s = JSON.parse(localStorage.getItem(DECISIONS_KEY) || "null")
    return s?.day === localDay() ? s : null
  } catch {
    return null
  }
}

const FV = "@OData.Community.Display.V1.FormattedValue"
/** Kararın dokunabildiği sütunlar */
const COLUMNS = ["mserp_arrivaldate", "mserp_dmoestimatedtimeofarrival", "mserp_vesselname", "mserp_imonumber", "mserp_vessel", "mserp_vessel_bigint", "mserp_charterepartyname", "mserp_voyagestatus", "mserp_dmoshipmentstatus"]
/** Kararların dokunduğu sütunların karardan önceki hâli. */
export const rowBase = (row) => Object.fromEntries(COLUMNS.flatMap((c) => [[c, row[c]], ...(`${c}${FV}` in row ? [[`${c}${FV}`, row[`${c}${FV}`]]] : [])]))

/** Gemi satırına yazılacak değişiklik. `id`: geminin sefer numarası. Karar yoksa null. */
export function rowPatch(id, d) {
  const out = {}
  const date = (field, day, withTime) => {
    const t = Date.parse(`${day}T00:00:00Z`) - (withTime ? 3 * HOUR : 0)
    const x = new Date(t)
    out[field] = `${x.toISOString().slice(0, 19)}Z`
    out[`${field}${FV}`] = `${x.getUTCMonth() + 1}/${x.getUTCDate()}/${x.getUTCFullYear()}`
  }
  const named = d?.vessel?.[id]
  if (named) {
    Object.assign(out, { mserp_vesselname: named.name, mserp_imonumber: named.imo, mserp_vessel: named.rec, mserp_vessel_bigint: named.rec, mserp_charterepartyname: named.owner, mserp_voyagestatus: 200000001, mserp_dmoshipmentstatus: named.imo ? "Vessel nominated, awaiting laycan." : "Booked, awaiting loading." })
    out[`mserp_voyagestatus${FV}`] = "Nominated"
    date("mserp_dmoestimatedtimeofarrival", named.loadEta, false)
    date("mserp_arrivaldate", named.eta, true)
  }
  if (d?.eta?.[id]) date("mserp_arrivaldate", d.eta[id].to, true)
  return Object.keys(out).length ? out : null
}
