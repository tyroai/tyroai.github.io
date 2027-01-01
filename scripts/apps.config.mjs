// Alt uygulamalar: her biri kaynağından (SALT OKUNUR) `apps/<kimlik>/` altına üretilir ve
// `tyroai.github.io/<kimlik>/` yolunda yayınlanır. Elle yazılanlar `demo/apps/<kimlik>/overlay` altında.
/** Kaynağı bu depoda olan uygulamalar: `apps/<kimlik>/src` elle yazılır, ortak kiti (`packages/tyro-ui`) ve
 *  kurgusal dünyayı (`packages/tyro-world`) kullanır. `sync:app` bunlara dokunmaz. */
export const NATIVE_APPS = ["tyroforecast", "tyrosign", "tyroproject", "tyrofranchise", "tyroadmin"]

/**
 * tyro Trade: kaynağın sabit tablosu (yetki seçenekleri, segment ve gider kodları, limanlar, kur çiftleri)
 * uygulamanın kurgusal dünyasından okunur. Yama tabloya ADIYLA tutunur; içindeki değerler ne buraya ne yayına girer.
 */
const TRADE_WORLD = "@/lib/fixtures/world"
const fromWorld = (file, name, source = name, expr = null) => ({
  file,
  find: new RegExp(`(export )?const ${name}\\b[^=]*=[^;]*;`),
  replace: (_, exp = "") =>
    expr
      ? `import { ${source} } from "${TRADE_WORLD}";\n${exp}const ${name} = ${expr};`
      : `import { ${source === name ? name : `${source} as ${name}`} } from "${TRADE_WORLD}";${exp ? `\nexport { ${name} };` : ""}`,
})
/** Tek tek kayıt istisnaları (proje, sipariş, gider numarası): demoda böyle kayıt yok, liste boş kalır. */
const emptyList = (file, name) => ({
  file,
  find: new RegExp(`(const ${name}\\b[^=]*=\\s*(?:new Set(?:<string>)?\\()?\\[)[\\s\\S]*?(\\])`),
  replace: (_, head, tail) => head + tail,
})

