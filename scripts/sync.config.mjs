// Kaynak uygulamayı bu depoya uyarlayan sync betiğinin herkese açık kuralları.
// Kural: kurum adı, gerçek kişi, kimlik kodu ve gerçek adres BU DOSYAYA düz metin olarak YAZILMAZ.
// Kuruma özgü eşlemeler git'e girmeyen `sync.private.mjs`te; gerçek adlar yalnız özet olarak
// (`leak-denylist.json`) tutulur.
import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { DEMO_CHANGELOG } from "../demo/changelog.demo.mjs"
import { DICT_OVERRIDES } from "../demo/dict-overrides.mjs"
import { OFFICE_CITIES_JS } from "../demo/fictional.mjs"
import { tyroWord } from "../demo/logo.mjs"
import { NEW_LOGO_PATCHES } from "../demo/new-logo.mjs"

const priv = await import("./sync.private.mjs").catch(() => null)
if (!priv) {
  console.error("scripts/sync.private.mjs yok (bakımcıya özel, git'e girmez). Sync çalıştırılamaz.")
  process.exit(2)
}

export const SOURCE = priv.SOURCE
export { DICT_OVERRIDES }

/** `git archive HEAD` ile alınan yollar: yalnız commit'li hâl, çalışma kopyasındaki yarım iş değil. */
export const ARCHIVE_PATHS = [
  "src",
  "public",
  "index.html",
  "tsconfig.json",
  "package.json",
  "scripts/vite/buildInfo.mjs",
  "scripts/vite/iconShards.mjs",
]

/** Anlık görüntüden atılanlar (köke göre; klasör ya da dosya). */
export const EXCLUDE = [
  "package.json", // yalnız bağımlılık listesini okumak için alındı
  "public/CNAME",
  "public/robots.txt",
  "public/notify-sw.js",
  "public/radio-logos", // üçüncü taraf logoları; eksikse sahne görsel koleksiyonuna düşer
  "public/duyuru", // duyuru mailinin gerçek marka ve ekran görselleri
  "public/images", // gerçek kişi fotoğrafları (yerine demo/overlay avatarları)
  "public/tyra-market",
  // Avans akışının ERP lokasyon listesinden küçük yerleşimler (gerçek şirket yerleşkelerini ele verir): görselleri alınmaz
  "public/tyra-advance/cities/bandirma.webp",
  "public/tyra-advance/cities/corum.webp",
  "public/tyra-advance/cities/giresun.webp",
  "public/tyra-advance/cities/merzifon.webp",
  "public/tyra-stage/lorde-melodrama.webp", // gerçek albüm kapağı: herkese açık depoya girmez
  "src/dev", // geliştirme verisi; yerine demo/overlay saplamaları
]
export const EXCLUDE_PREFIX = priv.EXCLUDE_PREFIX ?? []

/** Pakete girmeyen bağımlılıklar: demo/shims altındaki karşılıklarıyla değişir. */
export const DROP_DEPS = [
  "@azure/msal-browser",
  "@azure/msal-react",
  "@microsoft/agents-copilotstudio-client",
]
/** Kaynağın devDependencies'inden derleme için gerekenler (sürümleri kaynaktan gelir). */
export const KEEP_DEV_DEPS = ["vite", "@vitejs/plugin-react", "@tailwindcss/vite", "shadcn"]

export const TEXT_EXT = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".mjs",
  ".css",
  ".html",
  ".json",
  ".svg",
  ".md",
  ".txt",
])

/**
 * Özgün (dönüşümden ÖNCEKİ) metinde aranan sabit düzeltmeler. Çıpa bulunamazsa sync DURUR:
 * kaynak değişmiş demektir, sessizce atlanmaz. `file` özgün yol adıyla yazılır.
 */
export const PATCHES = [
  {
    file: "index.html",
    find: '<script type="module" src="/src/main.jsx"></script>',
    replace: '<script type="module" src="/demo/entry.jsx"></script>',
  },
  {
    file: "index.html",
    find: "<title>TYRA AI - Kurumsal AI Platformu</title>",
    replace: "<title>tyro ai · Yapay zekâ çalışma alanı</title>",
  },
  // Başlıktaki veri seti seçici (demo/ui/DatasetSwitcher.jsx)
  {
    file: "src/components/layout/Header.jsx",
    find: 'import { ControlCenterGate } from "./control/ControlCenterGate"',
    replace:
      'import { ControlCenterGate } from "./control/ControlCenterGate"\nimport { DatasetSwitcher } from "@demo/ui/DatasetSwitcher"',
  },
  {
    file: "src/components/layout/Header.jsx",
    find: "        <ControlCenterGate />\n",
    replace: "        <DatasetSwitcher />\n        <ControlCenterGate />\n",
  },
  // Köşk görseli yerine sahne koleksiyonu: kesim odağı da görselle birlikte gelir
  {
    file: "src/features/myspace/weather/EstateLayer.jsx",
    find: 'import { estateImage } from "./estateImages"',
    replace: 'import { estateImage, estatePosition } from "./estateImages"',
  },
  {
    file: "src/features/myspace/weather/EstateLayer.jsx",
    find: 'src={estateImage(kind === "partly" && !night ? "sunny" : weather, night)}',
    replace:
      'src={estateImage(kind === "partly" && !night ? "sunny" : weather, night)}\n          style={{ objectPosition: estatePosition(kind === "partly" && !night ? "sunny" : weather, night) }}',
  },
  // (Denetim Merkezi'nde "Çentik" karosu: kaynak bunu #839'da kendisi varsayılandan çıkardı; yama gerekmedi.)
  // Durum noktası: dairesel avatarın KÖŞE kutusuna değil çember kenarına (45°) oturur; büyük avatarda
  // büyür. Kaynakta kutu köşesine konduğu için hero avatarlarında dışarı taşıp garip duruyordu.
  {
    file: "src/components/common/PersonAvatar.jsx",
    find: '"absolute -top-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-popover",',
    replace:
      '"absolute top-[14.6%] right-[14.6%] size-[max(0.625rem,17%)] translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-popover",',
  },
  // Sahne arka planı demoda HER saatte ve havada açık başlar (kaynakta yalnız güneşli gündüzde).
  {
    file: "src/features/myspace/weather/useEstatePref.js",
    find: 'return typeof saved === "boolean" ? saved : fair',
    replace: 'return typeof saved === "boolean" ? saved : true',
  },
  {
    file: "src/features/widgets/radio/stage/stageArt.js",
    find: '  ["lorde-melodrama", 40, 45],\n',
    replace: "",
  },
  ...priv.PATCHES,
]

