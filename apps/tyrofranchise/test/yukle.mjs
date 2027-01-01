// Uygulama kodunu Node'da çalıştırır (takma adlar Vite ayarından): node test/kurallar.mjs
import { createServer } from "vite"
import { fileURLToPath } from "node:url"
import { SHARED } from "../../../demo/apps/viteApp.mjs"
if (process.env.BUGUN) { // başka bir günde açılmış gibi: BUGUN=2027-07-31 node test/kurallar.mjs
  const Real = Date, base = new Real(`${process.env.BUGUN}T12:00:00`).getTime()
  globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(base) } static now() { return base } }
}
if (process.env.SETI) { // başka bir veri setiyle: SETI=tarim node test/kurallar.mjs
  const kept = new Map([["demo-dataset", process.env.SETI]])
  globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) }
  globalThis.window = { localStorage: globalThis.localStorage, location: { search: "", hash: "" }, addEventListener() {}, removeEventListener() {} }
}
const root = fileURLToPath(new URL("..", import.meta.url))
export async function open() {
  const s = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: "/tmp/.tyro-fr-test", resolve: { alias: [{ find: /^@\//, replacement: `${root}src/` }, ...SHARED] } })
  return { load: (p) => s.ssrLoadModule(p), close: () => s.close() }
}
