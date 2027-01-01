/**
 * DEMO: tyro Trade'in dünyası — TAMAMEN KURGU.
 *
 * TYRO Denizcilik ve Dış Ticaret, boya ve yapı kimyasalları grubunun ham madde kolu: mineral, çimento ve
 * biyokütle taşır. Şirket, segment, maliyet merkezi, hesap, gider ve kayıt kodları burada uydurulur.
 * Hem veri üretici (demoTrade, demoFinance, demoData) hem de ekranın sabit tabloları buradan okur
 * (`scripts/apps.config.mjs › tyrotrade` yamaları). Yalnız limanların yeri gerçektir.
 */

/* ── Şirketler ── */
/** kod → [ünvan, varsayılan merkez, enerji mi] */
const COMPANY = {
  TYDZ: ["TYRO Denizcilik ve Dış Ticaret A.Ş.", "", false],
  TYNL: ["TYRO Chartering B.V.", "", false],
  TYSG: ["TYRO Asia Pte. Ltd.", "", false],
  TYPL: ["TYRO Farby Sp. z o.o.", "", false],
  TYUK: ["TYRO Materials UK Ltd", "", false],
  TYPH: ["TYRO Philippines Inc.", "Manila Office", false],
  TYNA: ["TYRO Namibia (Pty) Ltd", "Walvis Bay Office", false],
  TYEN: ["TYRO Enerji Üretim A.Ş.", "", true],
}
export const COMPANIES = Object.entries(COMPANY).map(([code, [name, center, energy]]) => ({ code, area: code.toLowerCase(), name, center, energy }))
export const COMPANY_NAMES = Object.fromEntries(COMPANIES.map((c) => [c.code, c.name]))
/** Merkez şirket: sabit giderlerin ve bütçenin sahibi. */
export const MAIN_AREA = "tydz"
export const ENERGY_AREA = "tyen"
/** Grup içi karşı taraf kökleri (harf ve rakam dışı atılmış, büyük harfli ad). */
export const GROUP_COMPANY_STEMS = ["TYRODENIZCILIK", "TYROCHARTERING", "TYROASIA", "TYROFARBY", "TYROMATERIALS", "TYROPHILIPPINES", "TYRONAMIBIA", "TYROENERJI"]

/* ── Segmentler ── */
/** Sefer kaydındaki segmentler (yetki ekranının seçenek sırası). */
export const SEGMENT_OPTIONS = [
  "Andes", "Baltic Terminals", "Freight Desk", "Home Plants", "Iberia", "Malaysia", "Namibia", "Philippines",
  "Philippines Cement", "Poland", "Regional Desks", "South Africa", "Spot", "Thailand", "UK & Ireland",
]
export const TERMINAL_SEGMENT = "Baltic Terminals"
export const GROUP_SEGMENT = "Regional Desks"
/** Yönetim K&Z'si: segment → [sefer segmentleri, ağırlık]. Ağırlığı 0 olanlar yalnız gider taşır. */
export const PNL_SEGMENTS = [
  ["Philippines Cement", ["Philippines Cement"], 1.0],
  ["Philippines (Excl. Cement)", ["Philippines"], 0.95],
  ["Thailand", ["Thailand"], 0.85],
  ["Poland", ["Poland"], 0.8],
  ["UK & Ireland", ["UK & Ireland"], 0.5],
  ["Home Plants", ["Home Plants"], 0.6],
  ["Andes", ["Andes"], 0.55],
  ["Iberia", ["Iberia"], 0.3],
  ["Malaysia", ["Malaysia"], 0.45],
  ["Namibia", ["Namibia"], 0.35],
  ["South Africa", ["South Africa"], 0.4],
  ["Freight Hedge", ["Freight Desk"], 0.12],
  [GROUP_SEGMENT, [GROUP_SEGMENT, "Spot"], 0.35],
  ["Shared Services", [], 0],
  ["Head Office", [], 0],
]
export const PNL_SEGMENT_OPTIONS = PNL_SEGMENTS.map(([s]) => s).sort()
export const PNL_TO_ERP_SEGMENTS = Object.fromEntries(PNL_SEGMENTS.filter(([, erp]) => erp.length).map(([s, erp]) => [s, erp]))
/** K&Z tablosunda tek satırda toplanan bölge masaları. */
export const GROUP_CHILDREN = ["Malaysia", "Namibia", "South Africa", "Freight Hedge", GROUP_SEGMENT]
export const VIEW_GROUP_EXTRAS = { [GROUP_SEGMENT]: ["Iberia"] }
/** Sefer özetindeki bölge grubu (listede olmayan segment "International"). */
export const SEGMENT_REGION = {
  Philippines: "Asia", "Philippines Cement": "Asia", Thailand: "Asia", Malaysia: "Asia",
  Poland: "Europe", "UK & Ireland": "Europe", Iberia: "Europe", "Home Plants": "Europe", [TERMINAL_SEGMENT]: "Europe",
}
/** Segment bütçesi: aylık ton, ton başına bedel. */
export const BUDGET_SEGMENTS = {
  "Philippines Cement": [9500, 92],
  Philippines: [9000, 306],
  Thailand: [8500, 298],
  Poland: [8000, 262],
  "UK & Ireland": [5500, 206],
  "Home Plants": [6000, 328],
  Andes: [5500, 248],
  Iberia: [3000, 420],
  Malaysia: [5000, 178],
  Namibia: [3500, 176],
  "South Africa": [4500, 172],
}

