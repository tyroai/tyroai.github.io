/**
 * DEMO: tyro Trade'in Dataverse tablolarının KURGUSAL içeriği.
 *
 * Her şey bu dosyada tohumlu (belirlenimci) üretilir; gerçek kayıt yok. Tarihler bugüne
 * göre kurulur. Tablolar ilk istekte bir kez kurulur, yazmalar bellekte kalır.
 */
import { buildTrade } from "./demoTrade"
import { buildFinance } from "./demoFinance"

const UPN = "omer.gumus@tyrotech.example"

// Seçenek kümesi tabanı (Dataverse)
const OPT = 492150000

let world = null

function guid(prefix, n) {
  const h = (n >>> 0).toString(16).padStart(12, "0")
  return `${prefix}-0000-4000-8000-${h}`
}

function rowsWithIds(set, idField, rows) {
  return rows.map((r, i) => ({ "@odata.etag": `W/"${100000 + i}"`, [idField]: guid(set.slice(0, 8).padEnd(8, "0").replace(/[^0-9a-f]/g, "a"), i + 1), ...r }))
}

/* ── Tanımlar (şirketler, maliyet merkezleri, hesaplar, fiş kuralları) ── */
const COMPANIES = [
  ["dtrk", "", false], ["dmes", "IRAQ - OPERATIONS", false], ["tmes", "IRAQ - OPERATIONS", false],
  ["afze", "", false], ["mfzc", "", false], ["tema", "", false], ["gana", "GHANA - OPERATIONS", false],
  ["tnga", "NIGERIA - OPERATIONS", false], ["darg", "", false], ["pagd", "", false], ["tusa", "", true],
]

const COST_CENTERS = [
  // ham ad, kanonik ad, üst grup, enerji
  ["BUSINESS DEVELOPMENT", "BUSINESS DEVELOPMENT", "", false],
  ["CBOT/HEDGE", "CBOT/HEDGE", "TRADING CO", false],
  ["BRAZIL - PAPER TRADING", "BRAZIL - PAPER TRADING", "TRADING CO", false],
  ["DJIBOUTI - OPERATIONS", "DJIBOUTI - OPERATIONS", "TRADING CO", false],
  ["DJIBOUTI - INVESTMENT", "DJIBOUTI - INVESTMENT", "TRADING CO", false],
  ["ERITREA - OPERATIONS", "ERITREA - OPERATIONS", "TRADING CO", false],
  ["GHANA - OPERATIONS", "GHANA - OPERATIONS", "TRADING CO", false],
  ["HQ - EXECUTION / OPERATION", "HQ - EXECUTION / OPERATION", "TRADING CO", false],
  ["HQ - EXECUTIVE MANAGEMENT", "HQ - EXECUTIVE MANAGEMENT", "", false],
  ["HQ - FINANCE", "HQ - FINANCE", "", false],
  ["HQ - SHARED COSTS", "HQ - SHARED COSTS", "", false],
  ["IRAN - OPERATIONS", "IRAN - OPERATIONS", "", false],
  ["IRAQ - OPERATIONS", "IRAQ - OPERATIONS", "", false],
  ["IRAQ - INVESTMENT", "IRAQ - INVESTMENT", "", false],
  ["NIGERIA - OPERATIONS", "NIGERIA - OPERATIONS", "", false],
  ["VENEZ - TRADING", "VENEZ - TRADING", "", false],
  ["VENEZ - PRODUCTION", "VENEZ - PRODUCTION", "", false],
  ["VENEZ - INDUSTRIAL TRADING", "VENEZ - INDUSTRIAL TRADING", "", true],
  ["VENEZ - NON-AGRO BUSINESS", "VENEZ - NON-AGRO BUSINESS", "", true],
  ["VENEZ - TRAVEL & HOSPITALITY", "VENEZ - TRAVEL & HOSPITALITY", "", true],
  ["CORPORATE", "CORPORATE", "", true],
  ["POWER", "POWER", "", true],
  ["OILANDGAS", "OILANDGAS", "", true],
  ["NEWBUSINESS", "NEWBUSINESS", "", true],
]

