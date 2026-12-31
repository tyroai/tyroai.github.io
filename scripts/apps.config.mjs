// Alt uygulamalar: her biri kaynağından (SALT OKUNUR) `apps/<kimlik>/` altına üretilir ve
// `tyroai.github.io/<kimlik>/` yolunda yayınlanır. Elle yazılanlar `demo/apps/<kimlik>/overlay` altında.
export const APPS = {
  tyroforecast: {
    title: "tyro Forecast",
    // Kaynaktan alınan yollar; gerisi (Dataverse çözümü, belgeler, iş akışları) gelmez.
    archive: ["src", "public", "index.html", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
    exclude: ["public/CNAME"],
  },
  tyrostock: {
    title: "tyro Stock",
    // `public` alınmaz (alan adı ve kurum logosu), logo yolları da: marka ortak paketten (`tyro-brand`).
    archive: ["src", "index.html"],
    exclude: ["src/data/logo.js"],
    textRules: [
      [/\btyroStock\b/g, "tyro Stock"],
      [/\bTyro Care\b/g, "Emerald"],
      // Eski sürümün tarayıcıda kalan satır ve filtreleri yeni ekranları boş göstermesin.
      [/tyrowms_/g, "tyrostock.v10."],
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
        find: "useState(() => load('tyrostock.v10.rows', (v) => Array.isArray(v) && v.length > 0, []))",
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
      { file: "src/lib/statusStore.jsx", find: "compare: presets(today)[0][1], companies: Array.isArray(s.companies) && s.companies.length ? s.companies : ['DANE']", replace: "compare: comparisonDay(today, presets(today)), companies: Array.isArray(s.companies) && s.companies.length ? s.companies : DEFAULT_COMPANIES" },
      {
        file: "src/components/StatusBits.jsx",
        find: "  const all = useMemo(() => (compare ? every : every.filter(held)), [every, compare])",
        replace: "  useEffect(() => { if (!run) calculate(); }, []);\n  const all = useMemo(() => (compare ? every : every.filter(held)), [every, compare])",
      },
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
    exclude: ["public/CNAME", "public/images/team"],
  },
}