/* ── Maliyet merkezleri: ad, üst grup, ağırlık ── */
const HEAD_OFFICE = "Head Office"
export const TRADE_CENTERS = [
  ["Management", HEAD_OFFICE, 1.6],
  ["Finance & Control", HEAD_OFFICE, 1.1],
  ["Chartering & Operations", HEAD_OFFICE, 1.3],
  ["Shared Services", HEAD_OFFICE, 0.9],
  ["Market Development", "", 1.0],
  ["Gdańsk Office", "", 1.2],
  ["Bangkok Office", "", 0.7],
  ["Liverpool Office", "", 0.8],
  ["Lima Office", "", 0.6],
  ["Freight Hedge Desk", GROUP_SEGMENT, 0.5],
  ["Cape Town Office", GROUP_SEGMENT, 0.5],
  ["Port Klang Office", GROUP_SEGMENT, 0.4],
]
/** Kendi defterini tutan ofisler: şirket, merkez, üst grup, ağırlık */
export const SUBSIDIARY_CENTERS = [
  ["typh", "Manila Office", "", 0.7],
  ["tyna", "Walvis Bay Office", GROUP_SEGMENT, 0.6],
]
export const ENERGY_CENTERS = [
  ["Renewables Management", "", 1.2],
  ["Solar Parks", "", 0.9],
  ["Wind Services", "", 0.8],
  ["Battery Storage", "", 0.6],
  ["Energy Advisory", "", 0.5],
  ["New Ventures", "", 0.4],
]
/** Gideri olmayan (yeni açılan) merkezler: tanımlarda durur. */
const QUIET_CENTERS = [["Gdańsk Terminal Project", ""], ["Corporate Services", ""]]
export const COST_CENTERS = [
  ...TRADE_CENTERS.map(([name, parent]) => ({ name, parent, energy: false })),
  ...SUBSIDIARY_CENTERS.map(([, name, parent]) => ({ name, parent, energy: false })),
  ...QUIET_CENTERS.map(([name, parent]) => ({ name, parent, energy: false })),
  ...ENERGY_CENTERS.map(([name, parent]) => ({ name, parent, energy: true })),
]
export const COST_CENTER_OPTIONS = COST_CENTERS.map((c) => c.name).sort((a, b) => a.localeCompare(b, "en"))

