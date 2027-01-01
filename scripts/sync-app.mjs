#!/usr/bin/env node
/**
 * Alt uygulamayı (ör. tyroforecast) kaynağından bu depoya uyarlar.
 *
 * - Kaynağa YAZMAZ: yalnız `git archive HEAD` ile commit'li hâli okur.
 * - Sıra: arşiv → dışlama → metin/yol dönüşümü (ana sync'in kuralları: marka, ad, e-posta, kimlik kodu)
 *   → overlay (`demo/apps/<kimlik>/overlay`) → `apps/<kimlik>/` yazılır → kaynağın eksik bağımlılıkları
 *   kök package.json'a eklenir → sızıntı denetimi.
 *
 *   npm run sync:app -- tyroforecast
 */
import { execFileSync, execSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, extname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { APPS } from "./apps.config.mjs"
import { DROP_DEPS, TEXT_EXT, transformPath, transformText } from "./sync.config.mjs"
import { cleanFile } from "./strip-comments.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const id = process.argv[2]
const app = APPS[id]
if (!app) {
  console.error(`Bilinmeyen uygulama: ${id ?? "(yok)"} · seçenekler: ${Object.keys(APPS).join(", ")}`)
  process.exit(1)
}
let priv = {}
try {
  priv = await import("./sync.private.mjs")
} catch {
  // Bakımcı dosyası yoksa kaynak yolu ortamdan gelir.
}
const SOURCE = process.env.APP_SOURCE || priv.APP_SOURCES?.[id]
if (!SOURCE || !existsSync(SOURCE)) {
  console.error(`${id}: kaynak klasör yok (${SOURCE ?? "tanımsız"})`)
  process.exit(1)
}

const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`
const git = (...args) => execFileSync("git", ["--no-optional-locks", "-C", SOURCE, ...args], { encoding: "utf8" }).trim()
const listFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)))

// Alt uygulamalara özel görünen ad kuralları (ana dönüşümden sonra): ürün adı "tyro Forecast" gibi küçük
// "tyro" ile (görünen her yerde "tyro"), şirket adı yalnız "TYRO Tech".
const APP_TEXT_RULES = [
  [/TYRO Tech Business Solutions/g, "TYRO Tech"],
  [/\bTYRO[ -](Forecast|Stock|Sign|Trade|Project)\b/g, "tyro $1"],
  [/\bTyro[ -](Forecast|Stock|Sign|Trade|Project)\b/g, "tyro $1"],
]
// Uygulamaya özel gerçek kayıt eşlemeleri (`sync.private.mjs`) önce, görünen ad kuralları sonra.
const appText = (t) => [...(priv.APP_NAME_RULES?.[id] ?? []), ...APP_TEXT_RULES, ...(app.textRules ?? [])].reduce((s, [re, to]) => s.replace(re, to), transformText(t))

const rev = git("rev-parse", "HEAD")
const committedAt = git("log", "-1", "--format=%cI")
console.log(`${id}: kaynak ${rev.slice(0, 8)} (${committedAt}) — yalnız commit'li hâl okunuyor`)

const tmpBase = join(ROOT, ".sync-tmp")
mkdirSync(tmpBase, { recursive: true })
const snap = mkdtempSync(join(tmpBase, `${id}-snap-`))
const out = mkdtempSync(join(tmpBase, `${id}-out-`))
const dest = join(ROOT, "apps", id)

try {
  const paths = app.archive.filter((p) => git("ls-tree", "--name-only", "HEAD", p))
  execSync(`git --no-optional-locks -C ${q(SOURCE)} archive --format=tar HEAD ${paths.map(q).join(" ")} | tar -x -C ${q(snap)}`, {
    stdio: "inherit",
    shell: "/bin/sh",
  })
  const srcPkg = JSON.parse(git("show", "HEAD:package.json"))

  for (const rel of listFiles(snap)) {
    if ((app.exclude ?? []).some((e) => rel === e || rel.startsWith(e + "/"))) rmSync(join(snap, rel), { force: true })
  }

  let nText = 0
  let nBin = 0
  for (const rel of listFiles(snap)) {
    const to = join(out, transformPath(rel))
    mkdirSync(dirname(to), { recursive: true })
    if (TEXT_EXT.has(extname(rel))) {
      writeFileSync(to, appText(readFileSync(join(snap, rel), "utf8")))
      nText++
    } else {
      cpSync(join(snap, rel), to)
      nBin++
    }
  }
  console.log(`Dönüştürüldü: ${nText} metin, ${nBin} ikili dosya`)

  if (app.stripComments) {
    let n = 0
    const skipped = []
    for (const rel of listFiles(out)) {
      if (!/\.(m?js|jsx|ts|tsx|css|html)$/.test(rel)) continue
      const f = join(out, rel)
      const text = readFileSync(f, "utf8")
      const clean = cleanFile(rel, text)
      if (clean == null) skipped.push(rel)
      else if (clean !== text) {
        writeFileSync(f, clean)
        n++
      }
    }
    if (skipped.length) throw new Error(`Yorumlar ayıklanamadı (dosya çözümlenemedi):\n  ${skipped.join("\n  ")}`)
    console.log(`Yorumlar ayıklandı: ${n} dosya`)
  }

  // Uygulamaya özel küçük yamalar (dönüşmüş metne): dosyanın tamamını overlay'de dondurmadan demo davranışı.
  // Çıpa bulunamazsa sync durur (kaynak değişmiş demektir).
  const misses = []
  for (const { file, find, replace } of app.patches ?? []) {
    const f = join(out, file)
    const text = existsSync(f) ? readFileSync(f, "utf8") : null
    const hit = text != null && (typeof find === "string" ? text.includes(find) : find.test(text))
    if (!hit) misses.push(`${file} › ${String(find).slice(0, 80)}`)
    else writeFileSync(f, text.replace(find, typeof replace === "string" ? () => replace : replace))
  }
  if (misses.length) throw new Error(`Kaynak değişmiş olabilir, yama tutmadı:\n  ${misses.join("\n  ")}`)

  // Önce bütün alt uygulamaların ortak marka paketi, sonra uygulamanın kendi overlay'i.
  for (const dir of [join(ROOT, "demo/apps/_shared/overlay"), join(ROOT, "demo/apps", id, "overlay")]) {
    if (!existsSync(dir)) continue
    cpSync(dir, out, { recursive: true, force: true })
    console.log(`Overlay uygulandı: ${relative(ROOT, dir)} (${listFiles(dir).length} dosya)`)
  }

  rmSync(dest, { recursive: true, force: true })
  mkdirSync(dirname(dest), { recursive: true })
  cpSync(out, dest, { recursive: true })
  writeFileSync(
    join(ROOT, "demo/apps", id, "SOURCE_REV.json"),
    `${JSON.stringify({ rev: rev.slice(0, 12), committedAt, syncedAt: new Date().toISOString() }, null, 2)}\n`,
  )

  // Kaynağın çalışma bağımlılıklarından kökte olmayanlar (MSAL gelmez: giriş demoda sahte).
  const pkgPath = join(ROOT, "package.json")
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"))
  const added = []
  for (const [name, ver] of Object.entries(srcPkg.dependencies ?? {})) {
    // MSAL ve Copilot istemcisi demoda sahte (`demo/shims`); derleme araçları kökte devDependencies.
    if (/^@azure\/msal/.test(name) || DROP_DEPS.includes(name) || pkg.dependencies[name] || pkg.devDependencies?.[name]) continue
    pkg.dependencies[name] = ver
    // Ana sync package.json'u kaynaktan yeniden yazar; buradakiler orada korunur.
    pkg.tyroAppDeps = { ...(pkg.tyroAppDeps ?? {}), [name]: ver }
    added.push(name)
  }
  if (added.length) {
    pkg.dependencies = Object.fromEntries(Object.entries(pkg.dependencies).sort(([a], [b]) => a.localeCompare(b)))
    writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)
    console.log(`Kök bağımlılıklara eklendi: ${added.join(", ")}`)
    execSync("npm install --no-audit --no-fund", { cwd: ROOT, stdio: "inherit" })
  }
} finally {
  rmSync(snap, { recursive: true, force: true })
  rmSync(out, { recursive: true, force: true })
}

execSync(`node scripts/leak-scan.mjs apps/${id} demo/apps/${id} demo/apps/_shared`, { cwd: ROOT, stdio: "inherit" })