export const ACCOUNT_CATEGORIES = ["TANITIM VE PAZARLAMA", "SEYEHAT GİDERİ", "TEMSİL VE AĞIRLAMA G", "DANISMANLIK/MÜŞAVİR"]

export const ACCOUNTS = [
  ["760.121.001", "Reklam ve Promosyon Gid.", 0],
  ["760.121.002", "Toplantı, Fuar ve Organizasyon Gid.", 0],
  ["760.121.004", "Pazar Araştırma Giderleri", 0],
  ["760.121.008", "Fuar ve Stand Giderleri", 0],
  ["760.121.011", "Numune Giderleri", 0],
  ["760.121.025", "Sosyal Medya", 0],
  ["770.110.001", "Yurt İçi Seyahat - Ulaşım", 1],
  ["770.110.002", "Yurt İçi Seyahat - Konaklama", 1],
  ["770.110.003", "Yurt Dışı Seyahat - Ulaşım", 1],
  ["770.110.004", "Yurt Dışı Seyahat - Konaklama", 1],
  ["770.110.005", "Seyahat Harcırahları", 1],
  ["770.120.001", "Temsil ve Ağırlama Giderleri", 2],
  ["770.120.002", "Müşteri Ağırlama Giderleri", 2],
  ["770.120.003", "Hediye Giderleri", 2],
  ["770.130.001", "Hukuk Danışmanlığı", 3],
  ["770.130.002", "Mali Müşavirlik", 3],
  ["770.130.003", "Gözetim ve Analiz Danışmanlığı", 3],
  ["770.130.004", "Yönetim Danışmanlığı", 3],
  ["770.130.005", "Vergi Danışmanlığı", 3],
]

function definitions() {
  return {
    tyro_tradecompanies: rowsWithIds(
      "tradecomp",
      "tyro_tradecompanyid",
      COMPANIES.map(([code, cc, energy], i) => ({
        tyro_name: code,
        tyro_inreport: true,
        tyro_defaultcostcenter: cc || null,
        tyro_energysection: energy || null,
        tyro_sortorder: i + 1,
      })),
    ),
    tyro_tradecostcenters: rowsWithIds(
      "tradecc",
      "tyro_tradecostcenterid",
      COST_CENTERS.map(([raw, canonical, parent, energy], i) => ({
        tyro_name: raw,
        tyro_canonical: canonical,
        tyro_parentgroup: parent || null,
        tyro_retiredfrom: null,
        tyro_energysection: energy ? true : null,
        tyro_sortorder: i + 1,
      })),
    ),
    tyro_tradeexpenseaccounts: rowsWithIds(
      "tradeacc",
      "tyro_tradeexpenseaccountid",
      [0, 1].flatMap((src) =>
        ACCOUNTS.map(([acc, name, cat], i) => ({
          // Bağlı şirketlerin hesap planı 7 haneli
          tyro_name: src ? `41${String(10200 + i).padStart(5, "0")}` : acc,
          tyro_accountname: name,
          tyro_category: ACCOUNT_CATEGORIES[cat],
          tyro_source: OPT + src,
        })),
      ).map((r, i) => ({ ...r, tyro_sortorder: i + 1 })),
    ),
    tyro_tradevoucherrules: rowsWithIds("tradevr", "tyro_tradevoucherruleid", [
      { tyro_ruletype: OPT, tyro_company: "tema", tyro_voucher: "TEMA-110017002", tyro_category: "TEMSİL VE AĞIRLAMA G", tyro_costcenter: null, tyro_sortorder: 1 },
      { tyro_ruletype: OPT, tyro_company: "tema", tyro_voucher: "TEMA-110017090", tyro_category: "DANISMANLIK/MÜŞAVİR", tyro_costcenter: null, tyro_sortorder: 2 },
      { tyro_ruletype: OPT + 1, tyro_company: "gana", tyro_voucher: "GANAMGM000000114", tyro_category: null, tyro_costcenter: "GHANA - OPERATIONS", tyro_sortorder: 3 },
      { tyro_ruletype: OPT + 2, tyro_company: null, tyro_voucher: "DMESMYF000001021", tyro_category: null, tyro_costcenter: null, tyro_sortorder: 4 },
    ]),
  }
}

