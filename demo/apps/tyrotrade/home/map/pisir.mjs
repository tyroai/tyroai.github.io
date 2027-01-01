// Haritanın yüzeyini ve taşıt resimlerini üretir (map/yer/). Kıyı, model ya da renk değişince bir kez çalıştırılır:
// PLAYWRIGHT=<playwright klasörü> KIYI=<ne_10m_land.geojson> node demo/apps/tyrotrade/home/map/pisir.mjs [dunya avrupa asya afrika amerika kot su resim]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { createServer } from "vite"
const root = fileURLToPath(new URL(".", import.meta.url)), out = join(root, "yer"), only = process.argv.slice(2), want = (k) => !only.length || only.includes(k); mkdirSync(out, { recursive: true })
const my = (lat) => (-1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * (Math.PI / 180)))) / (Math.PI / 180), R = (v) => Math.round(v * 1000) / 1000
/** Alanlar: [batı, doğu, kuzey, güney] (enlem). dunya bütün levha, ötekiler yaklaşınca inen ayrıntı */
const AREAS = { dunya: [-192, 205, 85.5, -77], avrupa: [-52, 78, 74, 12], asya: [22, 172, 66, -36], afrika: [-74, 106, 62, -58], amerika: [-156, 48, 72, -50] }
const g = JSON.parse(readFileSync(process.env.KIYI)), land = g.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates)).filter((p) => p[0].some(([, y]) => y > -60)).map((p) => p.map((r) => r.map(([x, y]) => [R(x), R(my(Math.max(-84, Math.min(85, y))))])))
const pw = (await import(pathToFileURL(join(process.env.PLAYWRIGHT, "index.js")))).default
const html = '<!doctype html><script type="module">import * as P from "/pisir.js"; window.P = P; await P.start(await (await fetch("/kiyi")).json()); window.hazir = 1</script>'
const srv = await createServer({ root, configFile: false, logLevel: "error", server: { port: 5199, hmr: false, fs: { strict: false } }, optimizeDeps: { include: ["three"] }, cacheDir: join(root, "../../../../../node_modules/.vite-pisir"), plugins: [{ name: "pisir", configureServer(s) { s.middlewares.use((q, r, next) => (q.url === "/kiyi" ? (r.setHeader("content-type", "application/json"), r.end(JSON.stringify(land))) : q.url === "/" ? (r.setHeader("content-type", "text/html"), r.end(html)) : next())) } }] })
await srv.listen()
const b = await pw.chromium.launch({ args: ["--use-gl=angle", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = await b.newPage(); p.on("pageerror", (e) => console.log("HATA", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 600)))
await p.goto("http://localhost:5199/"); await p.waitForFunction(() => window.hazir, null, { timeout: 60000 })
const save = (name, url) => { const d = Buffer.from(url.split(",")[1], "base64"); writeFileSync(join(out, name), d); console.log(name, Math.round(d.length / 1024), "KB") }
for (const [k, [w, e, n, s]] of Object.entries(AREAS)) if (want(k)) { const r = await p.evaluate(([a, W, small]) => window.P.ground(a, W, 0.84, small), [[w, e, my(n), my(s)], 4096, k === "dunya" ? 2048 : 0]); save(`${k}.webp`, r.url); if (r.small) save(`${k}-k.webp`, r.small) }
if (want("kot")) { const r = await p.evaluate(() => window.P.heights()); writeFileSync(join(out, "kot.json"), JSON.stringify({ alan: Object.fromEntries(Object.entries(AREAS).map(([k, [w, e, n, s]]) => [k, [w, e, R(my(n)), R(my(s))]])), ...r })); console.log("kot.json") }
if (want("su")) save("su.webp", await p.evaluate(() => window.P.waves()))
if (want("resim")) for (const [k, url] of Object.entries(await p.evaluate(() => window.P.portraits()))) save(`${k}.webp`, url)
await b.close(); await srv.close(); process.exit(0)
