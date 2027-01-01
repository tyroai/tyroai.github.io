// Ana uygulamanın paketleri. Kaynak her simgeyi ve küçük modülü ayrı dosyaya bölüyordu: ilk ekran 600'den çok
// istek istiyordu. Burada açılış birkaç pakete toplanır; öteki sayfalar yine açıldıkça iner.
//
// Kümeler sırayla dolar ve her küme, kendinden öncekilerde olmayanı alır. Bir kümenin bütün bağımlılıkları ya
// kendinde ya da öncekilerdedir; paketler birbirine yalnız geriye doğru bağlanır, yükleme sırası hiç dönmez.
import { fileURLToPath } from "node:url"

const at = (p) => fileURLToPath(new URL(p, import.meta.url))
const src = (p) => at(`../../src/${p}`)

const ENTRY = at("../entry.jsx")
const LOGIN = [src("features/auth/LoginPage.jsx"), src("components/brand/mascot/MascotOrb.jsx")]
const SHELL = [src("App.jsx")]
const HOME = [
  "features/myspace/MySpacePage.jsx",
  "features/myspace/kadran/KadranHome.jsx",
  "features/myspace/kadran/KadranCard.jsx",
  "features/myspace/orb/OrbScene.jsx",
  "features/myspace/shelf/BoardCommand.jsx",
  "components/layout/notch/NotchKadranSkin.jsx",
  "components/layout/notch/NotchWidgetSlot.jsx",
  "components/layout/headerWidgets/HeaderWidgets.jsx",
  "features/widgets/sticky/StickyTrayFace.jsx",
  "features/widgets/radio/disc/DiscTile.jsx",
  "hooks/useWeather.js",
  "lib/hrService.ts",
  "lib/sessionTracker.ts",
  "lib/leaveRecords.js",
  "lib/tibot/tibotApi.ts",
  "data/changelogMeta.js",
].map(src)
const TOOLS = [
  "components/layout/control/ControlCenter.jsx",
  "components/common/bell/BellCenter.jsx",
  "components/common/spotlight/Spotlight.jsx",
  "features/changelog/WhatsNewDialog.jsx",
].map(src)

const PUBLIC = [src("features/about/AboutPage.jsx"), src("features/team/TeamPage.jsx"), src("components/common/update/UpdateCard.jsx")]
const MAIN = src("main.jsx")

/** Durağan içe aktarmaların kapanışı. */
function closure(roots, info) {
  const seen = new Set()
  const queue = [...roots]
  while (queue.length) {
    const id = queue.pop()
    if (seen.has(id)) continue
    const m = info(id)
    if (!m) continue
    seen.add(id)
    queue.push(...(m.importedIds ?? []))
  }
  return seen
}

/** Uygulamanın bütün tembel girişleri (sayfalar, pencereler). */
function lazyEntries(info) {
  const seen = new Set()
  const lazy = new Set()
  const queue = [ENTRY]
  while (queue.length) {
    const id = queue.pop()
    if (seen.has(id)) continue
    const m = info(id)
    if (!m) continue
    seen.add(id)
    queue.push(...(m.importedIds ?? []), ...(m.dynamicallyImportedIds ?? []))
    for (const d of m.dynamicallyImportedIds ?? []) if (!/node_modules/.test(d)) lazy.add(d)
  }
  return lazy
}

let plan = null
function planOf(info) {
  if (plan) return plan
  const ours = [MAIN, ...LOGIN, ...PUBLIC, ...SHELL, ...HOME, ...TOOLS]
  for (const id of [ENTRY, ...ours]) if (!info(id)) throw new Error(`bundles: açılış modülü bulunamadı: ${id}`)
  const entry = closure([ENTRY], info)
  // Giriş dosyası üst düzeyde bekler (`await`): başka bir paketle aynı dosyada olursa iki taraf birbirini bekler.
  entry.delete(ENTRY)
  // Öteki sayfa ve pencerelerin her birinin kapanışı: bir modülü kaç tanesi istiyor?
  const uses = new Map()
  for (const id of lazyEntries(info)) {
    if (ours.includes(id)) continue
    for (const m of closure([id], info)) uses.set(m, (uses.get(m) ?? 0) + 1)
  }
  const shell = closure(SHELL, info)
  const home = closure(HOME, info)
  const tools = closure(TOOLS, info)
  const outside = closure([...LOGIN, ...PUBLIC], info)
  const both = new Set([...home, ...tools])
  const only = (set, keep) => new Set([...set].filter(keep))
  plan = [
    ["giris", entry],
    ["cekirdek", closure([MAIN], info)],
    // Giriş, Hakkımızda ve Ekibimiz'in içerideki ekranlarla paylaştığı
    ["ortak", only(outside, (id) => shell.has(id) || both.has(id) || uses.has(id))],
    ["kabuk", shell],
    // Ana sayfa ve araçların öteki sayfalarla paylaştığı: onları açan, ana sayfanın kendi kodunu indirmesin
    ["paylasilan", only(both, (id) => uses.has(id))],
    ["ev", home],
    ["araclar", tools],
    ["oturum", closure(LOGIN, info)],
  ]
  return plan
}

const ICON = /core-free-icons[\\/]dist[\\/]esm[\\/]\w+Icon\.js$/

const setOf = (id, ctx) => (id === ENTRY ? undefined : planOf((x) => ctx.getModuleInfo(x)).find(([, set]) => set.has(id))?.[0])

export const bundles = {
  includeDependenciesRecursively: false,
  groups: [
    {
      priority: 2,
      name(id, ctx) {
        const set = setOf(id, ctx)
        if (!set) return null
        // Kütüphaneler ayrı dosyada (değişmez, önbellekte kalır); stiller sırası bozulmasın diye kümenin kendisinde.
        return /node_modules/.test(id) && !/\.css(\?|$)/.test(id) ? `${set}-kit` : set
      },
    },
    {
      // Öteki sayfaların ortak simgeleri: yaprak modüller, hangi sayfaların kullandığına göre birkaç pakette.
      priority: 1,
      name: (id, ctx) =>
        ICON.test(id) && !setOf(id, ctx) && ctx.getModuleInfo(id)?.importers.some((p) => !/[\\/]index\.js$/.test(p)) ? "simge" : null,
      entriesAware: true,
      entriesAwareMergeThreshold: 14000,
    },
  ],
}

/** Derlemeler arasında (izleme kipi) küme planı tazelenir. */
export const freshBundles = () => ({
  name: "tyro-bundles",
  buildStart() {
    plan = null
  },
})
