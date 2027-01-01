#!/usr/bin/env node
// Ana derlemeden sonra her alt uygulamayı `dist/<kimlik>/` altına derler (`demo/apps/<kimlik>/vite.config.mjs`).
// Yalnız `apps/<kimlik>` üretilmiş ya da yazılmış ve ayarı olanlar derlenir; biri düşerse yayın da durur.
import { execSync } from "node:child_process"
import { existsSync } from "node:fs"
import { join, resolve, dirname } from "node:path"
import { fileURLToPath } from "node:url"
import { APPS, NATIVE_APPS } from "./apps.config.mjs"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const only = process.argv.slice(2)
for (const id of [...Object.keys(APPS).filter((k) => !NATIVE_APPS.includes(k)), ...NATIVE_APPS]) {
  if (only.length && !only.includes(id)) continue
  const cfg = join("demo/apps", id, "vite.config.mjs")
  if (!existsSync(join(ROOT, "apps", id)) || !existsSync(join(ROOT, cfg))) continue
  if (APPS[id]?.ready === false) {
    console.log(`${id}: hazır değil, derlenmedi`)
    continue
  }
  console.log(`\n── ${id}`)
  execSync(`npx vite build -c ${cfg} --logLevel warn`, { cwd: ROOT, stdio: "inherit" })
}