/* ── Gider kategorileri ve hesaplar ── */
/** İlk dördü varsayılan kapsam (bütçe ve planı olan kategoriler): [defterdeki ad, ekrandaki ad]. */
export const DEFAULT_CATEGORIES = [
  ["Events & promotion", "Marketing"],
  ["Business trips", "Travel"],
  ["Guest relations", "Hosting"],
  ["Advisory fees", "Consultancy"],
]
/** "Hepsini göster" ile açılanlar: [ekrandaki ad, defterdeki adlar]. */
export const MORE_CATEGORIES = [
  ["Personnel", ["Payroll", "Staff benefits"]],
  ["Rent", ["Office leases"]],
  ["Vehicles", ["Fuel & tolls"]],
  ["Vehicle Rent", ["Fleet leases"]],
  ["Depreciation", ["Asset depreciation"]],
  ["Office", ["Stationery & supplies"]],
  ["Communication", ["Phone & data lines"]],
  ["Maintenance", ["Repairs & upkeep"]],
  ["Taxes & Fees", ["Duties & registry"]],
  ["Insurance", ["Insurance policies"]],
  ["Outsourcing", ["Contracted services"]],
  ["Energy", ["Power & heating"]],
  ["Holding Allocation", ["Group allocation"]],
  ["Other", ["Sundry"]],
]
/** Hesap planı: hesap, ad, kategori (defterdeki ad). Bağlı şirketlerin numarası sıradan üretilir. */
export const ACCOUNTS = [
  ["E1.01.1", "Advertising", "Events & promotion"],
  ["E1.01.2", "Trade fairs", "Events & promotion"],
  ["E1.01.3", "Samples", "Events & promotion"],
  ["E1.01.4", "Market research", "Events & promotion"],
  ["E1.01.5", "Digital campaigns", "Events & promotion"],
  ["E2.01.1", "Flights", "Business trips"],
  ["E2.01.2", "Accommodation", "Business trips"],
  ["E2.01.3", "Local transport", "Business trips"],
  ["E2.01.4", "Per diem", "Business trips"],
  ["E2.01.5", "Visas", "Business trips"],
  ["E2.02.1", "Business meals", "Guest relations"],
  ["E2.02.2", "Guest programme", "Guest relations"],
  ["E2.02.3", "Corporate gifts", "Guest relations"],
  ["E3.01.1", "Legal advice", "Advisory fees"],
  ["E3.01.2", "Audit", "Advisory fees"],
  ["E3.01.3", "Tax advice", "Advisory fees"],
  ["E3.01.4", "Lab & inspection advice", "Advisory fees"],
  ["E3.01.5", "Management consulting", "Advisory fees"],
  ["E4.01.1", "Salaries", "Payroll"],
  ["E4.01.2", "Bonuses", "Payroll"],
  ["E4.02.1", "Meals & shuttle", "Staff benefits"],
  ["E4.02.2", "Health cover", "Staff benefits"],
  ["E5.01.1", "Office rent", "Office leases"],
  ["E5.02.1", "Fuel & tolls", "Fuel & tolls"],
  ["E5.03.1", "Car leases", "Fleet leases"],
  ["E6.01.1", "Equipment depreciation", "Asset depreciation"],
  ["E7.01.1", "Stationery", "Stationery & supplies"],
  ["E7.02.1", "Phone & internet", "Phone & data lines"],
  ["E7.03.1", "Office upkeep", "Repairs & upkeep"],
  ["E8.01.1", "Taxes & fees", "Duties & registry"],
  ["E8.02.1", "Premises cover", "Insurance policies"],
  ["E9.01.1", "Software & services", "Contracted services"],
  ["E9.02.1", "Electricity & heating", "Power & heating"],
]
export const subsidiaryAccount = (i) => `S${ACCOUNTS[i][0].slice(1, 2)}${String(i + 1).padStart(3, "0")}`

