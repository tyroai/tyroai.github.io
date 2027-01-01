// Güvenlik › Hata kaydı ve Oturumlar'ın sahtesi: kadronun son 30 günlük kurgusal kullanımı. Tarihler
// "bugüne" göre, tohum sabit. Demo kullanıcısının kendi oturumu ve gerçekten yaşadığı hata da listeye girer.
import { PERSONA } from "../persona.js"
import { EVERYONE } from "../org.js"
import { DAY, HOUR, MIN, addDays, isWeekend, seeded, startOfDay } from "../time.js"

const BUILDS = ["9b2fc79", "a685787", "42caa13"]
const BROWSERS = [
  ["Chrome 143 · Windows · masaüstü", "desktop", false],
  ["Edge 143 · Windows · masaüstü", "desktop", true],
  ["Chrome 143 · macOS · masaüstü", "desktop", false],
  ["Safari 26 · iOS · telefon", "mobile", true],
  ["Safari 26 · macOS · masaüstü", "desktop", false],
  ["Chrome 143 · Android · telefon", "mobile", true],
]
const iso = (t) => new Date(t).toISOString()
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)]
const guid = (block, n) => `${block}-0000-4000-8000-${String(n).padStart(12, "0")}`

// ───────── oturumlar ─────────
const APPS = [
  ["tyroAI", 10, ["/myspace", "/plan", "/todo", "/self-service", "/chat", "/feed", "/approvals", "/find"]],
  ["tyroForecast", 2, ["/home", "/forecast", "/budget", "/pricing"]],
  ["tyroStock", 2, ["/home", "/breakdown", "/stok-panosu", "/stok-karsilastirma"]],
  ["tyroTrade", 2, ["/dashboard", "/vessels", "/data", "/definitions"]],
  ["tyroSign", 1, ["/signature", "/banner", "/settings"]],
]

function buildSessions() {
  const rnd = seeded("tyro-sessions")
  const now = Date.now()
  const today = startOfDay()
  const rows = []
  for (let back = 0; back < 30; back++) {
    const day = addDays(today, -back)
    const share = isWeekend(day) ? 0.12 : 0.78
    for (const [i, p] of EVERYONE.entries()) {
      const times = rnd() < share ? 1 + Math.floor(rnd() * 2.2) : 0
      for (let k = 0; k < times; k++) {
        const total = APPS.reduce((n, a) => n + a[1], 0)
        let at = rnd() * total
        const app = k === 0 ? APPS[0] : APPS.find((a) => (at -= a[1]) < 0) ?? APPS[0]
        const start = day.getTime() + (8.2 + rnd() * 9) * HOUR
        const active = Math.round(3 * 60 + rnd() ** 2 * 95 * 60)
        const visible = Math.round(active * (1.15 + rnd() * 1.4))
        const end = start + visible * 1000
        if (end > now) continue
        const [browser, device, pwa] = BROWSERS[(i * 7 + (rnd() < 0.2 ? 3 : 0)) % BROWSERS.length]
        const paths = [...new Set(Array.from({ length: 2 + Math.floor(rnd() * 5) }, () => pick(rnd, app[2])))]
        const weights = paths.map(() => 0.2 + rnd())
        const sum = weights.reduce((a, b) => a + b, 0)
        rows.push({
          id: guid("5e550001", rows.length + 1),
          app: app[0],
          email: p.mail,
          name: p.displayName,
          startedOn: iso(start),
          lastSeenOn: iso(end),
          active,
          visible,
          pageviews: paths.length + Math.floor(rnd() * 14),
          entry: app[2][0],
          last: paths[paths.length - 1],
          pages: Object.fromEntries(paths.map((path, j) => [path, Math.round((active * weights[j]) / sum)])),
          login: rnd() < 0.22 ? "new" : "cached",
          end: rnd() < 0.72 ? "closed" : rnd() < 0.3 ? "logout" : null,
          pings: Math.ceil(visible / 60),
          build: BUILDS[Math.min(BUILDS.length - 1, Math.floor(back / 9))],
          browser,
          device,
          pwa,
          lang: "tr",
        })
      }
    }
  }
  return rows
}

const RANGE = { day: DAY, week: 7 * DAY, month: 30 * DAY }

export function readSessions(ctx, query) {
  ctx.sessions ??= buildSessions()
  const since = iso(Date.now() - (RANGE[query.get("range")] ?? DAY))
  const value = ctx.sessions.filter((r) => r.lastSeenOn >= since).sort((a, b) => b.lastSeenOn.localeCompare(a.lastSeenOn))
  return { status: 200, body: { value, more: false } }
}

