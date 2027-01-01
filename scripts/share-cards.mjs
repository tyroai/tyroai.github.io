// Paylaşım kartları (1200×630) ve ana ekran simgeleri (180×180): yayın derlemesinin gerçek ekranlarından üretilir.
// Kullanım: PLAYWRIGHT=<playwright klasörü> node scripts/share-cards.mjs <derlemenin adresi> [uygulama…]
import { mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), BRAND = join(ROOT, "demo/apps/_shared/overlay/src/tyro-brand")
const { tyroBrandSvg } = await import(pathToFileURL(join(BRAND, "brandSvg.js"))), { PRODUCT_COLORS, PRODUCT_COLOR } = await import(pathToFileURL(join(BRAND, "productColors.js")))
const { orbIcon } = await import(pathToFileURL(join(ROOT, "demo/apps/facePlugin.mjs")))
const pw = (await import(pathToFileURL(join(process.env.PLAYWRIGHT, "index.js")))).default
const [base, ...only] = process.argv.slice(2), OUT = join(ROOT, "demo/overlay/public/share"); mkdirSync(OUT, { recursive: true })

const mix = (hex, to, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`
// İlk ekran ve açılışın oturması için beklenen süre (ana uygulamada karşılama bildirimi de kapanır)
const APPS = { ai: ["/myspace", 22000], forecast: ["/tyroforecast/", 5000], sign: ["/tyrosign/", 6500], project: ["/tyroproject/", 6000], franchise: ["/tyrofranchise/", 7500], trade: ["/tyrotrade/dashboard", 7000], stock: ["/tyrostock/", 7000] }

const card = (id, color, shot) => `<!doctype html><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;position:relative;background:#f6f5f8}
body::before{content:"";position:absolute;inset:0;background:radial-gradient(900px 620px at 88% -8%,${mix(color, "#ffffff", 0.52)},transparent 70%),radial-gradient(760px 520px at -6% 108%,${mix(color, "#ffffff", 0.74)},transparent 70%)}
.w{position:absolute;left:72px;top:62px}.s{position:absolute;left:72px;top:196px;width:1056px;border-radius:20px 20px 0 0;overflow:hidden;box-shadow:0 0 0 1px ${mix(color, "#000000", 0.35)}1f,0 3px 6px ${mix(color, "#000000", 0.6)}14,0 40px 90px -20px ${mix(color, "#000000", 0.55)}66}
.s img{display:block;width:100%}</style><div class="w">${tyroBrandSvg({ height: 78, product: id, color })}</div><div class="s"><img src="data:image/png;base64,${shot}"></div>`
const icon = (color) => `<!doctype html><style>*{margin:0}body{width:180px;height:180px;background:radial-gradient(150px 130px at 50% 104%,${mix(color, "#ffffff", 0.3)},transparent 78%),linear-gradient(#fff,${mix(color, "#ffffff", 0.84)});display:grid;place-items:center}div{width:116px;height:116px;filter:drop-shadow(0 9px 12px ${mix(color, "#000000", 0.45)}73)}</style><div>${orbIcon(color)}</div>`

const b = await pw.chromium.launch()
for (const [id, [path, wait]] of Object.entries(APPS)) {
  if (only.length && !only.includes(id)) continue
  const color = PRODUCT_COLORS[id] ?? PRODUCT_COLOR
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, colorScheme: "light", locale: "tr-TR" })
  await ctx.addInitScript(() => localStorage.setItem("demo-signed-in", "1"))
  const p = await ctx.newPage(); await p.goto(base + path); await p.waitForTimeout(wait); const shot = (await p.screenshot()).toString("base64"); await ctx.close()
  const q = await b.newPage({ viewport: { width: 1200, height: 630 } }); await q.setContent(card(id, color, shot)); await q.waitForTimeout(250)
  writeFileSync(join(OUT, `${id}.jpg`), await q.screenshot({ type: "jpeg", quality: 88 }))
  await q.setViewportSize({ width: 180, height: 180 }); await q.setContent(icon(color)); writeFileSync(join(OUT, `${id}-icon.png`), await q.screenshot()); await q.close(); console.log(id)
}
await b.close()