/* ── Sefer giderleri: kod, ad ── */
export const EXPENSES = {
  freight: ["FR10", "Freight"],
  loadSurvey: ["LP20", "Loading survey"],
  dischargeSurvey: ["DP20", "Discharge survey"],
  insurance: ["CV10", "Insurance"],
  broker: ["BK10", "Brokerage"],
  interest: ["FN10", "Supplier interest"],
  demurrage: ["DM10", "Demurrage"],
  detention: ["DT10", "Detention"],
  despatch: ["DS10", "Despatch"],
  agency: ["AG10", "Port agency"],
}
export const FREIGHT_EXPENSE_CODES = ["FR10", "FR20"]
export const DEMURRAGE_CODES = ["DM10", "DM20"]
/** Demuraj, detention ve başka gideri birlikte taşıyan ortak kod: adı açıklamadan okunur. */
export const SHARED_EXPENSE_CODES = ["MX10"]
export const DETENTION_CODES = ["DT10", ...SHARED_EXPENSE_CODES]
export const DEMURRAGE_EXCLUDED_CODES = ["DS10"]
/** Sefer maliyetine yazılmayan (şirket içi) kodlar */
export const NON_VOYAGE_CODES = ["ZZ10", "ZZ20"]

/* ── Ürünler: kod, ad, aile, tür, FOB fiyat aralığı (USD/t) ── */
export const PRODUCTS = {
  "SODA ASH": { item: "RM-1104", name: "Soda ash, dense", l1: "Raw material", l2: "Minerals", l3: "Soda", fob: [236, 262] },
  KAOLIN: { item: "RM-1210", name: "Kaolin, paint grade", l1: "Raw material", l2: "Minerals", l3: "Clay", fob: [158, 186] },
  BENTONITE: { item: "RM-1225", name: "Bentonite, activated", l1: "Raw material", l2: "Minerals", l3: "Clay", fob: [94, 112] },
  TALC: { item: "RM-1240", name: "Talc, micronised", l1: "Raw material", l2: "Minerals", l3: "Filler", fob: [238, 274] },
  BARITE: { item: "RM-1255", name: "Barite, white", l1: "Raw material", l2: "Minerals", l3: "Filler", fob: [138, 161] },
  FELDSPAR: { item: "RM-1270", name: "Feldspar, floated", l1: "Raw material", l2: "Minerals", l3: "Flux", fob: [74, 88] },
  ILMENITE: { item: "RM-1310", name: "Ilmenite sand", l1: "Raw material", l2: "Pigment feed", l3: "Titanium", fob: [286, 318] },
  "ZIRCON SAND": { item: "RM-1330", name: "Zircon sand, premium", l1: "Raw material", l2: "Pigment feed", l3: "Zirconium", fob: [1680, 1830] },
  "WHITE CEMENT": { item: "RM-2010", name: "White cement, bulk", l1: "Binder", l2: "Cement", l3: "White", fob: [128, 146] },
  CLINKER: { item: "RM-2040", name: "Cement clinker, grey", l1: "Binder", l2: "Cement", l3: "Clinker", fob: [44, 52] },
  "WOOD PELLETS": { item: "RM-3010", name: "Wood pellets, premium", l1: "Fuel", l2: "Biomass", l3: "Pellet", fob: [168, 190] },
}