/** Demo kullanıcısının süren oturumu: aynı anahtar aynı satırı günceller. */
export function writeSession(ctx, body) {
  ctx.sessions ??= buildSessions()
  const id = `own-${body?.key ?? "0"}`
  const { startedAt, active = 0, visible = 0, pageviews = 0, pings = 0 } = body ?? {}
  const row = {
    id,
    app: String(body?.app ?? "tyroAI"),
    email: PERSONA.mail,
    name: PERSONA.displayName,
    startedOn: startedAt ? iso(startedAt) : iso(Date.now()),
    lastSeenOn: iso(Date.now()),
    active,
    visible,
    pageviews,
    entry: body?.entry ?? null,
    last: body?.last ?? null,
    pages: body?.pages ?? null,
    login: body?.login ?? "cached",
    end: body?.end ?? null,
    pings,
    build: body?.build || BUILDS[0],
    browser: body?.browser ?? null,
    device: body?.device ?? "desktop",
    pwa: body?.pwa === true,
    lang: body?.lang ?? "tr",
  }
  const i = ctx.sessions.findIndex((r) => r.id === id)
  if (i < 0) ctx.sessions.push(row)
  else ctx.sessions[i] = row
  return { status: 200, body: { ok: true } }
}

// ───────── hata kaydı ─────────
// [bölüm, tür, işlem, http, sayfa, ileti, ayrıntı, kaç saat önce olduğu]
const ERRORS = [
  ["selfservice", "timeout", "GET leaves", 504, "/self-service", "ERP 25 saniyede yanıt vermedi.", "timeout · leaves · full", [1.4, 3.1, 27, 51]],
  ["selfservice", "rejected", "POST v2-leave", 422, "/self-service", "Bu tarihlerde onaylı bir iznin var.", "rejected · v2-leave", [6.2, 74]],
  ["graph", "busy", "GET /me/calendarView", 429, "/plan", "Takvim servisi yoğun, istek yeniden denendi.", "429 · Retry-After 12", [2.3, 2.6, 9.5, 30, 98, 171]],
  ["graph", "network", "GET /me/messages", null, "/myspace", "Bağlantı koptu.", "TypeError: Failed to fetch", [4.8, 33, 122]],
  ["tyro", "server", "GET catalog", 502, "/feed", "Uygulama listesi okunamadı.", "502 · catalog", [11, 145]],
  ["page", "crash", "chunk", null, "/todo", "Sayfa parçası indirilemedi, yeni sürüm yüklendi.", "ChunkLoadError · todo", [19, 21, 47, 190]],
  ["widget", "error", "weather", 503, "/myspace", "Hava durumu okunamadı.", "503 · forecast", [16, 88, 210]],
  ["app", "auth", "token", 401, "/myspace", "Oturum süresi doldu, yeniden giriş istendi.", "interaction_required", [22, 66, 160, 260]],
  ["selfservice", "noWorker", "GET approvals", 404, "/approvals", "Hesap ERP'de bir çalışana bağlı değil.", "noWorker · approvals", [54]],
  ["tyro", "denied", "GET rm-plan", 403, "/rm", "Bu bölüm için yetki yok.", "403 · not-member", [40, 133]],
]

function buildErrors() {
  const rnd = seeded("tyro-errors")
  for (let i = 0; i < 9; i++) rnd()
  const now = Date.now()
  return ERRORS.flatMap(([area, kind, op, status, page, message, detail, ages]) =>
    ages.map((hours) => ({ area, kind, op, status, page, message, detail, at: now - hours * HOUR - rnd() * 9 * MIN })),
  )
    .sort((a, b) => b.at - a.at)
    .map((e, i) => {
      const p = EVERYONE[1 + Math.floor(rnd() * (EVERYONE.length - 1))]
      return errorRow(guid("e4404001", i + 1), e, p.displayName, p.mail, pick(rnd, BROWSERS)[0], BUILDS[Math.min(2, Math.floor((now - e.at) / (4 * DAY)))])
    })
}

const errorRow = (id, e, name, mail, browser, build) => ({
  tyro_clienterrorid: id,
  tyro_name: `${e.area} · ${e.kind}`,
  tyro_username: name,
  tyro_useremail: mail,
  tyro_page: e.page ?? null,
  tyro_area: e.area,
  tyro_operation: e.op ?? null,
  tyro_kind: e.kind,
  tyro_httpstatus: e.status ?? null,
  tyro_message: e.message ?? null,
  tyro_detail: e.detail ?? null,
  tyro_buildversion: build || null,
  tyro_browser: browser || null,
  createdon: iso(e.at),
})

const errorsOf = (ctx) => (ctx.clientErrors ??= buildErrors())

export function readErrors(ctx, query) {
  const since = query.get("range") === "all" ? "" : iso(Date.now() - DAY)
  return { status: 200, body: { value: errorsOf(ctx).filter((r) => r.createdon >= since), more: false } }
}

export function deleteErrors(ctx, body) {
  const ids = Array.isArray(body?.ids) ? body.ids.map(String) : []
  if (!ids.length) return { status: 400, body: { error: "bad", reason: "ids" } }
  ctx.clientErrors = errorsOf(ctx).filter((r) => !ids.includes(r.tyro_clienterrorid))
  return { status: 200, body: { deleted: ids.length, failed: [] } }
}

export function writeError(ctx, body) {
  const rows = errorsOf(ctx)
  const page = String(body?.page ?? "").split("?")[0] || null
  const e = { ...body, area: body?.area ?? "app", kind: body?.kind ?? "error", page, at: Date.now() }
  rows.unshift(errorRow(crypto.randomUUID(), e, PERSONA.displayName, PERSONA.mail, body?.browser, body?.build))
  return { status: 201, body: { ok: true } }
}
