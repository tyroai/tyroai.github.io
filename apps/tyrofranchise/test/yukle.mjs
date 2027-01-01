// Uygulama kodunu Node'da çalıştırır (takma adlar Vite ayarından): node test/kurallar.mjs
import { createServer } from "vite"
import { fileURLToPath } from "node:url"
import { SHARED } from "../../../demo/apps/viteApp.mjs"
if (process.env.BUGUN) { // başka bir günde açılmış gibi: BUGUN=2027-07-31 node test/kurallar.mjs
  const Real = Date, base = new Real(`${process.env.BUGUN}T12:00:00`).getTime()
  globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(base) } static now() { return base } }
}
const root = fileURLToPath(new URL("..", import.meta.url))
export async function open() {
  const s = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: "/tmp/.tyro-fr-test", resolve: { alias: [{ find: /^@\//, replacement: `${root}src/` }, ...SHARED] } })
  return { load: (p) => s.ssrLoadModule(p), close: () => s.close() }
}