/* ── Limanlar: ad → [ülke, boylam, enlem] ── */
export const PORTS = {
  Derince: ["Türkiye", 29.83, 40.72],
  İzmir: ["Türkiye", 27.13, 38.44],
  Piraeus: ["Greece", 23.6, 37.93],
  Genoa: ["Italy", 8.92, 44.4],
  Valencia: ["Spain", -0.3, 39.44],
  Algeciras: ["Spain", -5.42, 36.13],
  Lisbon: ["Portugal", -9.17, 38.69],
  Rotterdam: ["Netherlands", 4.05, 51.96],
  Antwerp: ["Belgium", 4.3, 51.28],
  Hamburg: ["Germany", 9.93, 53.53],
  Rostock: ["Germany", 12.1, 54.15],
  Aalborg: ["Denmark", 9.98, 57.05],
  Gdańsk: ["Poland", 18.68, 54.41],
  Klaipėda: ["Lithuania", 21.12, 55.7],
  Riga: ["Latvia", 24.04, 57.05],
  Liverpool: ["United Kingdom", -3.02, 53.44],
  Waterford: ["Ireland", -6.99, 52.24],
  Casablanca: ["Morocco", -7.6, 33.61],
  Savannah: ["United States", -80.9, 32.03],
  Vancouver: ["Canada", -123.11, 49.3],
  Callao: ["Peru", -77.15, -12.05],
  "San Antonio": ["Chile", -71.62, -33.59],
  "Walvis Bay": ["Namibia", 14.49, -22.95],
  "Cape Town": ["South Africa", 18.43, -33.9],
  "Richards Bay": ["South Africa", 32.06, -28.8],
  Karachi: ["Pakistan", 66.98, 24.82],
  Kandla: ["India", 70.22, 23.02],
  Colombo: ["Sri Lanka", 79.85, 6.95],
  Singapore: ["Singapore", 103.83, 1.26],
  "Port Klang": ["Malaysia", 101.37, 3.0],
  "Laem Chabang": ["Thailand", 100.88, 13.08],
  "Hai Phong": ["Vietnam", 106.82, 20.72],
  Manila: ["Philippines", 120.95, 14.6],
  Cebu: ["Philippines", 123.93, 10.3],
  Bunbury: ["Australia", 115.65, -33.31],
  Fremantle: ["Australia", 115.74, -32.05],
  Busan: ["South Korea", 129.05, 35.1],
  Yokohama: ["Japan", 139.66, 35.45],
}
/** Haritanın liman tablosu: anahtar, adın harf ve rakam dışı atılmış küçük hâli. */
const portKey = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]/g, "")
export const PORT_RECORDS = Object.fromEntries(
  Object.entries(PORTS).map(([name, [country, lon, lat]]) => [portKey(name), { name, country, lon, lat, aliases: [portKey(name)] }]),
)

/* ── Karşı taraflar ── */
export const BUYERS = [
  "HALCYON GLASSWORKS INC.", "PALAWAN BLOCK & TILE CO.", "SIAM LANTERN CERAMICS LTD", "NAMIB PLASTERS (PTY) LTD", "TYRO BOYA SANAYI A.S.",
  "TIDEMARK COATINGS SP. Z O.O.", "MERSEY HEARTH FUELS LTD", "STRAITS PIGMENT WORKS SDN BHD", "CORDILLERA CEMENTOS S.A.C.", "AZAHAR ESMALTES S.L.",
  "LOUGHVALE PRECAST LTD", "KAROO BOARD & PLASTER (PTY) LTD",
]
export const SELLERS = [
  "SALTFLAT SODA WORKS", "WHITECLAY RIVER KAOLIN LLC", "DUNE SANDS MINING (PTY) LTD", "RED DELTA CLINKER JSC", "NORDSTRAND WHITE CEMENT A/S",
  "ATLAS BINDERS & MINERALS SARL", "INDUS TALC & CLAY LTD", "BOREAL PELLET SIA", "SWANSHORE MINERAL SANDS PTY LTD",
  "MERCAN MINERAL MADENCILIK A.S.",
]
export const OWNERS = ["ANCHORLINE SHIPPING B.V.", "MARINUS BULK CARRIERS LTD", "SEAGATE CHARTERING S.A.", "ORION BULK PTE LTD"]

/**
 * Seferler: gemi, segment, ürün, yükleme → tahliye, miktar (bin ton), yükleme başlangıcı (bugünden gün),
 * seyir süresi (gün), teslim şekli, alıcı/satıcı sırası, şirket.
 */