// ───────────────────────── metin dönüşümü ─────────────────────────

const sha1 = (s) => createHash("sha1").update(s).digest("hex")
const denylist = JSON.parse(readFileSync(new URL("./leak-denylist.json", import.meta.url), "utf8"))

/** Sync sırasında görülen gerçek kimlik kodlarının özeti (sızıntı denetimi için). */
export const seenGuidHashes = new Set()
export const seenGuidPrefixHashes = new Set()
/** Yorumlarda kısaltılmış (ilk 8 hane) geçen kodlar için: gerçek önek → sahte önek. */
export const prefixMap = new Map()

const GUID_RE = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
const NIL_GUID = "00000000-0000-0000-0000-000000000000"
function fakeGuid(g) {
  const lower = g.toLowerCase()
  // Boş kimlik kodu ve tek haneli tekrarlar (11111111-…) sır değil, anlamı var: olduğu gibi kalır.
  if (lower === NIL_GUID || /^([0-9a-f])\1{7}-/.test(lower)) return g
  const h = sha1("demo:" + lower)
  const fake = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
  seenGuidHashes.add(sha1(lower))
  seenGuidPrefixHashes.add(sha1(lower.slice(0, 8)))
  prefixMap.set(lower.slice(0, 8), fake.slice(0, 8))
  return fake
}

// Aynı kodların tiresiz yazımı: 32 hane (akış kimliği) ve "30 hane.2 hane" (Power Platform ortam adresi)
const HEX_ID_RE = /(?<![0-9a-f])([0-9a-f]{30})(\.?)([0-9a-f]{2})(?![0-9a-f])/gi
function fakeHexId(all, head, dot, tail) {
  const h = (head + tail).toLowerCase()
  if (/^(.)\1+$/.test(h)) return all
  const fake = fakeGuid(`${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`).replace(/-/g, "")
  return fake.slice(0, 30) + dot + fake.slice(30)
}

const EMAIL_RE = /\b([A-Za-z0-9._%+-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})\b/g
function mapEmail(m, local, domain) {
  if (!priv.EMAIL_DOMAIN_RE.test(domain)) return m // example.com gibi dış örnekler olduğu gibi
  const mapped = denylist.personMap[sha1(local.toLowerCase())] ?? local
  return `${mapped}@tyrotech.example`
}

const BRAND_RULES = [
  ...priv.BRAND_PRE_RULES,
  // TYRA → TYRO (ürün adı; kimlik, sınıf ve dosya adlarında da aynı kural: tutarlılık için her yerde)
  [/tyra/gi, (m) => (m === "TYRA" ? "TYRO" : m === "Tyra" ? "Tyro" : "tyro")],
]