/* ── Yetki: Ömer tam yönetici ── */
function security() {
  return [
    {
      "@odata.etag": 'W/"1"',
      tyro_tradeusersecurityid: "5a1c0000-0000-4000-8000-000000000001",
      tyro_useremail: UPN,
      tyro_isfulladmin: true,
      tyro_isscreenadmin: true,
      tyro_iscostcenteradmin: true,
      tyro_issegmentadmin: true,
      tyro_isautomationadmin: true,
      // tyroCbot (5) demoda kapalı: verisi USDA/CFTC yayın hattından geliyor
      tyro_screens: [0, 1, 2, 3, 4, 6].map((i) => OPT + i).join(","),
      tyro_segments: null,
      tyro_costcenters: null,
      tyro_emcards: null,
      tyro_pnlsegments: null,
      tyro_ownedcostcenters: enc([CC_OPTIONS.indexOf("HQ - FINANCE"), CC_OPTIONS.indexOf("BUSINESS DEVELOPMENT")]),
      modifiedon: new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 19) + "Z",
    },
    ...TEAM_ACCESS.map(([mail, flags, screens, segs, centers, owned], i) => ({
      "@odata.etag": `W/"${i + 2}"`,
      tyro_tradeusersecurityid: `5a1c0000-0000-4000-8000-${String(i + 2).padStart(12, "0")}`,
      tyro_useremail: mail,
      tyro_isfulladmin: flags.includes("F"),
      tyro_isscreenadmin: flags.includes("S"),
      tyro_iscostcenteradmin: flags.includes("C"),
      tyro_issegmentadmin: flags.includes("G"),
      tyro_isautomationadmin: null,
      tyro_screens: enc(screens),
      tyro_segments: enc(segs.map((s) => SEG_OPTIONS.indexOf(s))),
      tyro_costcenters: enc(centers.map((c) => CC_OPTIONS.indexOf(c))),
      tyro_emcards: null,
      tyro_pnlsegments: null,
      tyro_ownedcostcenters: enc(owned.map((c) => CC_OPTIONS.indexOf(c))),
      modifiedon: new Date(Date.now() - (9 + i * 4) * 86400000).toISOString().slice(0, 19) + "Z",
    })),
  ]
}

// Seçenek listeleri (uygulamanın `securityTable.ts` sırasıyla aynı)
const SEG_OPTIONS = [
  "Arasa-Trabzon", "CF", "Central America", "DIGER", "Djibouti", "East Africa",
  "Eritrea", "Ghana", "International", "Iran", "Iran payment", "Iraq", "Iraq Wheat",
  "Nigeria", "Paper Trade", "SBPP", "Trading Co", "Wheat",
]
const CC_OPTIONS = [
  "BRAZIL - PAPER TRADING", "BUSINESS DEVELOPMENT", "CBOT/HEDGE",
  "DJIBOUTI - INVESTMENT", "DJIBOUTI - OPERATIONS", "ERITREA - OPERATIONS",
  "GHANA - OPERATIONS", "HQ - EXECUTION / OPERATION", "HQ - EXECUTIVE MANAGEMENT",
  "HQ - FINANCE", "HQ - SHARED COSTS", "IRAN - OPERATIONS", "IRAQ - INVESTMENT",
  "IRAQ - OPERATIONS", "NIGERIA - OPERATIONS", "VENEZ - INDUSTRIAL TRADING",
  "VENEZ - NON-AGRO BUSINESS", "VENEZ - PRODUCTION", "VENEZ - TRADING",
  "VENEZ - TRAVEL & HOSPITALITY", "VENEZ - CAMPOS VALLE VERDE",
]
const enc = (idx) => {
  const v = idx.filter((i) => i >= 0)
  return v.length ? v.map((i) => OPT + i).join(",") : null
}
// Ekran sırası: 0 E.M Bakış, 1 Sefer, 2 Sefer düzenleme, 3 Sabit Gider, 4 Projeler, 5 Cbot, 6 Energy
const TEAM_ACCESS = [
  ["selin.aydin@tyrotech.example", "S", [], [], ["BUSINESS DEVELOPMENT"], ["BUSINESS DEVELOPMENT"]],
  ["mert.aksoy@tyrotech.example", "G", [0, 1, 2, 4], [], [], ["HQ - EXECUTION / OPERATION"]],
  ["can.yildiz@tyrotech.example", "C", [0, 3], [], [], ["HQ - FINANCE", "HQ - SHARED COSTS"]],
  ["pelin.kocabas@tyrotech.example", "", [3], [], ["HQ - FINANCE", "IRAQ - OPERATIONS", "IRAN - OPERATIONS"], []],
  ["baris.taskin@tyrotech.example", "", [1, 2], ["Iraq", "Iraq Wheat", "Iran"], [], []],
  ["tuna.erdogan@tyrotech.example", "", [0, 1], ["Djibouti", "Eritrea", "East Africa"], [], ["DJIBOUTI - OPERATIONS", "ERITREA - OPERATIONS"]],
  ["seda.onal@tyrotech.example", "", [1, 4], ["Ghana", "Nigeria"], [], ["GHANA - OPERATIONS", "NIGERIA - OPERATIONS"]],
  ["melis.saricam@tyrotech.example", "", [0], [], [], []],
  ["defne.aras@tyrotech.example", "", [3, 6], [], ["VENEZ - INDUSTRIAL TRADING", "VENEZ - NON-AGRO BUSINESS"], []],
]