export const APPS = {
  tyrostock: {
    title: "tyro Stock",
    // `public` alınmaz (alan adı ve kurum logosu), logo yolları da: marka ortak paketten (`tyro-brand`).
    archive: ["src", "index.html"],
    exclude: ["src/data/logo.js"],
    // Kaynağın yorumları gerçek yer ve şirket anlatıyor: yayına gitmez.
    stripComments: true,
    textRules: [
      [/\btyroStock\b/g, "tyro Stock"],
      // Demo dünyası boya ve yapı kimyasalları (`demoWorld.js`): sektör sözcükleri de ona uyar.
      [/"Trader","Ana Trader","Trader Adı","Ana Trader Adı"/g, '"Sorumlu","Kategori Müdürü","Sorumlu Adı","Kategori Müdürü Adı"'],
      [/Ana [Tt]rader\b/g, "Kategori müdürü"],
      [/(['"])Trader\1/g, "$1Ürün sorumlusu$1"],
      [/\bTrader(?= filtresi)/g, "Ürün sorumlusu"],
      [/\bTraderlar/g, "Sorumlular"],
      [/([,;] |\bya da )trader(?=,? (?:ve|ya da|ara|gibi|şirket))/g, "$1sorumlu"],
      [/Tohum stokları/g, "Numune stokları"],
      [/\b[Tt]ohum(?= (?:yok|hariç))/g, (m) => (m[0] === "T" ? "Numune" : "numune")],
      [/İdari stok/g, "Sarf stoğu"],
      [/\bTyro Care\b/g, "Emerald"],
      // Eski sürümün tarayıcıda kalan satır ve filtreleri yeni ekranları boş göstermesin.
      [/tyrowms_/g, "tyrostock.v12."],
      // React 19: `inert` artık mantıksal; boş metin "kapalı" sayılıyor.
      [/inert=\{([^}]*?) \? '' : undefined\}/g, "inert={$1 ? true : undefined}"],
    ],
    patches: [
      // Kenar çubuğu: uygulama adı ve satırın sağ ucunda tyro uygulama geçişi.
      {
        file: "src/components/Shell.jsx",
        find: "import { UserMenu } from './UserMenu';",
        replace: "import { UserMenu } from './UserMenu';\nimport { TyroAppSwitcher } from '../tyro-brand/TyroAppSwitcher.jsx';",
      },
      {
        file: "src/components/Shell.jsx",
        find: `<button type="button" className="ts-brand" onClick={() => select('home')} title="Yaşlandırma"><BrandMark />{rail ? <span className="tc-sr-only">tyro Stock</span> : <BrandWord />}</button>`,
        replace: `<div className="ts-brandrow"><button type="button" className="ts-brand" onClick={() => select('home')} title="Yaşlandırma">{rail ? <><BrandMark size={26} /><span className="tc-sr-only">tyro Stock</span></> : <BrandWord />}</button>{!rail && <TyroAppSwitcher current="stock" />}</div>`,
      },
      {
        file: "src/styles/shell.css",
        find: ".ts-side[data-collapsed] .ts-brand { justify-content: center; padding: 0; }",
        replace: ".ts-side[data-collapsed] .ts-brand { justify-content: center; padding: 0; }\n.ts-brandrow { display: flex; align-items: center; flex: none; padding-inline-end: 14px; } .ts-side[data-collapsed] .ts-brandrow { padding: 0; } .ts-side[data-collapsed] .ts-brand { flex: 1; } .ts-brandrow .tys-btn { margin-top: 4px; }",
      },
      { file: "src/screens/Login.jsx", find: "<BrandMark size={38} /><BrandWord height={28} />", replace: "<BrandWord height={30} />" },
      { file: "src/screens/Profile.jsx", find: "<BrandMark size={40} /><BrandWord height={26} />", replace: "<BrandWord height={30} />" },
      // Oturum ve veri: giriş yok, ekran kurgusal anlık görüntüyle dolu açılır.
      {
        file: "src/lib/store.jsx",
        find: "import { MSAL_ENABLED, fetchErpData, initMsal, loginRedirect, logout } from '../dataverseService';",
        replace: "import { DEMO_ACCOUNT, MSAL_ENABLED, demoSnapshot, fetchErpData, initMsal, loginRedirect, logout } from '../dataverseService';",
      },
      {
        file: "src/lib/store.jsx",
        find: "useState(() => load('tyrostock.v12.rows', (v) => Array.isArray(v) && v.length > 0, []))",
        replace: "useState(() => demoSnapshot().rows)",
      },
      { file: "src/lib/store.jsx", find: "useState({ ready: !MSAL_ENABLED, account: null, busy: false, error: '' })", replace: "useState({ ready: true, account: DEMO_ACCOUNT, busy: false, error: '' })" },
      {
        file: "src/lib/store.jsx",
        find: "useState({ steps: {}, stage: false, loading: false, status: '', error: '', raw: [], fields: [], date: null })",
        replace: "useState(() => { const { rawRecords: raw, reportDate: date } = demoSnapshot(); return { steps: {}, stage: false, loading: false, status: '', error: '', raw, fields: Object.keys(raw[0]).filter((k) => ERP_KEEP.has(k)), date }; })",
      },
      // Stok Durumu: ekran açılınca rapor kendiliğinden hesaplanır; karşılaştırma günü en az bir hafta geride.
      { file: "src/lib/statusStore.jsx", find: "import { callStatus } from './statusApi';", replace: "import { callStatus } from './statusApi';\nimport { DEFAULT_COMPANIES, comparisonDay } from '../demoStatusData';" },
      { file: "src/lib/statusStore.jsx", find: /compare: presets\(today\)\[0\]\[1\], companies: Array\.isArray\(s\.companies\) && s\.companies\.length \? s\.companies : \[[^\]]*\]/, replace: "compare: comparisonDay(today, presets(today)), companies: Array.isArray(s.companies) && s.companies.length ? s.companies : DEFAULT_COMPANIES" },
      {
        file: "src/components/StatusBits.jsx",
        find: "  const all = useMemo(() => (compare ? every : every.filter(held)), [every, compare])",
        replace: "  useEffect(() => { if (!run) calculate(); }, []);\n  const all = useMemo(() => (compare ? every : every.filter(held)), [every, compare])",
      },
      // Kaynağın yer, ülke ve şirket tabloları gelmez; ekran demonun kurgusal dünyasından okur.
      {
        file: "src/lib/stock.js",
        find: /export const CTM=[\s\S]*?(?=export const gGrp=)/,
        replace: "import { CGRP, CLL, COUNTRY_LL, gC, gCountry, gT } from '../demoWorld';\nexport { CGRP, CLL, COUNTRY_LL, gC, gCountry, gT };\n",
      },
      { file: "src/lib/stock.js", find: /export const FCTM=[\s\S]*?(?=export function buildDWorld)/, replace: "" },
      { file: "src/lib/status.js", find: /import \{[^}]*\} from '\.\/stock';/, replace: "import { CLL as CITY_LL, COUNTRY_LL, placeOf } from '../demoWorld';" },
      { file: "src/lib/status.js", find: /const CITY = \{[\s\S]*?\nexport function placeOf[\s\S]*?\n\}\n/, replace: "export { CITY_LL, placeOf };\n" },
      { file: "src/components/StockMap.jsx", find: /const COUNTRY_EN = \{[^}]*\};\n/, replace: "" },
      { file: "src/components/StockMap.jsx", find: /const PROVINCE = \{[^}]*\};/, replace: "const PROVINCE = {};" },
      { file: "src/components/StockMap.jsx", find: /world: \[\[[^\]]*\], \[[^\]]*\]\]/, replace: "world: [[-14, 24], [76, 57]]" },
      { file: "src/components/StockMap.jsx", find: "import { bandOf } from '../lib/aging';", replace: "import { COUNTRY_EN } from '../demoWorld';\nimport { bandOf } from '../lib/aging';" },
      { file: "src/components/StatusBits.jsx", find: /const TABS = \[[^\]]*\]/, replace: "const TABS = ['Türkiye', 'Yurt dışı']" },
      // Excel: dış adres yerine paketlenmiş SheetJS.
      { file: "src/lib/xlsx.js", find: /const SRC = [\s\S]*?\n  return loading;\n\}/, replace: "let loading = null;\nexport const loadXlsx = () => (loading ||= import('xlsx'));" },
      // Yazdırma penceresindeki logo.
      { file: "src/lib/breakdown.js", find: /import \{[^}]*\} from '\.\.\/data\/logo';/, replace: "import { tyroBrandSvg } from '../tyro-brand/brandSvg.js';" },
      { file: "src/lib/breakdown.js", find: /const LOGO = [\s\S]*?const logoSvg = `[\s\S]*?<\/svg>`;/, replace: "const logoSvg = tyroBrandSvg({ height: 26, product: 'stock', color: '#0d8a6a' });" },
      // Aileye katılma: koyu tema, marka yeşili, ortak sayı dili ve kısayollar (demo/apps/tyrostock/KONTRAT.md).
      ...(await import("../demo/apps/tyrostock/patches.mjs")).FAMILY,
    ],
  },
  tyrotrade: {
    title: "tyro Trade",
    archive: ["src", "public", "index.html", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
    // Ekip fotoğrafları gerçek kişilerin: gelmez (demo ekibi baş harfli avatarlarla).
    // CBOT modülü demoda kapalı: ihracat arşivi (indirilen büyük dosyalar) da gelmez.
    // Kaynakta hiçbir ekranın kullanmadığı örnek veriler (kişi ve gemi adı taşıyor) ve ses dosyaları da gelmez.
    exclude: [
      "public/CNAME",
      "public/images/team",
      "public/cbot-archive",
      "public/voiceassets",
      "src/data/tableData.js",
      "src/data/activities.js",
      "src/components/dashboard/ActivityFeed.jsx",
    ],
    // Kaynağın yorumları iş verisi anlatıyor (fiş, gemi, tutar): yayına gitmez.
    stripComments: true,
    textRules: [
      [/\btyroTrade\b/g, "tyro Trade"],
      [/\btyroEnergy\b/g, "tyro Energy"],
      [/\btyroCbot\b/g, "tyro Cbot"],
      [/tyro Energy(['’])nun/g, "tyro Energy$1nin"],
      [/ad@sirket\.com/g, "ad@sirket.example"],
      [/name@company\.com/g, "name@company.example"],
      // Sunum künyesi şirketi iki kez yazmasın ("© 2027 TYRO Tech · TYRO Tech · Emerging Markets").
      [/("fc\.pres\.copyright": "© \{year\}) TYRO Tech"/g, '$1"'],
      // İlk sekiz hanesi yazılmış kimlik kodları
      [/\b[0-9a-f]{8}-…/g, "00000000-…"],
      // Metinlerde anılan navlun kodları ve terminal segmenti (`world.js`)
      [/\(\d{6} \/ \d{6}\)/g, "(FR10 / FR20)"],
      [/\bTerminal-\p{L}+/gu, "Baltic Terminals"],
    ],
    patches: [
      // Demodaki tutarlar kaynağın ölçeğinden küçük: demurajdaki gemi ilgi listesine girsin (anasayfayla aynı iki gemi)
      { file: "src/nonagro/vessels/model.ts", find: "s += Math.min(40, dd / 50_000);", replace: "s += 24 + Math.min(16, dd / 5_000);" },
      { file: "src/nonagro/vessels/model.ts", find: "s += Math.min(30, w / 3);", replace: "s += Math.min(30, w);" },
      // Kayıt boşsa ya da eskiyse sekme işaretine bakmadan yeniden çekilir: yeni yayında kayıt silinip işaret kaldığında
      // açık sekme boş açılıyordu. Veri tarayıcıda üretildiği için yeniden çekmenin bedeli yok.
      { file: "src/freight/components/FreightAutoRefresh.tsx", find: "if (alreadyRanThisTab()) return", replace: "if (alreadyRanThisTab() && mirrorIsFresh()) return" },
      // Kaydın sahibi yayını ve veri setini de taşır: yeni yayında ya da set değişince eski veri bir kez temizlenir
      { file: "src/main.jsx", find: "await m.hydrateEntityCache(account?.homeAccountId ?? null)", replace: "await m.hydrateEntityCache(account?.homeAccountId ? `${account.homeAccountId}@${__TYRO_BUILD__}@${(await import(\"@tyro/world/datasets.js\")).datasetId()}` : null)" },
      // Açılıştaki kendiliğinden yenileme sessiz (bildirim anasayfanın alt şeridini kapatıyordu); elle yenileme bildirir
      { file: "src/freight/components/FreightAutoRefresh.tsx", find: "void runMirrorRefresh(t)", replace: "void runMirrorRefresh(t, true)" },
      { file: "src/freight/lib/mirrorRefresh.ts", find: "export function runMirrorRefresh(t: Translate): Promise<void> {", replace: "export function runMirrorRefresh(t: Translate, quiet = false): Promise<void> {" },
      {
        file: "src/freight/lib/mirrorRefresh.ts",
        find: 'const refreshToast = startRefreshToast({ title: t("freight.autoRefresh.loading") });',
        replace: 'const refreshToast = quiet\n    ? (new Proxy({}, { get: () => () => undefined }) as ReturnType<typeof startRefreshToast>)\n    : startRefreshToast({ title: t("freight.autoRefresh.loading") });',
      },
      // Kenar çubuğu bu özelliği kullanmadan DOM'a geçiriyordu (konsol uyarısı)
      { file: "src/components/layout/DashboardLayout.jsx", find: /(onNewChat=\{onNewChat\}\n)\s+onOpenSearch=\{\(\) => setSearchOpen\(true\)\}\n(\s+\/>)/, replace: (_, a, b) => a + b },
      // Yetki satırındaki uygulama anahtarı ürün adı değil (ana uygulamanın `tyro_apps` değeriyle eşleşir).
      { file: "src/access/tyroAppSync.ts", find: '["tyro Trade", "tyroTrader"]', replace: '["tyroTrade", "tyroTrader"]' },
      // Sabit tablolar kurgusal dünyadan (`overlay/src/lib/fixtures/world.js`)
      ...["SEGMENT_OPTIONS", "COST_CENTER_OPTIONS", "PNL_SEGMENT_OPTIONS"].map((name) => fromWorld("src/access/securityTable.ts", name)),
      fromWorld("src/freight/data/pnlSegmentMap.ts", "PNL_TO_ERP_SEGMENTS"),
      fromWorld("src/freight/data/expenseCategoryLabels.ts", "DEFAULT_GROUPS", "DEFAULT_CATEGORIES"),
      fromWorld("src/freight/data/expenseCategoryLabels.ts", "GROUPS", "MORE_CATEGORIES"),
      fromWorld("src/freight/lib/segmentTree.ts", "VIEW_GROUP_EXTRAS"),
      fromWorld("src/freight/lib/dataverse/segmentBudget.ts", "BUDGET_EXCLUDED_SEGMENTS", "GROUP_SEGMENT", "new Set([GROUP_SEGMENT])"),
      fromWorld("src/freight/lib/filters/projectFilters.ts", "TERMINAL_SEGMENT"),
      fromWorld("src/freight/lib/dataverse/refreshAll.ts", "SEGMENT_EXITS", "TERMINAL_SEGMENT", '{ [TERMINAL_SEGMENT]: "2026-07-01" }'),
      fromWorld("src/freight/lib/dataverse/intercompanyPairs.ts", "GROUP_COMPANY_STEMS"),
      fromWorld("src/freight/lib/dataverse/demurrage.ts", "DEMURRAGE_EXPENSE_IDS", "DEMURRAGE_CODES"),
      fromWorld("src/freight/lib/dataverse/demurrage.ts", "DEMURRAGE_SHARED_EXPENSE_IDS", "SHARED_EXPENSE_CODES"),
      fromWorld("src/freight/lib/dataverse/demurrage.ts", "DEMURRAGE_EXCLUDED_EXPENSE_IDS", "DEMURRAGE_EXCLUDED_CODES"),
      fromWorld("src/freight/lib/dataverse/demurrage.ts", "DETENTION_EXPENSE_IDS", "DETENTION_CODES"),
      fromWorld("src/freight/lib/selectors/voyageFigures.ts", "FREIGHT_EXPENSE_CODES"),
      {
        file: "src/freight/lib/expenseGrouping.ts",
        find: /export const SHARED_EXPENSE_CODES[^\n]*\n/,
        replace: `import { SHARED_EXPENSE_CODES as CODES } from "${TRADE_WORLD}"\nexport const SHARED_EXPENSE_CODES: ReadonlySet<string> = new Set(CODES)\n`,
      },
      ...["src/freight/lib/dataverse/actualExpenseRollup.ts", "src/freight/hooks/useProjectExpenseLines.ts"].flatMap((file) => [
        fromWorld(file, "EXCLUDED_EXPENSE_IDS", "NON_VOYAGE_CODES", "new Set<string>(NON_VOYAGE_CODES)"),
        // Navlun sabitleme kayıtlarının öneki
        {
          file,
          find: /(function isFixingProject\(projectNo: string\): boolean \{\s*return projectNo\.startsWith\()"[^"]*"/,
          replace: (_, head) => `${head}"FIX-"`,
        },
      ]),
      emptyList("src/freight/lib/dataverse/actualExpenseRollup.ts", "EXCLUDED_EXPENSE_NUMS"),
      emptyList("src/freight/lib/dataverse/expenseExemptions.ts", "EXCLUDED_ID_EXEMPT_NUMS"),
      emptyList("src/freight/lib/dataverse/expenseExemptions.ts", "RETURNED_ALWAYS_NEGATIVE_PROJECTS"),
      emptyList("src/freight/lib/dataverse/financingOrders.ts", "FINANCING_ORDER_EXCEPTIONS"),
      emptyList("src/freight/lib/dataverse/intercompanyPairs.ts", "INTERCOMPANY_PURCHASE_EXCEPTIONS"),
      emptyList("src/freight/lib/dataverse/refreshAll.ts", "PROJECT_ID_EXCEPTIONS"),
      emptyList("src/freight/lib/dataverse/refreshAll.ts", "INTERCOMPANY_SALES_EXCEPTIONS"),
      emptyList("src/freight/lib/dataverse/v2/accrualInvoices.ts", "ACCRUAL_INVOICES"),
      { file: "src/freight/data/costCenterGroups.ts", find: /export const TRADING_CO = "[^"]*";\n/, replace: "" },
      ...[["mserp_projgroupid", "Minerals"], ["mserp_projtradetypeid", "Trading"]].map(([field, value]) => ({
        file: "src/freight/lib/dataverse/composeProjects.ts",
        find: new RegExp(`(readString\\(parent, "${field}"\\) \\|\\| )"[^"]*"`),
        replace: (_, head) => `${head}"${value}"`,
      })),
      { file: "src/freight/lib/dataverse/entities.ts", find: /projectGroup: [^;]*;/, replace: "projectGroup: string;" },
      // Sefer özetinin bölge grupları
      {
        file: "src/freight/lib/selectors/overview.ts",
        find: /^[\s\S]*$/,
        replace: (text) => {
          const [, first, second] = /type VesselGroup = "([^"]+)" \| "([^"]+)"/.exec(text)
          return `import { SEGMENT_REGION } from "${TRADE_WORLD}";\n${text}`
            .replace(/(export function classifySegmentGroup\([\s\S]*?\): VesselGroup \{)[\s\S]*?\n\}/, '$1\n  return (SEGMENT_REGION[(segment ?? "").trim()] as VesselGroup) ?? "International";\n}')
            .replace(/label: "([^" ]+) Gru\p{L}*"/gu, 'label: "$1"')
            .replaceAll(first, "Asia")
            .replaceAll(second, "Europe")
        },
      },
      // Harita: liman tablosu ve deniz yolları. Önceden çizilmiş rota yok, hepsi `searoute-ts` ile hesaplanır
      // (koridor ve iç deniz yardımcıları overlay'de kısaltılmış hâliyle).
      fromWorld("src/freight/lib/routing/portCoordinates.ts", "PORT_RECORDS"),
      { file: "src/freight/data/seaRoutes.ts", find: /(const ROUTES\b[^=]*= \{)[^;]*(\};)/, replace: (_, head, tail) => head + tail },
      {
        file: "src/freight/lib/routing/riverAccess.ts",
        find: /const RIVERS: River\[\] = \[[\s\S]*?\n\];/,
        replace: `const RIVERS: River[] = [
  { id: "kutch", path: [[70.22, 23.03], [70.0, 22.9], [69.6, 22.75], [69.2, 22.62], [68.85, 22.45], [68.6, 22.1]] },
];`,
      },
      // Kurlar
      fromWorld("src/freight/lib/finance/fetchFxRates.ts", "DIRECT_PAIRS", "FX_DIRECT"),
      fromWorld("src/freight/lib/finance/fetchFxRates.ts", "INVERTED_PAIRS", "FX_INVERTED"),
      fromWorld("src/freight/lib/finance/fxFreshness.ts", "FX_CODES"),
      // Sektör simgeleri ve sözleri
      { file: "src/components/about/companyIcons.js", find: /\bWheatIcon\b/g, replace: "CargoShipIcon" },
      { file: "src/freight/icons.tsx", find: /\bWheatIcon\b/g, replace: "Package01Icon" },
      ...[["en", "Energy operations"], ["tr", "Enerji operasyonları"]].map(([lang, text]) => ({
        file: `src/data/strings.${lang}.js`,
        find: /("app\.nonagro\.hint": )"[^"]*"/,
        replace: (_, key) => `${key}"${text}"`,
      })),
      // Sürüm kaynağın package.json'undan geliyordu; o dosya demoya gelmez.
      { file: "src/data/appMeta.js", find: 'import pkg from "../../package.json"\n', replace: "" },
      { file: "src/data/appMeta.js", find: 'version: pkg.version || "0.0.0"', replace: 'version: "demo"' },
      // Tema bütün tyro uygulamalarında ortak (`tyro-theme`): birinde koyuya geçen ötekinde de koyu bulur
      {
        file: "src/providers/ThemeProvider.jsx",
        find: 'useState(() => valid(readPref("theme", "trade")) ?? systemTheme())',
        replace: 'useState(() => valid(sharedTheme()) ?? valid(readPref("theme", "trade")) ?? "light")',
      },
      {
        file: "src/providers/ThemeProvider.jsx",
        find: '    savePref("theme", "trade", tradeTheme)\n',
        replace: '    savePref("theme", "trade", tradeTheme)\n    try {\n      localStorage.setItem("tyro-theme", tradeTheme)\n    } catch {\n      return\n    }\n',
      },
      {
        file: "src/providers/ThemeProvider.jsx",
        find: /function systemTheme\(\) \{[\s\S]*?\n\}\n/,
        replace: 'function sharedTheme() {\n  try {\n    return localStorage.getItem("tyro-theme")\n  } catch {\n    return null\n  }\n}\n',
      },
      // Açılışta hiçbir pencere kendiliğinden açılmaz (bütçe aşımı uyarısı, "What's new"): ekranı kaplayıp
      // uygulama menüsüne tıklamayı engelliyorlardı. Uyarılar Notifications'ta, yenilikler kendi sayfasında.
      { file: "src/lib/startupModal.js", find: 'const ORDER = ["alerts", "whats-new"]', replace: "const ORDER = []" },
      // Dışa aktarılan sunumlar (HTML/PDF, PowerPoint) kaynağın simge logosunu gömüyordu: tyro yazı logosu gelir
      // (`overlay/src/freight/lib/export/tyroExportBrand.ts`).
      {
        file: "src/freight/lib/export/presentationExport.ts",
        find: 'import type { GuardedBrand } from "@/freight/lib/export/brandInk";',
        replace: 'import type { GuardedBrand } from "@/freight/lib/export/brandInk";\nimport { ORB_FAVICON, ORB_SYMBOL, WORD_SVG } from "@/freight/lib/export/tyroExportBrand";',
      },
      { file: "src/freight/lib/export/presentationExport.ts", find: /const P1 =[\s\S]*?<\/svg>`;\n/, replace: 'export const LOGO_FULL = "";\n' },
      { file: "src/freight/lib/export/presentationExport.ts", find: /<symbol id="tyroMark"[\s\S]*?<\/symbol>/, replace: "${ORB_SYMBOL}" },
      {
        file: "src/freight/lib/export/presentationExport.ts",
        find: /export const WORDMARK = `[^`]*`;/,
        replace: 'export const WORDMARK = `<span class="wordmark" role="img" aria-label="tyro Trade">${WORD_SVG}</span>`;',
      },
      {
        file: "src/freight/lib/export/presentationExport.ts",
        find: /export function faviconDataUri\(b: GuardedBrand\): string \{[\s\S]*?\n\}\n/,
        replace: "export function faviconDataUri(_brand: GuardedBrand): string {\n  return ORB_FAVICON;\n}\n",
      },
      { file: "src/freight/lib/export/presentationExport.ts", find: ".wordmark>span{color:var(--brand-ink)}", replace: ".wordmark svg{height:1.4em;width:auto;display:block;margin-bottom:.25em}" },
      ...["src/freight/lib/export/presentationExport.ts", "src/freight/lib/export/pnlPresentationExport.ts"].map((file) => ({
        file,
        find: '<svg class="mark" aria-hidden="true"><use href="#tyroMark"/></svg>${WORDMARK}',
        replace: "${WORDMARK}",
      })),
      {
        file: "src/freight/lib/export/pptxExport.ts",
        find: 'import type { GuardedBrand } from "@/freight/lib/export/brandInk";',
        replace: 'import type { GuardedBrand } from "@/freight/lib/export/brandInk";\nimport { WORD_PNG_B64, WORD_PNG_RATIO } from "@/freight/lib/export/tyroExportBrand";',
      },
      { file: "src/freight/lib/export/pptxExport.ts", find: /const LOGO_PNG_B64 =[\s\S]*?";\n/, replace: "" },
      { file: "src/freight/lib/export/pptxExport.ts", find: "b64ToBytes(LOGO_PNG_B64)", replace: "b64ToBytes(WORD_PNG_B64)" },
      { file: "src/freight/lib/export/pptxExport.ts", find: /function wordmark\([\s\S]*?\n\}\n/, replace: "" },
      {
        file: "src/freight/lib/export/pptxExport.ts",
        find: /w: Math\.round\(0\.42 \* EMU\),(\s*h: Math\.round\(0\.42 \* EMU\),\s*\}\),)\n\s*wordmark\(31,[^\n]*/,
        replace: (_, rest) => `w: Math.round(0.42 * WORD_PNG_RATIO * EMU),${rest}`,
      },
      {
        file: "src/freight/lib/export/pptxExport.ts",
        find: /w: Math\.round\(0\.6 \* EMU\), (h: Math\.round\(0\.6 \* EMU\) \}\),)\n\s*wordmark\(31,[^\n]*/,
        replace: (_, rest) => `w: Math.round(0.6 * WORD_PNG_RATIO * EMU), ${rest}`,
      },
      // Bütçe (Segment) sekmesi proje seçilmeden boş kalmasın: ilk projenin segmenti gelir.
      {
        file: "src/freight/pages/DataManagementPage.tsx",
        find: "const budget = useSegmentBudget(selectedSegment);",
        replace: `const budget = useSegmentBudget(
    selectedSegment ?? (projects.rows[0]?.["mserp_dmoprojectsegment"] as string | undefined) ?? null
  );`,
      },
      // tyro Energy'nin özet ve sefer ekranları demoda kapalı: yalnız Sabit Giderler (adresle açılır).
      { file: "src/nonagro/routes.ts", find: "export const ENERGY_OVERVIEW_ENABLED = true;", replace: "export const ENERGY_OVERVIEW_ENABLED = false;" },
      { file: "src/nonagro/routes.ts", find: ": [VESSELS_PAGE, FIXED_COSTS_PAGE];", replace: ": [FIXED_COSTS_PAGE];" },
      // Kenar çubuğu: yazı logosu küreyi taşır (ayrı küre yalnız daraltılmışken); satırın sağ ucunda ortak tyro menüsü.
      {
        file: "src/components/layout/Sidebar.jsx",
        find: 'import { AppSwitcher } from "./AppSwitcher"',
        replace: 'import { TyroAppSwitcher } from "@/tyro-brand/TyroAppSwitcher.jsx"',
      },
      {
        file: "src/components/layout/Sidebar.jsx",
        find: '<div className="flex items-center justify-between pr-1 ',
        replace: '<div className="flex items-center justify-start gap-0.5 pr-1 ',
      },
      {
        file: "src/components/layout/Sidebar.jsx",
        find: '<TyroLogo size={24} className="size-6 shrink-0" aria-hidden="true" />',
        replace: '<TyroLogo size={24} className="hidden size-6 shrink-0 group-data-[collapsible=icon]:block" aria-hidden="true" />',
      },
      {
        file: "src/components/layout/Sidebar.jsx",
        find: '<span className="flex max-w-[12.5rem] overflow-x-clip opacity-100 ',
        replace: '<span className="flex max-w-[12.5rem] overflow-x-clip items-center opacity-100 ',
      },
      { file: "src/components/layout/Sidebar.jsx", find: '<BrandText className="h-4" />', replace: "<BrandText />" },
      { file: "src/components/layout/Sidebar.jsx", find: "<AppSwitcher app={app} />", replace: '<TyroAppSwitcher current="trade" />' },
      // Aileye katılma: kabuk, telefon, dil, açılış teması, kişi (demo/apps/tyrotrade/home/KONTRAT.md).
      ...(await import("../demo/apps/tyrotrade/patches.mjs")).FAMILY,
    ],
  },
}
