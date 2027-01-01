// Uygulama kodunu Node'da çalıştırır (takma adlar Vite ayarından): node test/kurallar.mjs
import { createServer } from "vite"
import { fileURLToPath } from "node:url"
import { SHARED } from "../../../demo/apps/viteApp.mjs"
if (process.env.BUGUN) { // başka bir günde açılmış gibi: BUGUN=2027-07-31 node test/kurallar.mjs
  const Real = Date, base = new Real(`${process.env.BUGUN}T12:00:00`).getTime()
  globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(base) } static now() { return base } }
}
// Panel her zaman tarayıcıda yaşar: depo, pencere ve olay taklit edilir, böylece ortak deftere yazdığı da denenir. SETI=tarim ile başka set
const kept = new Map(process.env.SETI ? [["demo-dataset", process.env.SETI]] : [])
const shelf = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), key: (i) => [...kept.keys()][i], get length() { return kept.size } }
const ear = new EventTarget()
globalThis.localStorage = new Proxy(shelf, { ownKeys: () => [...kept.keys()], getOwnPropertyDescriptor: (_, k) => (kept.has(k) ? { enumerable: true, configurable: true, value: kept.get(k) } : undefined) })
globalThis.sessionStorage = shelf
for (const k of ["addEventListener", "removeEventListener", "dispatchEvent"]) globalThis[k] = ear[k].bind(ear)
globalThis.location = { search: "", hash: "", pathname: "/tyroadmin/" }
globalThis.window = globalThis
const root = fileURLToPath(new URL("..", import.meta.url))
export async function open() {
  const s = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: "/tmp/.tyro-ad-test", resolve: { alias: [{ find: /^@\//, replacement: `${root}src/` }, ...SHARED] } })
  return { load: (p) => s.ssrLoadModule(p), close: () => s.close() }
}