export const VOYAGES = [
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
  ["MISTRAL GRACE", "Thailand", "TALC", "Karachi", "Laem Chabang", 24, -62, 13, "CFR", 2, 6, "TYSG"],
  ["EMERALD SEXTANT", "Philippines", "SODA ASH", "Derince", "Manila", 44, -78, 25, "CFR", 0, 0, "TYPH"],
  ["BALTIC AMULET", "UK & Ireland", "WHITE CEMENT", "Aalborg", "Waterford", 17, -27, 5, "CFR", 10, 4, "TYUK"],
  ["TAURUS VOYAGER", "Thailand", "SODA ASH", "Derince", "Laem Chabang", 58, -38, 24, "CFR", 2, 0, "TYSG"],
  ["WESTERLY BREEZE", "Namibia", "WHITE CEMENT", "Casablanca", "Walvis Bay", 22, -11, 14, "CIF", 3, 5, "TYNA"],
  ["SAFFRON SKY", "Iberia", "FELDSPAR", "İzmir", "Valencia", 19, -6, 6, "CFR", 9, 9, "TYDZ"],
  ["AZURE HALYARD", "Philippines", "ILMENITE", "Richards Bay", "Manila", 47, -15, 21, "CFR", 0, 2, "TYPH"],
  ["LYCIAN SPIRIT", "South Africa", "BENTONITE", "Kandla", "Cape Town", 34, -2, 17, "CFR", 11, 6, "TYNL"],
  ["KESTREL BAY", "Malaysia", "TALC", "Karachi", "Port Klang", 18, 9, 10, "CFR", 7, 6, "TYSG"],
  ["SEA MARMARA", "Philippines Cement", "CLINKER", "Hai Phong", "Manila", 50, 21, 4, "CFR", 1, 3, "TYPH"],
  ["OPAL TRADER", "Poland", "KAOLIN", "Savannah", "Gdańsk", 36, 38, 16, "CFR", 5, 1, "TYPL"],
  ["GRANITE CAPE", "Andes", "SODA ASH", "Derince", "Callao", 40, 55, 26, "CFR", 8, 0, "TYNL"],
]
/**
 * Limana varmış, rıhtım bekleyen sefer: kaç gün sonra yanaşacağı, günlük demuraj ve ödenmemiş pay.
 * Vessel Ops'un "dikkat isteyen" seferi buradan gelir.
 */
export const WAITING = { "EMERALD SEXTANT": { berth: 6, perDay: 22000, unpaid: 0.7 } }

/** Yükü iki alıcıya bölünen (bitmiş) seferler: ikinci partinin alıcısı. */
export const SPLIT_BUYERS = {
  "AEGEAN LANTERN": "MINDORO READY MIX CORP.",
  "NORDIC TIDE": "VISTULA CERAMIKA SP. Z O.O.",
  "CORAL MERIDIAN": "CHAO LAYAN FLOAT GLASS LTD",
}

/* ── Kur çiftleri: para birimi → tablo kimliği (TRY tersinden okunur) ── */
export const FX_DIRECT = { EUR: 101, GBP: 102 }
export const FX_INVERTED = { TRY: 103 }
export const FX_CODES = [...Object.keys(FX_DIRECT), ...Object.keys(FX_INVERTED)]

/* ── Kayıt numaraları ── */
const seq = (n, w) => String(n).padStart(w, "0")
export const voyageNo = (i) => `DZ-${1107 + i * 7}`
export const recordNo = {
  assignment: (n) => `FIX-${seq(n, 4)}`,
  purchaseOrder: (n) => `PO-${seq(n, 5)}`,
  salesOrder: (n) => `SO-${seq(n, 5)}`,
  supplierInvoice: (n) => `BILL-${seq(n, 5)}`,
  salesInvoice: (n) => `INV-${seq(n, 5)}`,
  expense: (n) => `EXP-${seq(n, 5)}`,
  document: (n) => `DOC-${seq(n, 6)}`,
  voucher: (n) => `V-${seq(n, 6)}`,
  supplier: (n) => `SUP-${seq(n, 4)}`,
  customer: (n) => `CUS-${seq(n, 4)}`,
}