// "X'nin" → "TYRO'nin" gibi ünlü uyumu bozulan yaygın ekler
const POST_FIXES = [
  // Ürünün adı "tyro ai", kısa yerde "tyro"; "TYRO" yalnız küredeki yapay zekânın adı.
  [/TYRO AI/g, "tyro ai"],
  // Demoda RM ürününün adı "tyro Project" (yetki anahtarı, başlıklar, dosya adları birlikte).
  [/tyroRM(['’])(in|de|i|deyken)\b/g, (_m, q, ek) => `tyroProject${q}${{ in: "in", de: "te", i: "i", deyken: "teyken" }[ek]}`],
  [/tyroRM/g, "tyroProject"],
  // BT talepleri raporu da kendi menüsü olan bir bölüm: demoda Tibot'un adı Ticket, uygulama "tyro Ticket".
  [/tyroTibot/g, "tyroTicket"],
  [/tyro-tibot/g, "tyro-ticket"],
  [/IT Resource Management/g, "Project Management"],
  // Talep sisteminin gerçek adı hiçbir yerde geçmez (metin, tanımlayıcı, adres); eşleşmesi özel modülde.
  ...(priv.TICKET_RULES ?? []),
  [/(TYRO)(['’])nin\b/g, "$1$2nun"],
  [/(TYRO)(['’])yi\b/g, "$1$2yu"],
  // TYRA'yı → TYRO'yı gibi: "o" ile biten ada arka ünlü uyumu (ı → u)
  [/(TYRO|Tyro|tyro)(['’])yı(?![\p{L}])/gu, "$1$2yu"],
  [/(TYRO|Tyro|tyro)(['’])nın(?![\p{L}])/gu, "$1$2nun"],
  [/(TYRO|Tyro|tyro)(['’])ın(?![\p{L}])/gu, "$1$2nun"],
  [/(TYRO Tech)(['’])nun\b/g, "$1$2in"],
]

export function transformText(text) {
  let s = text.replace(EMAIL_RE, mapEmail)
  for (const [re, to] of priv.NAME_RULES ?? []) s = s.replace(re, to)
  for (const [re, to] of priv.HOST_RULES) s = s.replace(re, to)
  s = s.replace(/\ba@b\.com\b/g, "a@b.example")
  s = s.replace(GUID_RE, fakeGuid)
  s = s.replace(HEX_ID_RE, fakeHexId)
  for (const [re, to] of BRAND_RULES) s = s.replace(re, to)
  for (const [re, to] of POST_FIXES) s = s.replace(re, to)
  // Ürün adı: Tibot → Ticket (yalnız bağımsız sözcük; TibotPage gibi tanımlayıcılara dokunulmaz)
  s = s.replace(/\bTibot(?:lar)?\b/g, "Ticket")
  return s
}

/** Dosya ve klasör adlarına aynı marka kuralı (yol parçası parçası). */
export function transformPath(rel) {
  return rel
    .split("/")
    .map((seg) => {
      let s = seg
      for (const [re, to] of BRAND_RULES) s = s.replace(re, to)
      return s
    })
    .join("/")
}

// ─────────────── dönüşüm SONRASI yamalar ve üretilen dosyalar (kurgusal içerik) ───────────────

const js = (v) => JSON.stringify(v, null, 2)

// Sözlüğün DEĞERLERİ (anahtarlar değil): ürün adları ayrı yazılır ("tyroProject" → "tyro Project"), Türkçede yazım ailenin
// diliyle aynı olur ("yapay zekâ", "Ana sayfa"; ünlem yok).
const FAMILY = /\btyro(Forecast|Sign|Project|Franchise|Trade|Stock|Ticket)\b/g
const family = (v) => v.replace(FAMILY, "tyro $1")
const plainTr = (v) =>
  v
    .replace(/([Yy])apay zeka(?![\p{L}])/gu, "$1apay zekâ")
    .replace(/([Aa])nasayfa['’]?/g, (_m, a) => `${a === "A" ? "Ana" : "ana"} sayfa`)
    .replace(/!(?=\s*$)/g, "")
    .replace(/!(?=\s+\p{Lu})/gu, ".")
    .replace(/!(?=\s)/g, "")
    // Aile dilinde uzun tire yok; boş değer gösteren tek başına "—" kalır.
    .replace(/(?<=\S)\s+—\s+(?=\S)/g, ", ")
// Uygulamanın kendisinden söz eden başlıklar (ana ekrana ekleme): "TYRO" küredeki yapay zekâ, uygulama "tyro".
const appItself = (v, key) => (/^pwa\./.test(key) ? v.replace(/TYRO(?! Tech)/g, "tyro") : v)
// Baştaki boş yorum: değişecek değer kalmamış bir sözlükte sync "yama tutmadı" diye durmasın (yorumlar sonra silinir).
const values = (fn) => ({
  find: /[\s\S]+/,
  replace: (all) => {
    let last = ""
    const out = all.replace(/"((?:[^"\\]|\\.)*)"(\s*:)?/g, (m, v, key) => {
      if (key) {
        last = v
        return m
      }
      return `"${appItself(fn(v), last)}"`
    })
    return `//\n${out}`
  },
})
const TR_DICTS = ["", ".approvals", ".authz", ".bell", ".cmd", ".control", ".help", ".homeLayout", ".insight", ".kadran", ".meet", ".notchInd", ".onenote", ".orb", ".plan", ".security", ".selfService", ".settings", ".tibot", ".tibotReport", ".tools", ".tour", ".voiceNote", ".widgetEdit"]
const DICTIONARY_PATCHES = [
  ...TR_DICTS.map((part) => ({ file: `src/data/strings.tr${part}.js`, ...values((v) => plainTr(family(v))) })),
  ...["en", "ar", "ru"].map((lng) => ({ file: `src/data/strings.${lng}.js`, ...values(family) })),
  { file: "src/data/rm/strings.tr.js", ...values((v) => plainTr(family(v))) },
  ...["en", "ar", "ru"].map((lng) => ({ file: `src/data/rm/strings.${lng}.js`, ...values(family) })),
]

/** `find` en az bir kez eşleşmek zorunda; eşleşmezse sync durur. */
export const POST_PATCHES = [
  ...DICTIONARY_PATCHES,
  {
    file: "src/data/hrValues.js",
    find: /export const COMPANIES = \{[\s\S]*?\n\}\n/,
    // Üretim şirketlerinin adı seçili veri setinin sektörünü taşır: liste çalışırken ortak dünyadan okunur
    replace: () => `import { GROUP_COMPANIES } from "../../demo/fictional.mjs"\nexport const COMPANIES = GROUP_COMPANIES\n`,
  },
  {
    file: "src/data/changelog.js",
    find: /export const CHANGELOG = \[[\s\S]*?\n\]\n/,
    replace: () => `export const CHANGELOG = ${js(DEMO_CHANGELOG)}\n`,
  },
  {
    file: "src/data/changelogIndex.js",
    find: /export const CHANGELOG_INDEX = .*\n?/,
    replace: () =>
      `export const CHANGELOG_INDEX = ${JSON.stringify(
        DEMO_CHANGELOG.map(({ id, date, kind, audience, route, to, notify }) => ({
          id,
          date,
          kind,
          audience,
          ...(route ? { route } : {}),
          ...(to ? { to } : {}),
          ...(notify ? { notify } : {}),
        })),
      )}\n`,
  },
  {
    // Logo yazısı: 'a' harfi yerine 'o' (yol verisi, metin değişimi dokunmaz)
    file: "src/components/brand/tyroLogoPaths.js",
    find: /export const WORD =\s*"([^"]+)"/,
    replace: (_m, d) => `export const WORD =\n  "${tyroWord(d)}"`,
  },
  {
    // Demo: tyro Ticket raporu son 3 ayla açılır (ayın ilk günlerinde boş görünmesin, her kart dolsun).
    file: "src/features/tibotreport/lib/period.ts",
    find: /export function openingPreset\([\s\S]*?\n\}\n/,
    replace: () =>
      'export function openingPreset(_base: string, _today: number, _days: ArrayLike<number>): Preset {\n  return "m3"\n}\n',
  },
  {
    // demoAutoLoad: rapor düğme beklemeden yüklenir (veri tarayıcıda üretiliyor, birkaç saniye sürüyor).
    file: "src/features/tibotreport/TyroTibotPage.jsx",
    find: "  return (\n    <div className=\"relative flex min-h-0 flex-1 flex-col\">",
    replace: "  const idle = opened && !doc && !jobs && !problem\n  useEffect(() => {\n    if (idle) refresh()\n  }, [idle, refresh])\n  return (\n    <div className=\"relative flex min-h-0 flex-1 flex-col\">",
  },
  {
    file: "src/features/tibotreport/TyroTibotPage.jsx",
    find: 'import "@/lib/i18n/tibotReport"\n',
    replace: 'import "@/lib/i18n/tibotReport"\nimport { useEffect } from "react"\n',
  },
  {
    // Demo: rapordaki talep dış sisteme değil, Ticket sayfasına gider.
    file: "src/features/tibotreport/RequestList.jsx",
    find: /const URL = "https:[^"]+"/,
    replace: () => 'const URL = "/tibot#/requests/"',
  },
  {
    // Demo: "Ticket'ta aç" var olmayan bir adrese değil, Ticket sayfasına gider.
    file: "src/lib/tibot/tibotModel.ts",
    find: /const DESK = "https:[^"]+"/,
    replace: () => 'const DESK = "/tibot#"',
  },
  {
    // Demo: tyro Project'in planı hep sahte sunucudan; geliştirici örneği (tests/) alınmıyor.
    file: "src/features/rm/data/useRmData.js",
    find: /  if \(import\.meta\.env\.DEV && readDevAuthBypass\(\)\) \{[\s\S]*?\n  \}\n/,
    replace: "",
  },
  {
    // Demo: tyro Project ayrı uygulama (`/tyroproject/`); ana uygulamada bölüm kabuğu yok, `/rm` oraya geçer.
    file: "src/lib/sections.ts",
    find: /^ {2}\{ key: "rm", .*\},\n/m,
    replace: "",
  },
  // Demo: logonun sağında tyro uygulama menüsü (tyro ↔ forecast ↔ stock ↔ project ↔ sign ↔ trade), ortak marka paketinden.
  {
    file: "src/components/layout/Sidebar.jsx",
    find: '      <SidebarHeader>\n        <a\n',
    replace: '      <SidebarHeader className="flex-row items-center gap-0.5">\n        <a\n',
  },
  {
    file: "src/components/layout/Sidebar.jsx",
    find: '        </a>\n      </SidebarHeader>',
    replace:
      '        </a>\n        <span className="ml-auto pr-1 group-data-[collapsible=icon]:hidden">\n          <TyroAppSwitcher current={section ? (section.key === "rm" ? "project" : "ticket") : "tyro"} navigate={navigate} />\n        </span>\n        <span className="hidden group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:block">\n          <TyroAppSwitcher mark={26} current={section ? (section.key === "rm" ? "project" : "ticket") : "tyro"} navigate={navigate} />\n        </span>\n      </SidebarHeader>',
  },
  {
    // Uygulama adı kenar çubuğunda alt uygulamalarla aynı boyda (`BRAND_HEIGHT` = 18 px).
    file: "src/components/layout/Sidebar.jsx",
    find: '<BrandText suffix={section?.suffix} className="h-5" />',
    replace: '<BrandText suffix={section?.suffix} className="h-[18px]" />',
  },
  {
    file: "src/components/layout/Sidebar.jsx",
    find: 'import { BrandText } from "@/components/brand/BrandText"',
    replace: 'import { BrandText } from "@/components/brand/BrandText"\nimport { TyroAppSwitcher } from "@/tyro-brand/TyroAppSwitcher"',
  },
  // Kişi menüsünde tyro admin: kullanıcı, yetki, kayıt ve ayarlar. Ailedeki bütün kişi menülerinde aynı satır.
  {
    file: "src/components/layout/user-menu/UserMenuContent.jsx",
    find: 'import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"\n',
    replace: 'import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"\nimport UserSettings01Icon from "@hugeicons/core-free-icons/UserSettings01Icon"\nimport { adminLabel } from "@/tyro-brand/tyroApps"\nimport { openTyroApp } from "@/tyro-brand/tyroPassage"\n',
  },
  {
    file: "src/components/layout/user-menu/UserMenuContent.jsx",
    find: '          {t("user.profile")}\n        </DropdownMenuItem>\n',
    replace: '          {t("user.profile")}\n        </DropdownMenuItem>\n        <DropdownMenuItem className={ITEM} onClick={() => openTyroApp("admin")}>\n          <HugeiconsIcon icon={UserSettings01Icon} strokeWidth={1.8} />\n          {adminLabel()}\n        </DropdownMenuItem>\n',
  },
  // Aramada tyro uygulamaları: adla da işle de bulunur ("imza", "gemi"), yanında uygulamanın canlı çizimi
  // (demo/overlay › spotlight/spotlightApps.js ve vitrin/Vitrin.jsx › VitrinTek).
  {
    file: "src/components/common/spotlight/useSpotlightGroups.js",
    find: "    return { pages, admin, deep, today, external, actions }",
    replace: "    return { pages, admin, deep, today, external, actions, apps: spotlightApps() }",
  },
  {
    file: "src/components/common/spotlight/useSpotlightGroups.js",
    find: 'import { recentItems } from "./spotlightRecent"',
    replace: 'import { spotlightApps } from "./spotlightApps"\nimport { recentItems } from "./spotlightRecent"',
  },
  {
    file: "src/components/common/spotlight/useSpotlightGroups.js",
    find: '      out.push({ id: "actions", items: catalog.actions })\n',
    replace: '      out.push({ id: "apps", items: catalog.apps })\n      out.push({ id: "actions", items: catalog.actions })\n',
  },
  {
    file: "src/components/common/spotlight/useSpotlightGroups.js",
    find: '    if (on("people") && dir.status === STATUS.ready && q.length >= PEOPLE_MIN) {',
    replace:
      '    const apps = scope === "all" ? topScored(catalog.apps, (it) => itemScore(it.label, it.keys, q), 3) : []\n    if (apps.length) out.push({ id: "apps", items: apps })\n    if (on("people") && dir.status === STATUS.ready && q.length >= PEOPLE_MIN) {',
  },
  {
    file: "src/components/common/spotlight/Spotlight.jsx",
    find: '      case "external":\n        window.open(item.href, "_blank", "noopener,noreferrer")\n        return close()\n',
    replace:
      '      case "app":\n        close()\n        return openAppUrl(item.path)\n      case "external":\n        window.open(item.href, "_blank", "noopener,noreferrer")\n        return close()\n',
  },
  {
    file: "src/components/common/spotlight/Spotlight.jsx",
    find: 'import { SCOPES, useSpotlightGroups } from "./useSpotlightGroups"',
    replace: 'import { openAppUrl } from "@/lib/appLink"\nimport { SCOPES, useSpotlightGroups } from "./useSpotlightGroups"',
  },
  {
    file: "src/components/common/spotlight/SpotlightRow.jsx",
    find: '            item.label\n          ) : (',
    replace:
      '            item.label\n          ) : item.kind === "app" ? (\n            <TyroBrandWord product={item.word} height={14} fixed={false} className="my-0.5 !h-3.5 !w-auto" />\n          ) : (',
  },
  {
    file: "src/components/common/spotlight/SpotlightRow.jsx",
    find: 'import { SpotlightMark } from "./SpotlightMark"',
    replace: 'import { TyroBrandWord } from "@/tyro-brand/TyroBrand"\nimport { SpotlightMark } from "./SpotlightMark"',
  },
  {
    file: "src/components/common/spotlight/SpotlightRow.jsx",
    find: '  const icon =\n    item.kind === "office"',
    replace:
      '  if (item.kind === "app")\n    return (\n      <span\n        aria-hidden="true"\n        className={cn(TILE, "text-[var(--tl)] dark:text-[var(--td)]")}\n        style={{ "--tl": item.tone, "--td": item.toneDark, background: "color-mix(in oklab, currentColor 12%, transparent)" }}\n      >\n        <HugeiconsIcon icon={item.icon} className="size-4" strokeWidth={1.9} />\n      </span>\n    )\n  const icon =\n    item.kind === "office"',
  },
  {
    file: "src/components/common/spotlight/SpotlightRow.jsx",
    find: '    case "external":\n      return item.sub',
    replace: '    case "app":\n    case "external":\n      return item.sub',
  },
  {
    file: "src/components/common/spotlight/SpotlightPreview.jsx",
    find: '    case "ask":\n',
    replace:
      '    case "app":\n      return (\n        <Suspense fallback={null}>\n          <VitrinTek key={item.id} id={item.id} onOpen={close} />\n        </Suspense>\n      )\n    case "ask":\n',
  },
  {
    file: "src/components/common/spotlight/SpotlightPreview.jsx",
    find: 'import { useMemo } from "react"',
    replace: 'import { lazy, Suspense, useMemo } from "react"',
  },
  {
    file: "src/components/common/spotlight/SpotlightPreview.jsx",
    find: 'const BUTTON =',
    replace:
      'const VitrinTek = lazy(() => import("@/features/dashboard/vitrin/Vitrin").then((m) => ({ default: m.VitrinTek })))\n\nconst BUTTON =',
  },
  // İETT widget'ı kaynakta bir sunucu fonksiyonuna (`api/iett`) dayanıyor; demoda yok, katalogda sunulmaz.
  {
    file: "src/features/widgets/lib/catalogGroups.ts",
    find: ', "outcomes", "tyro-iett"]',
    replace: ', "outcomes"]',
  },
  // Uygulama adı "tyro ai": başlık kırıntısının kökü ve marka dizeleri (ad kodlarda "tyroAI" ya da "tyro" yazıyordu).
  {
    file: "src/components/layout/Header.jsx",
    find: /(hover:opacity-80"\s*>\s*)tyro(\s*<\/a>)/,
    replace: (_m, a, b) => `${a}tyro ai${b}`,
  },
  ...["tr", "en", "ar", "ru"].flatMap((lng) => [
    { file: `src/data/strings.${lng}.js`, find: /"brand\.name": "[^"]*"/, replace: '"brand.name": "tyro ai"' },
    { file: `src/data/strings.${lng}.js`, find: /"brand\.fullName": "[^"]*"/, replace: '"brand.fullName": "tyro ai · TYRO Tech"' },
  ]),
  // Avans akışının "gidilecek yer" listesi ERP'nin gerçek lokasyon listesi: küçük yerleşimler (Bandırma, Çorum, Giresun,
  // Merzifon) şirketin gerçek yerleşkelerini ele verir. Dünya saati listesinden zaten çıkarılmıştı; burada da çıkar.
  {
    file: "src/lib/advanceLocations.js",
    find: /^ {2}"(?:BANDIRMA|ÇORUM|GİRESUN|MERZİFON)",\n/gm,
    replace: "",
  },
  {
    file: "src/features/myspace/flows/advance/lib/cityPhotos.js",
    find: /^ {2}(?:BANDIRMA|ÇORUM|GİRESUN|MERZİFON): \{[^\n]*\},\n/gm,
    replace: "",
  },
  {
    file: "src/features/myspace/flows/advance/lib/turkeyMap.ts",
    find: /^ {2}(?:BANDIRMA|ÇORUM|GİRESUN|MERZİFON): \[[^\n]*\],\n/gm,
    replace: "",
  },
  {
    // Dünya saati koordinatları: katalogdan çıkarılan şehirlerin satırları da gider.
    file: "src/data/cityGeo.js",
    find: /^ {2}(?:corum|bandirma|giresun|karacabey|mus|tekirdag|"buffalo-mo"|basra): \[[^\n]*\],\n/gm,
    replace: "",
  },
  {
    file: "public/tyro-advance/credits.txt",
    find: /^[^\n]*\((?:bandirma|corum|giresun|merzifon)\.webp\)\n(?: {2}[^\n]*\n)*\n?/gm,
    replace: "",
  },
  // "Sahneyi düzenle" (seçici düzeninde): gri hap yerine zeminsiz, düz palet renkli yazı (sekmeler düzenindeki gibi); üzerine
  // gelince zemin çıkmaz, yazı biraz silikleşir.
  {
    file: "src/features/myspace/scenes/sceneStrip.css",
    find: '.scn[data-strip="tabs"] .scn-edit:not([data-editing]) {\n  background: transparent;\n  color: var(--brand-text);\n}',
    replace:
      '.scn[data-strip="tabs"] .scn-edit:not([data-editing]),\n.scn[data-strip="picker"] .scn-edit:not([data-editing]) {\n  background: transparent;\n  color: var(--brand-text);\n}',
  },
  {
    file: "src/features/myspace/scenes/sceneStrip.css",
    find: '  .scn[data-strip="tabs"] .scn-edit:not([data-editing]):hover {\n    background: color-mix(in oklab, var(--foreground) 6%, transparent);\n  }',
    replace:
      '  .scn[data-strip="tabs"] .scn-edit:not([data-editing]):hover {\n    background: color-mix(in oklab, var(--foreground) 6%, transparent);\n  }\n  .scn[data-strip="picker"] .scn-edit:not([data-editing]):hover {\n    background: transparent;\n    opacity: 0.75;\n  }',
  },

  // Giriş sayfası (yalnız orada): marka satırı altında "powered by TYRO Tech"; alt bilgi yalnız telif.
  ...["tr", "en", "ar", "ru"].flatMap((lng) => [
    {
      file: `src/data/strings.${lng}.js`,
      find: /"login\.subBrand": "[^"]*"/,
      replace: '"login.subBrand": "powered by TYRO Tech"',
    },
    {
      file: `src/data/strings.${lng}.js`,
      find: '"login.copyright": "© {year} Powered by TYRO Tech Business Solutions · tyroAI"',
      replace: '"login.copyright": "© {year} TYRO Tech"',
    },
  ]),
  {
    file: "src/data/worldCities.js",
    find: /export const OFFICE_CITIES = \[[\s\S]*?\n\]\n/,
    replace: () => OFFICE_CITIES_JS,
  },
  {
    file: "src/data/worldCities.js",
    find: /^ {2}\["(?:corum|bandirma|giresun|karacabey|mus|tekirdag|buffalo-mo|basra)",.*\n/gm,
    replace: "",
  },
  // AI Çözümler: kart ızgarası yerine vitrin (`demo/overlay/src/features/dashboard/vitrin`). Çizimi olmayan ya da kilitli
  // uygulama varsa kaynağın kartlarıyla devam eder.
  {
    file: "src/features/dashboard/LauncherCatalog.jsx",
    find: /\{shownAiApps\.length > 0 && \(\n(\s*)<Section title=\{t\("launcher\.aiApps\.title"\)\}/,
    replace: (_m, ws) =>
      `{vitrin && (\n${ws}<Vitrin\n${ws}  title={t("launcher.aiApps.title")}\n${ws}  apps={shownAiApps}\n${ws}  isFavorite={(app) => isFavorite("aiApp", app)}\n${ws}  onToggleFavorite={(app) => toggle("aiApp", app)}\n${ws}/>\n        )}\n\n        {shownAiApps.length > 0 && !vitrin && (\n${ws}<Section title={t("launcher.aiApps.title")}`,
  },
  {
    file: "src/features/dashboard/LauncherCatalog.jsx",
    find: "  const nothingShown = ",
    replace:
      "  const vitrin = shownAiApps.length > 0 && shownAiApps.every((a) => vitrindeVar(a) && !lock.isLocked(a.name))\n  const nothingShown = ",
  },
  {
    file: "src/features/dashboard/LauncherCatalog.jsx",
    find: 'import { LauncherSection as Section } from "./LauncherSection"\n',
    replace:
      'import { LauncherSection as Section } from "./LauncherSection"\nimport { Vitrin, vitrindeVar } from "./vitrin/Vitrin"\n',
  },
  // Bildirim: alt uygulamalarla aynı hap (overlay `DataRefreshToast.jsx` + `styles/toasts.css`). Geniş ekranda üst ortada,
  // telefonda alt çubuğun üstünde.
  {
    file: "src/lib/refreshToast.jsx",
    find: 'const OPTS = { position: "bottom-right", unstyled: true, duration: Infinity }',
    replace:
      'const dar = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767.98px)").matches\nconst OPTS = {\n  get position() {\n    return dar() ? "bottom-center" : "top-center"\n  },\n  unstyled: true,\n  duration: Infinity,\n}',
  },
  {
    file: "src/AuthGate.jsx",
    find: '<Toaster richColors position="bottom-right" />',
    replace: '<Toaster richColors position="top-center" />',
  },
  // Açılıştaki otomatik yanıt teklifi: kısa iki parça; 20 yerine 9 saniye durur (teklif zilde ve Denetim Merkezi'nde de var).
  {
    file: "src/components/layout/control/OofWatch.jsx",
    find: /t\("control\.oof\.askTitle", (\{[^}]*\})\),\n(\s*)\{\n(\s*)duration: 20_000,/,
    replace: (_m, arg, a, b) => `t("control.oof.askShort", ${arg}),\n${a}{\n${b}description: t("control.oof.askSub"),\n${b}duration: 9000,`,
  },
  // Yeni "tyro" yazı logosu: çağrı yerleri (bileşenler overlay'de; bkz. demo/new-logo.mjs).
  ...NEW_LOGO_PATCHES,
  // Ürün adının görünen yüzü: kartın üst satırı, sekme başlığı, talep raporunun adı (yetki anahtarı `tyroTicket` kalır).
  { file: "src/lib/agentName.js", find: 'export const AGENT_BRAND = "TYRO"', replace: 'export const AGENT_BRAND = "tyro"' },
  {
    file: "src/components/layout/Header.jsx",
    find: 'import { useIsMobile } from "@/hooks/use-mobile"\n',
    replace: 'import { useIsMobile } from "@/hooks/use-mobile"\nimport { usePageTitle } from "@/hooks/usePageTitle"\n',
  },
  {
    file: "src/components/layout/Header.jsx",
    find: '  const pageLabelKey = PAGE_LABEL_KEY[activeId] ?? "nav.myspace"\n',
    replace: '  const pageLabelKey = PAGE_LABEL_KEY[activeId] ?? "nav.myspace"\n  usePageTitle(t(pageLabelKey))\n',
  },
  ...[
    ["src/features/auth/LoginPage.jsx", "meet.pageTitle"],
    ["src/features/about/AboutPage.jsx", "about.title"],
    ["src/features/team/TeamPage.jsx", "team.title"],
  ].map(([file, key]) => ({ file, find: `document.title = \`\${t("${key}")} · TYRO\``, replace: `document.title = \`\${t("${key}")} · tyro ai\`` })),
  {
    file: "src/features/tibotreport/sections.js",
    find: 'export const APP = "tyroTicket"\n',
    replace: 'export const APP = "tyroTicket"\nexport const APP_NAME = "tyro Ticket"\n',
  },
  { file: "src/features/tibotreport/Report.jsx", find: 'import { APP, TAB_NAMES } from "./sections"', replace: 'import { APP_NAME, TAB_NAMES } from "./sections"' },
  { file: "src/features/tibotreport/Report.jsx", find: "document.title = `${title} · ${APP}`", replace: "document.title = `${title} · ${APP_NAME}`" },
  { file: "src/features/tibotreport/Report.jsx", find: '<span className="trp-app">{APP}</span>', replace: '<span className="trp-app">{APP_NAME}</span>' },
  { file: "src/features/tibotreport/TyroTibotPage.jsx", find: 'import { APP } from "./sections"', replace: 'import { APP_NAME } from "./sections"' },
  { file: "src/features/tibotreport/TyroTibotPage.jsx", find: "title={APP} />", replace: "title={APP_NAME} />" },
  { file: "src/features/tibotreport/Present.jsx", find: 'import { APP } from "./sections"', replace: 'import { APP_NAME } from "./sections"' },
  { file: "src/features/tibotreport/Present.jsx", find: "name={`${APP} ${scope[0]}`}", replace: "name={`${APP_NAME} ${scope[0]}`}" },
  ...[
    ["src/features/profile/orbStudio/StudioPlacements.jsx", /(>\s*)tyroTrade(?=\s*(?:<|&nbsp;))/g, "$1tyro Trade"],
    ["src/features/rm/present/PresentMode.jsx", /(\n\s*)tyroProject(?= · )/, "$1tyro Project"],
    ["src/features/rm/present/deckA.jsx", /(\n\s*)tyroProject(?=\n)/, "$1tyro Project"],
    ["src/features/rm/shell/RmHead.jsx", />tyroProject</, ">tyro Project<"],
  ].map(([file, find, replace]) => ({ file, find, replace })),
  // Yenilikler: aile kaydının altında uygulamaların çizimleri (AI Çözümler vitrininin küçük şeridi).
  {
    file: "src/features/changelog/EntryRow.jsx",
    find: 'import { KindLabel } from "./KindBadge"\n',
    replace: 'import { KindLabel } from "./KindBadge"\nimport { VitrinSerit } from "@/features/dashboard/vitrin/Vitrin"\n',
  },
  {
    file: "src/features/changelog/EntryRow.jsx",
    find: "      {points.length > 0 && (\n        <ul\n",
    replace: "      {entry.apps && <VitrinSerit ids={entry.apps} />}\n      {points.length > 0 && (\n        <ul\n",
  },
  // Klavye odağının halkası (overlay `styles/focus.css`).
  {
    file: "src/index.css",
    find: '@import "./styles/feel.css";\n',
    replace: '@import "./styles/feel.css";\n@import "./styles/focus.css";\n',
  },
  // Tek tırnaklı üç hazır istek: yukarıdaki sözlük kuralı yalnız çift tırnağı dolaşır.
  { file: "src/data/strings.tr.js", find: "taslağı hazırla — Gönderen:", replace: "taslağı hazırla. Gönderen:" },
  { file: "src/data/strings.tr.js", find: /"\{name\}" — \{url\}/g, replace: '"{name}", {url}' },
  // Oturum demoda `demo-signed-in` ile tutulur: içerideki kişi için giriş sayfası değil uygulama ön yüklensin.
  {
    file: "src/lib/bootHint.js",
    find: 'if (/[?#&]code=/.test(window.location.href)) return "app"',
    replace:
      'if (/[?#&]code=/.test(window.location.href)) return "app"\n    if (window.localStorage.getItem("demo-signed-in") === "1") return "app"',
  },
  // Dokunulmayan ekran 25 saniyede dinlenmeye geçer (kaynakta bir dakika): sonsuz dönen canlandırmalar durur.
  {
    file: "src/lib/restMode.js",
    find: "export const IDLE_MS = 60_000",
    replace: "export const IDLE_MS = 25_000",
  },
  // Açılamadı / yükleniyor kutusunun koyu zemini uygulamanınkiyle aynı (lacivert değil).
  {
    file: "index.html",
    find: 'var bg = dark ? "#0a1628" : "#ffffff"\n          var ink = dark ? "#e8eef7" : "#16202e"\n          var muted = dark ? "#8fa3bd" : "#5b6b80"',
    replace: 'var bg = dark ? "#0a0a0a" : "#ffffff"\n          var ink = dark ? "#f4f4f6" : "#17151f"\n          var muted = dark ? "#a3a1ae" : "#6a6775"',
  },
  { file: "index.html", find: '(isDark() ? "#0a1628;color:#8fa3bd" : "#ffffff;color:#5b6b80")', replace: '(isDark() ? "#0a0a0a;color:#a3a1ae" : "#ffffff;color:#6a6775")' },
  {
    file: "index.html",
    find: '<meta name="theme-color" content="#0a1628" media="(prefers-color-scheme: dark)" />',
    replace: '<meta name="theme-color" content="#17151f" media="(prefers-color-scheme: dark)" />',
  },
  {
    file: "index.html",
    find: "tyro ai - TYRO Tech'in kurumsal AI platformu (demo). Tüm veriler kurgusaldır.",
    replace: "TYRO Tech'in yapay zekâ çalışma alanı: satış, tahmin, stok, bayi ve ticaret tek yerde. Kurgusal veriyle çalışan demo.",
  },
  // Fotoğrafı olmayan kişinin çizilmiş portresi (ortak dünya) "baş harf görseli" sayılıp atılmasın.
  {
    file: "src/lib/initialsPhoto.js",
    find: "  return (await looksLikeInitials(dataUrl)) ? null : dataUrl\n",
    replace: '  return blob.type !== "image/svg+xml" && (await looksLikeInitials(dataUrl)) ? null : dataUrl\n',
  },
  // Hakkımızda ve Ekibimiz: ürün kutusunun adı; degrade yazılar koyuda açık leylağa döner (obsidyen
  // paletinin dolgu geçişi orada zeminle aynı koyulukta).
  {
    file: "src/features/about/AboutGlance.jsx",
    find: '{ id: "tyro", name: "TYRO", role: t("about.role.product") }',
    replace: '{ id: "product", name: "tyro ai", role: t("about.role.product") }',
  },
  {
    file: "src/features/about/AboutCompany.jsx",
    find: '<dd className="bg-gradient-to-r from-brand-from via-brand-via to-brand-to bg-clip-text',
    replace: '<dd className="bg-gradient-to-r from-brand-from via-brand-via to-brand-to dark:from-white dark:via-[#ded3ff] dark:to-[#b79cff] bg-clip-text',
  },
  {
    file: "src/features/team/TeamCard.jsx",
    find: '<p className="mt-0.5 bg-gradient-to-r from-brand-from via-brand-via to-brand-to bg-clip-text',
    replace: '<p className="mt-0.5 bg-gradient-to-r from-brand-from via-brand-via to-brand-to dark:from-white dark:via-[#ded3ff] dark:to-[#b79cff] bg-clip-text',
  },
  // Selamlamada ünlem yok (aile dili).
  {
    file: "src/features/myspace/welcome/WelcomeCardLines.jsx",
    find: /(`\$\{story\.heading\})!`|(\{hello\[1\]\})!|(\{firstName\})!/g,
    replace: (_m, a, b, c) => (a ? `${a}\`` : (b ?? c)),
  },
  {
    file: "src/features/myspace/welcome/WelcomeCard.jsx",
    find: /(`\$\{story\.heading\})!`|(\{story\.hello\[1\]\})!|(\{firstName\})!/g,
    replace: (_m, a, b, c) => (a ? `${a}\`` : (b ?? c)),
  },
  // Hafta sonu: demoda toplantılar hep bugüne yazılır (demo/time.js), gün de hep iş günü gibi anlatılır. Takvim, izin ve
  // plan ızgarası gerçek günleri göstermeye devam eder.
  {
    file: "src/features/myspace/kadran/lib/dayModel.ts",
    find: /  const wd = day\.getDay\(\)\n(  return \{ items, tyro, work: \{ \.\.\.WORK \}, night: NIGHT, )weekend: wd === 0 \|\| wd === 6 \}/,
    replace: (_m, a) => `${a}weekend: false }`,
  },
  { file: "src/features/myspace/lib/orbSuggest.js", find: "  const weekend = isWeekend(date)\n", replace: "  const weekend = false\n" },
  { file: "src/features/myspace/lib/orbSuggest.js", find: 'import { isWeekend } from "@/lib/brief"\n', replace: "" },
  { file: "src/features/myspace/hello/useHelloChat.js", find: "weekend: now.getDay() === 0 || now.getDay() === 6,", replace: "weekend: false," },
  {
    file: "src/features/myspace/hello/useWelcomeOffer.js",
    find: /    const weekday = now\.getDay\(\)\n([\s\S]{0,80}?)weekend: weekday === 0 \|\| weekday === 6,/,
    replace: (_m, a) => `${a}weekend: false,`,
  },
  // Radyo logoları demoda yok (EXCLUDE): dosya hiç istenmez, sahne doğrudan kendi görseline düşer.
  { file: "src/lib/radio.js", find: "favicon: own || https(raw.favicon),", replace: 'favicon: own ? "" : https(raw.favicon),' },
  // Toplantı ritmi: bugün cumartesi de olsa iş günüdür, toplantıları "mesai dışı" sayılmaz, boşluğu odağa yazılır.
  {
    file: "src/features/myspace/lib/weekStats.js",
    find: "const wkend = isWeekend(e.start)\n",
    replace: "const wkend = isWeekend(e.start) && e.start.toDateString() !== today.toDateString()\n",
  },
  {
    file: "src/features/myspace/lib/weekStats.js",
    find: "if (isWeekend(d)) continue\n",
    replace: "if (isWeekend(d) && d.toDateString() !== today.toDateString()) continue\n",
  },
  // Ofis listesi kişinin şehrini tanısın (packages/tyro-world/src/offices.js).
  {
    file: "src/data/worldCities.js",
    find: '  ["gaziantep", "Europe/Istanbul", "TR", "Gaziantep"],\n',
    replace:
      '  ["gaziantep", "Europe/Istanbul", "TR", "Gaziantep"],\n' +
      [["kocaeli", "Kocaeli"], ["kayseri", "Kayseri"], ["duzce", "Duzce", "Düzce"], ["manisa", "Manisa"], ["bursa", "Bursa"], ["antalya", "Antalya"], ["samsun", "Samsun"], ["adana", "Adana"]]
        .map(([id, en, tr]) => `  ["${id}", "Europe/Istanbul", "TR", "${en}"${tr ? `, "${tr}"` : ""}],\n`)
        .join(""),
  },
]

/** Tamamen üretilen dosyalar (dönüştürülmüş kaynağın üstüne yazılır). */
export const GENERATED_FILES = {
  "src/data/companyShortNames.js": () =>
    `/** Şirket kısa adları (kurgusal grup): kod → [ekranda yazılan ad, ERP'deki tam ünvan]. Veri setine göre ortak dünyadan okunur. */\nimport { GROUP_SHORT_NAMES } from "../../demo/fictional.mjs"\nexport const COMPANY_SHORT_NAMES = GROUP_SHORT_NAMES\n`,
}