export const DIRECTORY = [
  ["omer.gumus@tyrotech.example", "Ömer Gümüş"],
  ["selin.aydin@tyrotech.example", "Selin Aydın"],
  ["mert.aksoy@tyrotech.example", "Mert Aksoy"],
  ["can.yildiz@tyrotech.example", "Can Yıldız"],
  ["pelin.kocabas@tyrotech.example", "Pelin Kocabaş"],
  ["baris.taskin@tyrotech.example", "Barış Taşkın"],
  ["tuna.erdogan@tyrotech.example", "Tuna Erdoğan"],
  ["seda.onal@tyrotech.example", "Seda Önal"],
  ["melis.saricam@tyrotech.example", "Melis Sarıçam"],
  ["defne.aras@tyrotech.example", "Defne Aras"],
]

/* ── Uygulama başlatıcı: demonun diğer uygulamaları ── */
function launcher() {
  const apps = [
    ["tyro ai", 100000000, "AiLaptopIcon", 0, "tyro_office", "Kurumsal Yapay Zeka", null],
    ["tyro Trader", 100000000, "CargoShipIcon", 10, "tyro_trader", "Emerging Markets Trader", null],
    ["tyro Forecast", 100000001, "Telescope02Icon", 10, null, "Trade Satış Tahmin & Simülasyon", "/tyroforecast/"],
    ["tyro Sign", 100000001, "SignatureIcon", 20, null, "Dijital İmza & Kartvizit", "/tyrosign/"],
    ["tyro Stock", 100000001, "Package01Icon", 30, null, "Stok Takip & Yaşlandırma", "/tyrostock/"],
    ["tyro Trade", 100000001, "ArtificialIntelligenceIcon", 0, null, "Emerging Markets - Operasyon", "/tyrotrade/"],
    ["tyro ai Portal", 100000002, "Office365Icon", 0, null, "Kurumsal çalışma alanı", "/"],
  ]
  return rowsWithIds(
    "launcher",
    "tyro_launcherappid",
    apps.map(([name, type, icon, sort, agent, desc, url]) => ({
      tyro_name: name,
      tyro_type: type,
      tyro_iconname: icon,
      tyro_sortorder: sort,
      tyro_agentid: agent,
      tyro_description: desc,
      tyro_url: url,
      tyro_isactive: true,
      tyro_tenantid: null,
      tyro_clientid: null,
    })),
  )
}

function dayIso(offset) {
  return new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
}

