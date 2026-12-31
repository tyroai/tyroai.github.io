// Alt uygulamalar: her biri kaynağından (SALT OKUNUR) `apps/<kimlik>/` altına üretilir ve
// `tyroai.github.io/<kimlik>/` yolunda yayınlanır. Elle yazılanlar `demo/apps/<kimlik>/overlay` altında.
export const APPS = {
  tyroforecast: {
    title: "tyro Forecast",
    // Kaynaktan alınan yollar; gerisi (Dataverse çözümü, belgeler, iş akışları) gelmez.
    archive: ["src", "public", "index.html", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
    exclude: ["public/CNAME"],
    // Kaynağın yorumları iş verisi ve kişi anlatıyor: yayına gitmez.
    stripComments: true,
    patches: [
      // Kenar çubuğu: yazı logosu küreyi taşır (ayrı küre yalnız daraltılmışken); satırın sağ ucunda ortak tyro menüsü.
      {
        file: "src/components/Sidebar.tsx",
        find: "import { TyroMark, TyroWordmark } from './TyroLogo'",
        replace: "import { TyroMark, TyroWordmark } from './TyroLogo'\nimport { TyroAppSwitcher } from '../tyro-brand/TyroAppSwitcher.jsx'",
      },
      {
        file: "src/components/Sidebar.tsx",
        find: "      <button\n        type=\"button\"\n        onClick={() => onPageChange('home')}",
        replace: "      <div className={`flex h-14 shrink-0 items-center gap-1 ${c ? 'justify-center' : ''}`}>\n      <button\n        type=\"button\"\n        onClick={() => onPageChange('home')}",
      },
      {
        file: "src/components/Sidebar.tsx",
        find: "`flex h-14 shrink-0 items-center gap-1.5 rounded-lg ${c ? 'justify-center px-0' : 'px-2'}`",
        replace: "`flex items-center rounded-lg ${c ? 'justify-center px-0' : 'px-2'}`",
      },
      { file: "src/components/Sidebar.tsx", find: "<TyroMark size={26} />", replace: "{c && <TyroMark size={26} />}" },
      { file: "src/components/Sidebar.tsx", find: "'max-w-[11rem] opacity-100'", replace: "'max-w-[12rem] opacity-100'" },
      {
        file: "src/components/Sidebar.tsx",
        find: "          <TyroWordmark height={19} />\n        </span>\n      </button>",
        replace: "          <TyroWordmark height={19} />\n        </span>\n      </button>\n      {!c && <TyroAppSwitcher current=\"forecast\" />}\n      </div>",
      },
      // Trader ayarları: kişiler ve teslim yerleri demonun kurgusal kadrosundan.
      {
        file: "src/lib/forecast/traderSettings.ts",
        find: /export const DELIVERY_PLACES[\s\S]*?\n\]\n(?=\s*const norm)/,
        replace: `export { DELIVERY_PLACES, TRADER_SETTINGS } from './demoTraders'\nimport { TRADER_SETTINGS } from './demoTraders'\n`,
      },
      // Mevsimsellik ilk açılışta boş seçimle değil, bir ürünle dolu gelir.
      { file: "src/components/SeasonalityPage.tsx", find: "const [pid, setPid] = useState('')", replace: "const [pid, setPid] = useState('410110')" },
    ],
  },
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
      [/tyrowms_/g, "tyrostock.v11."],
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
        find: "useState(() => load('tyrostock.v11.rows', (v) => Array.isArray(v) && v.length > 0, []))",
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
    ],
  },
  tyrosign: {
    title: "tyro Sign",
    archive: ["src", "public", "index.html"],
    // Grup şirketlerinin gerçek logoları gelmez; demo kurgusal şirket logolarını overlay'den verir.
    exclude: ["public/CNAME", "public/logos"],
  },
  tyrotrade: {
    title: "tyro Trade",
    archive: ["src", "public", "index.html", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
    // Ekip fotoğrafları gerçek kişilerin: gelmez (demo ekibi baş harfli avatarlarla).
    // CBOT modülü demoda kapalı: ihracat arşivi (indirilen büyük dosyalar) da gelmez.
    exclude: ["public/CNAME", "public/images/team", "public/cbot-archive"],
    // Kaynağın yorumları iş verisi anlatıyor (fiş, gemi, tutar): yayına gitmez.
    stripComments: true,
    textRules: [
      [/\btyroTrade\b/g, "tyro Trade"],
      [/\btyroEnergy\b/g, "tyro Energy"],
      [/\btyroCbot\b/g, "tyro Cbot"],
      [/tyro Energy(['’])nun/g, "tyro Energy$1nin"],
      [/ad@sirket\.com/g, "ad@sirket.example"],
      [/name@company\.com/g, "name@company.example"],
      // İlk sekiz hanesi yazılmış kimlik kodları
      [/\b[0-9a-f]{8}-…/g, "00000000-…"],
    ],
    patches: [
      {
        file: "index.html",
        find: /content="tyro Trade - [^"]*operasyon platformu\."/,
        replace: 'content="tyro Trade - TYRO Tech\'in Emerging Markets operasyon platformu (demo, kurgusal veri)."',
      },
      // Yetki satırındaki uygulama anahtarı ürün adı değil (ana uygulamanın `tyro_apps` değeriyle eşleşir).
      { file: "src/access/tyroAppSync.ts", find: '["tyro Trade", "tyroTrader"]', replace: '["tyroTrade", "tyroTrader"]' },
      // Seçenek listesindeki altıncı merkez demoda kurgusal merkez listesiyle aynı.
      { file: "src/access/securityTable.ts", find: /"DJIBOUTI - OPERATIONS", "[^"]+",\n/, replace: '"DJIBOUTI - OPERATIONS", "ERITREA - OPERATIONS",\n' },
      // Sürüm kaynağın package.json'undan geliyordu; o dosya demoya gelmez.
      { file: "src/data/appMeta.js", find: 'import pkg from "../../package.json"\n', replace: "" },
      { file: "src/data/appMeta.js", find: 'version: pkg.version || "0.0.0"', replace: 'version: "demo"' },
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
    ],
  },
}
