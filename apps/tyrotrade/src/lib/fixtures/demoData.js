/**
 * DEMO: tyro Trade'in Dataverse tablolarının KURGUSAL içeriği.
 *
 * Her şey bu dosyada tohumlu (belirlenimci) üretilir; gerçek kayıt yok. Tarihler bugüne
 * göre kurulur. Tablolar ilk istekte bir kez kurulur, yazmalar bellekte kalır.
 */
import { buildTrade } from "./demoTrade"
import { FINANCE_TABLES, buildFinance } from "./demoFinance"
import {
  ACCOUNTS, COMPANIES, COST_CENTERS, COST_CENTER_OPTIONS, MAIN_AREA, SEGMENT_OPTIONS, recordNo, subsidiaryAccount,
} from "./world"
import { market } from "./sets"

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
function definitions() {
  return {
    tyro_tradecompanies: rowsWithIds(
      "tradecomp",
      "tyro_tradecompanyid",
      COMPANIES.map(({ area, center, energy }, i) => ({
        tyro_name: area,
        tyro_inreport: true,
        tyro_defaultcostcenter: center || null,
        tyro_energysection: energy || null,
        tyro_nettransfers: area === MAIN_AREA,
        tyro_sortorder: i + 1,
      })),
    ),
    tyro_tradecostcenters: rowsWithIds(
      "tradecc",
      "tyro_tradecostcenterid",
      COST_CENTERS.map(({ name, parent, energy }, i) => ({
        tyro_name: name,
        tyro_canonical: name,
        tyro_parentgroup: parent || null,
        tyro_retiredfrom: null,
        tyro_energysection: energy ? true : null,
        tyro_sortorder: i + 1,
      })),
    ),
    tyro_tradeexpenseaccounts: rowsWithIds(
      "tradeacc",
      "tyro_tradeexpenseaccountid",
      // Her hesap iki kez: merkezin hesap planı ve bağlı şirketlerinki
      [0, 1].flatMap((src) =>
        ACCOUNTS.map(([acc, name, category], i) => ({
          tyro_name: src ? subsidiaryAccount(i) : acc,
          tyro_accountname: name,
          tyro_category: category,
          tyro_source: OPT + src,
        })),
      ).map((r, i) => ({ ...r, tyro_sortorder: i + 1 })),
    ),
    tyro_tradevoucherrules: rowsWithIds("tradevr", "tyro_tradevoucherruleid", [
      { tyro_ruletype: OPT, tyro_company: "tynl", tyro_voucher: recordNo.voucher(302), tyro_category: "Guest relations", tyro_costcenter: null, tyro_sortorder: 1 },
      { tyro_ruletype: OPT, tyro_company: "tynl", tyro_voucher: recordNo.voucher(390), tyro_category: "Advisory fees", tyro_costcenter: null, tyro_sortorder: 2 },
      { tyro_ruletype: OPT + 1, tyro_company: "typh", tyro_voucher: recordNo.voucher(414), tyro_category: null, tyro_costcenter: "Manila Office", tyro_sortorder: 3 },
      { tyro_ruletype: OPT + 2, tyro_company: null, tyro_voucher: recordNo.voucher(521), tyro_category: null, tyro_costcenter: null, tyro_sortorder: 4 },
      // Hesaplı kural: şirketin bütün fişlerinde yalnız bu hesap rapora girmez
      { tyro_ruletype: OPT, tyro_company: "tysg", tyro_voucher: "*", tyro_category: "Events & promotion", tyro_costcenter: null, tyro_mainaccount: subsidiaryAccount(1), tyro_sortorder: 5 },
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
      // Personnel kategorisi hiçbir yöneticilikten gelmez; ayrı yetki
      tyro_canviewpersonnel: true,
      // tyroCbot (5) demoda kapalı: verisi dışarıdan indiriliyor
      tyro_screens: [0, 1, 2, 3, 4, 6].map((i) => OPT + i).join(","),
      tyro_segments: null,
      tyro_costcenters: null,
      tyro_emcards: null,
      tyro_pnlsegments: null,
      tyro_ownedcostcenters: encOf(["Finance & Control", "Market Development"], COST_CENTER_OPTIONS),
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
      tyro_canviewpersonnel: false,
      tyro_screens: enc(screens),
      tyro_segments: encOf(segs, SEGMENT_OPTIONS),
      tyro_costcenters: encOf(centers, COST_CENTER_OPTIONS),
      tyro_emcards: null,
      tyro_pnlsegments: null,
      tyro_ownedcostcenters: encOf(owned, COST_CENTER_OPTIONS),
      modifiedon: new Date(Date.now() - (9 + i * 4) * 86400000).toISOString().slice(0, 19) + "Z",
    })),
  ]
}

const enc = (idx) => {
  const v = idx.filter((i) => i >= 0)
  return v.length ? v.map((i) => OPT + i).join(",") : null
}
const encOf = (names, options) => enc(names.map((n) => options.indexOf(n)))
// Ekran sırası: 0 E.M Bakış, 1 Sefer, 2 Sefer düzenleme, 3 Sabit Gider, 4 Projeler, 5 Cbot, 6 Energy
const TEAM_ACCESS = [
  ["selin.aydin@tyrotech.example", "S", [], [], ["Market Development"], ["Market Development"]],
  ["mert.aksoy@tyrotech.example", "G", [0, 1, 2, 4], [], [], ["Chartering & Operations"]],
  ["can.yildiz@tyrotech.example", "C", [0, 3], [], [], ["Finance & Control", "Shared Services"]],
  ["pelin.kocabas@tyrotech.example", "", [3], [], ["Finance & Control", "Gdańsk Office", "Liverpool Office"], []],
  ["baris.taskin@tyrotech.example", "", [1, 2], ["Philippines", market("Philippines Cement"), "Thailand"], [], []],
  ["tuna.erdogan@tyrotech.example", "", [0, 1], ["Namibia", "South Africa", "Malaysia"], [], ["Cape Town Office", "Walvis Bay Office"]],
  ["seda.onal@tyrotech.example", "", [1, 4], ["Poland", "UK & Ireland"], [], ["Gdańsk Office", "Liverpool Office"]],
  ["melis.saricam@tyrotech.example", "", [0], [], [], []],
  ["defne.aras@tyrotech.example", "", [3, 6], [], ["Solar Parks", "Wind Services"], []],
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
    ["tyro ai", 100000000, "AiLaptopIcon", 0, "tyro_office", "Enterprise AI", null],
    ["tyro Trader", 100000000, "CargoShipIcon", 10, "tyro_trader", "Emerging Markets Trader", null],
    ["tyro Forecast", 100000001, "Telescope02Icon", 10, null, "Sales horizon and scenarios", "/tyroforecast/"],
    ["tyro Sign", 100000001, "SignatureIcon", 20, null, "Signatures, cards, social images", "/tyrosign/"],
    ["tyro Stock", 100000001, "Package01Icon", 30, null, "Stock age and depot risk", "/tyrostock/"],
    ["tyro Trade", 100000001, "ArtificialIntelligenceIcon", 0, null, "Voyages and margin", "/tyrotrade/"],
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
  Object.assign(w, buildTrade())
  // Finans tabloları ilk sorulduğunda kurulur: anasayfa onlarsız açılır
  for (const set of FINANCE_TABLES) Object.defineProperty(w, set, { enumerable: true, get: () => buildFinance()[set] })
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