/* ── Yenilikler ── */
function news() {
  const items = [
    [-2, "vessels", "/vessels", "Sefer dosyası yenilendi", "Voyage file refreshed", "Sefer dosyasında gider ve K&Z dökümleri tek ekranda açılıyor.", "The voyage file now shows expense and P&L breakdowns on one screen.", 0],
    [-5, "em-overview", "/em-overview", "E.M Bakış'ta dönem karşılaştırması", "Period comparison on E.M Overview", "Dönem performansı kartında geçen yılın aynı dönemi yan yana.", "The period card now shows the same period last year side by side.", 0],
    [-9, "fixed-costs", "/fixed-costs", "Sabit Giderler'de bütçe sapması", "Budget variance in Fixed Costs", "Maliyet merkezi satırlarında bütçe sapması renkle işaretleniyor.", "Cost center rows highlight budget variance by colour.", 1],
    [-14, "data", "/data", "Projeler listesinde hızlı süzgeç", "Quick filter on Projects", "Segment ve durum süzgeçleri tek tıkla açılıyor.", "Segment and status filters open with one click.", 1],
    [-21, "vessels", "/vessels", "Haritada rotalar denizden", "Routes stay at sea", "Sefer rotaları artık kıyıyı kesmeden deniz yolunu izliyor.", "Voyage routes now follow sea lanes instead of crossing land.", 2],
    [-30, null, null, "Bildirimler haftalık özet", "Weekly notification digest", "Bildirimler sayfasından haftalık posta özetini açabilirsin.", "Turn on the weekly email digest from Notifications.", 2],
  ]
  return rowsWithIds(
    "news",
    "tyro_newsid",
    items.map(([d, route, link, tr, en, btr, ben, kind], i) => ({
      tyro_app: OPT,
      tyro_key: `${dayIso(d)}-demo-${i}`,
      tyro_date: dayIso(d),
      tyro_name: tr,
      tyro_titleen: en,
      tyro_bodytr: btr,
      tyro_bodyen: ben,
      tyro_pointstr: null,
      tyro_pointsen: null,
      tyro_link: link,
      tyro_route: route,
      tyro_kind: OPT + kind,
      tyro_adminsonly: false,
      // Demo: açılışta "yenilikler" penceresi çıkmasın (uygulama menüsünü kapatıyordu); sayfa yerinde.
      tyro_notify: false,
      createdon: `${dayIso(d)}T09:00:00Z`,
    })),
  )
}

function build() {
  const w = {
    tyro_tradeusersecurities: security(),
    tyro_authorizedapps: [
      { tyro_authorizedappid: "a0000000-0000-4000-8000-000000000001", tyro_useremail: UPN, tyro_apps: "tyroTrade;tyroTrader;tyroOffice" },
    ],
    tyro_launcherapps: launcher(),
    tyro_newses: news(),
    // P&L aktarım geçmişi (Güvenlik › P&L aktar)
    tyro_tradepnlimports: [3, 2, 1].map((back, i) => {
      const d = new Date()
      d.setUTCDate(1)
      d.setUTCMonth(d.getUTCMonth() - back)
      const month = d.toISOString().slice(0, 7)
      return {
        tyro_tradepnlimportid: `7c000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
        tyro_name: `TYRO EM Management Pack ${month}.xlsx`,
        tyro_sourcekind: "presentation",
        tyro_reportmonth: month,
        tyro_isactive: back === 1,
        tyro_changes: null,
        createdon: new Date(d.getTime() + 40 * 86400000).toISOString().slice(0, 19) + "Z",
        "_createdby_value@OData.Community.Display.V1.FormattedValue": "Can Yıldız",
      }
    }),
    // tyro kullanıcı tablosu (Güvenlik sayfasında ad)
    systemusers: DIRECTORY.map(([mail, name], i) => ({
      systemuserid: `5b1c0000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      domainname: mail,
      internalemailaddress: mail,
      fullname: name,
      isdisabled: false,
    })),
    ...definitions(),
  }
  Object.assign(w, buildTrade(), buildFinance())
  return w
}

export function getTable(set) {
  world ??= build()
  return world[set] ?? null
}

/** Açılış verisi (`/api/trade/bootstrap`): yetki satırı ve tanımlar. */
export function bootstrapPayload() {
  world ??= build()
  return {
    row: world.tyro_tradeusersecurities[0],
    definitions: {
      tyro_tradecompanies: world.tyro_tradecompanies,
      tyro_tradecostcenters: world.tyro_tradecostcenters,
      tyro_tradeexpenseaccounts: world.tyro_tradeexpenseaccounts,
      tyro_tradevoucherrules: world.tyro_tradevoucherrules,
    },
  }
}
