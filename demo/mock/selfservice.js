// Sahte Self Servis görevlisi (`/api/selfservice/<işlem>`): kaynak uygulamanın sunucu işlevinin
// cevapları, ERP alan adlarından arındırılmış hâliyle (bizim adlarımız; seçenek etiketi
// `<ad>Label`). Satırlar hr.js'ten; kişi hep oturumdaki kurgusal çalışan. Talepler (izin, avans,
// masraf, temsilci) oturum boyunca bellekte kalır: sonraki okumada görünür.
import { PERSONA } from "../persona.js"
import { MANAGER, REPORTS, byMail, managerOf, reportsOf } from "../org.js"
import { addDays, dvDate, seeded, startOfDay, ymd } from "../time.js"
import {
  FV,
  MY_PN,
  advances,
  allowanceRow,
  expenses,
  newLeaveId,
  ownLeaves,
  peerLeaves,
  personnelOf,
  roster,
  teamLeaves,
  weekdaysBetween,
  workerRow,
} from "./hr.js"
import { JSON_HEADERS, parseBody } from "./util.js"
import { actOnApproval, readApprovalHistory, readApprovals, recordFlow, returnedFlow } from "./approvals.js"
import { handleV2, seedDrafts } from "./selfserviceV2.js"

// İşlem → yöntem (görevlinin işlem tablosu).
const OPS = {
  leaves: "GET",
  record: "GET",
  employment: "GET",
  team: "GET",
  leave: "POST",
  advance: "POST",
  delegate: "POST",
  "delegate-end": "POST",
  owners: "GET",
  company: "GET",
  "team-dates": "GET",
  celebrations: "GET",
  "expense-header": "POST",
  "expense-line": "POST",
  "expense-workflow": "POST",
  "expense-file": "POST",
  // Çevrem, yöneticim, onayı kimde, kayıt geçmişi
  circle: "GET",
  manager: "GET",
  waiting: "GET",
  "record-history": "GET",
  // Onaylarım
  approvals: "GET",
  "approvals-history": "GET",
  "approvals-act": "POST",
  // Taslaklı talepler (v2)
  "v2-categories": "GET",
  "v2-drafts": "GET",
  "v2-units": "GET",
  "v2-dimension": "GET",
  "v2-leave": "POST",
  "v2-leave-delete": "POST",
  "v2-advance": "POST",
  "v2-advance-update": "POST",
  "v2-advance-delete": "POST",
  "v2-expense": "POST",
  "v2-expense-update": "POST",
  "v2-expense-delete": "POST",
  "v2-line": "POST",
  "v2-line-update": "POST",
  "v2-line-delete": "POST",
  "v2-file": "POST",
  "v2-submit": "POST",
}

// ───────── çeviri: hr.js'in ham satırı → bizim adlar ─────────
const MAPS = {
  worker: {
    alias: "mserp_userinfo_networkalias",
    personnel: "mserp_borax_oldemplid",
    name: "mserp_dirperson_name",
    title: "mserp_hcm_titleid",
    position: "mserp_position_description",
    workerNumber: "mserp_hcmworker_personnelnumber",
  },
  balance: {
    alias: "mserp_networkalias",
    claim: "mserp_allowanceyearlyclaimday",
    used: "mserp_allowanceyearlyusedday",
    remain: "mserp_allowanceyearlyremainday",
  },
  leave: {
    id: "mserp_boraxallowancetransselfserviceentityid",
    personnel: "mserp_boraxoldemplid",
    start: "mserp_startdate",
    end: "mserp_enddate",
    type: "mserp_allowancetypeid",
    days: "mserp_noofdays",
    hours: "mserp_noofhours",
    status: "mserp_status",
    description: "mserp_description",
  },
  expenseLine: {
    number: "mserp_expnumber",
    date: "mserp_transdate",
    category: "mserp_costtype",
    amount: "mserp_amount",
    currency: "mserp_currency",
    explanation: "mserp_explanation",
    company: "mserp_referencedataareaid",
    order: "mserp_employeexpensetrans_recid",
    vendor: "mserp_companyname",
    receipt: "mserp_trydocumentnumber",
    costLocation: "mserp_trycostlocation",
    people: "mserp_numberofpeople",
    amountMst: "mserp_amountmst",
  },
  expenseHeader: {
    number: "mserp_expnumber",
    status: "mserp_workflowstatus",
    reportDate: "mserp_transdate",
    explanation: "mserp_explanation",
    sourceCompany: "mserp_sourcecompanyid",
    targetCompany: "mserp_targetcompanyid",
  },
  advance: {
    number: "mserp_cashadvancenumber",
    date: "mserp_requesteddate",
    purpose: "mserp_purpose",
    location: "mserp_location",
    amount: "mserp_requestedamount",
    currency: "mserp_currency",
    note: "mserp_note",
    status: "mserp_cashadvancestatus",
    targetCompany: "mserp_targetcompanyid",
    paymentMode: "mserp_trypaymentmode",
    undocumented: "mserp_tryundocumented",
  },
  hrView: {
    mail: "mserp_mail",
    personnel: "mserp_personnelnumber",
    companyCode: "mserp_companyinfodataarea",
    companyName: "mserp_companyname",
    name: "mserp_name",
    title: "mserp_positiondescription",
    birth: "mserp_birthdate",
    since: "mserp_senioritydate",
  },
}

/** Tek satır: yalnız listedeki alanlar; etiket `<ad>Label` (görevlinin `shapeRow`u). */
function shape(map, row) {
  const out = {}
  for (const [name, field] of Object.entries(map)) {
    if (Object.hasOwn(row, field)) out[name] = row[field]
    if (Object.hasOwn(row, `${field}${FV}`)) out[`${name}Label`] = row[`${field}${FV}`]
  }
  return out
}

/** Yalnız seçilen alanlar (görevlinin `$select`i). */
const pick = (row, names) => Object.fromEntries(names.filter((n) => n in row).map((n) => [n, row[n]]))

// ERP'de izin türü kod olarak durur ("TR01"); adı uygulamanın sözlüğünden.
function leaveOf(raw) {
  const row = shape(MAPS.leave, raw)
  delete row.typeLabel
  return row
}

// ───────── sabitler ─────────
export const STATUS_PENDING = { value: 200000001, label: "First manager approvement" }
const ENABLED_YES = 200000001
const ENABLED_NO = 200000000
export const LEAVE_CODES = new Set(["TR01", "TR08", "TR09", "TR03", "TR04", "TR07", "TR13", "TR12"])
export const PURPOSES = new Set(["İş", "Fuar", "Kongre", "Müşteri Ziyareti", "Diğer"])
export const CHOICE = new Set([200000000, 200000001])
// Yarım günün saatleri (günün saniyesi): öğleden önce 08:30–12:30, sonra 13:00–17:00.
export const HALF_TIME = { am: [30600, 45000], pm: [46800, 61200] }
export const MAX_SPAN_DAYS = 366
const DAY_MS = 86_400_000
const HISTORY_TOP = 500
export const COMPANY = "TYTC"

const text = (v) => String(v ?? "").trim()
const lower = (v) => text(v).toLowerCase()
const userOf = (address) => lower(address).split("@")[0]
export const MY_ALIASES = [...new Set([PERSONA.userPrincipalName, PERSONA.mail].map(lower))]
const ME_USER = userOf(PERSONA.mail)
const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const NUMBER = /^[A-Za-z0-9][A-Za-z0-9-]{0,39}$/

function guid() {
  const h = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0")
  return `${h()}${h()}-${h()}-4${h().slice(1)}-a${h().slice(1)}-${h()}${h()}${h()}`
}

/** `YYYY-AA-GG` → yerel gün; geçersizse null. */
export function dayOf(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ""))
  if (!m) return null
  const d = new Date(+m[1], +m[2] - 1, +m[3])
  return d.getMonth() === +m[2] - 1 ? d : null
}

/** İzin kimliği → ERP kayıt numarası (son sekiz bayt, little-endian). */
export function recIdOf(id) {
  const hex = String(id ?? "").replace(/-/g, "").slice(16)
  if (!/^[0-9a-f]{16}$/i.test(hex)) return null
  let n = 0
  for (let i = 14; i >= 0; i -= 2) n = n * 256 + Number.parseInt(hex.slice(i, i + 2), 16)
  return n > 0 && n <= Number.MAX_SAFE_INTEGER ? n : null
}

// Durum alanı kesin sonuç söylemiyorsa akışa bakılır (görevlinin `needsFlow`u).
const needsFlow = (r) => !/cancel|completed|permission paper/i.test(String(r.statusLabel ?? r.status ?? ""))
// Bekleyen izinlerin iş akışı satırları (`state` 200000000 = beklemede).
const flowsOf = (rows) =>
  rows
    .filter(needsFlow)
    .map((r) => recIdOf(r.id))
    .filter(Boolean)
    .map((recId) => ({ recId, state: 200000000, instance: 1 }))

const byStartDesc = (a, b) => String(b.start).localeCompare(String(a.start))
const byNumberDesc = (a, b) => String(b.number).localeCompare(String(a.number))

// ───────── oturumun verisi ─────────
function state(ctx) {
  if (ctx.selfService) return ctx.selfService
  const now = new Date()
  const today = startOfDay(now)
  const leaves = ownLeaves(now).map(leaveOf)
  // Yarım günlerin saatleri: ilki öğleden önce, ötekiler öğleden sonra.
  leaves
    .filter((r) => r.days === 0.5)
    .forEach((r, i) => {
      const [s, e] = HALF_TIME[i === 0 ? "am" : "pm"]
      r.startTime = s
      r.endTime = e
    })
  const ex = expenses(now)
  const pending = leaves.find((r) => r.status === STATUS_PENDING.value)
  const span = (from, to) => ({ from: `${ymd(from)}T00:00:00Z`, to: `${ymd(to)}T23:59:59Z` })
  const delegation = (user, delegateTo, dates, enabled = ENABLED_YES) => ({
    id: guid(),
    user,
    delegateTo,
    ...dates,
    type: "All",
    enabled,
    enabledLabel: enabled === ENABLED_YES ? "Yes" : "No",
  })
  const day = (n) => addDays(today, n)
  const pendingStart = pending ? new Date(pending.start.slice(0, 10) + "T00:00:00") : day(52)
  const pendingEnd = pending ? new Date(pending.end.slice(0, 10) + "T00:00:00") : day(53)
  const me = byMail(PERSONA.mail)
  const since = roster(now).find((r) => r.mserp_mail === PERSONA.mail)?.mserp_senioritydate
  ctx.selfService = {
    worker: shape(MAPS.worker, workerRow(me)),
    balance: shape(MAPS.balance, allowanceRow(me)),
    leaves,
    lines: ex.lines.map((r) => shape(MAPS.expenseLine, r)),
    headers: Object.fromEntries(ex.headers.map((r) => [r.mserp_expnumber, shape(MAPS.expenseHeader, r)])),
    advances: advances(now).map((r) => shape(MAPS.advance, r)),
    // Temsilci atamaları: verdiğim (biten, kapatılan, yaklaşan izne bağlı) ve bana verilen.
    delegations: [
      delegation(ME_USER, userOf(REPORTS[2].mail), span(day(-45), day(-40)), ENABLED_NO),
      delegation(ME_USER, userOf(REPORTS[1].mail), span(day(-125), day(-118))),
      delegation(userOf(MANAGER.mail), ME_USER, span(day(-2), day(5))),
      delegation(ME_USER, userOf(REPORTS[0].mail), span(pendingStart, pendingEnd)),
    ],
    // Bana masraf girme yetkisi devredenler (biri süresi dolmuş).
    owners: [
      { delegator: REPORTS[1].mail, adUser: userOf(REPORTS[1].mail), from: dvDate(day(-90)), to: "1900-01-01T00:00:00Z" },
      { delegator: REPORTS[4].mail, adUser: userOf(REPORTS[4].mail), from: dvDate(day(-200)), to: dvDate(day(-30)) },
    ],
    roster: roster(now),
    employment: [{ personnel: MY_PN, company: COMPANY, start: since ?? "2022-03-14T00:00:00Z" }],
    tickets: new Map(),
    expenseOwner: new Map(),
    // Bu oturumda onaya giden kayıtlar: kayıt → an.
    sentAt: new Map(),
    seq: { advance: 440, expense: 62400, line: 0 },
  }
  seedDrafts(ctx.selfService, now)
  return ctx.selfService
}

// ───────── cevap ─────────
// Görevli her cevaptan ERP alan adlarını siler; burada da bir güvenlik ağı.
const reply = (status, body) =>
  new Response(JSON.stringify(body).replace(/mserp_[a-z0-9_]*/gi, "…"), {
    status,
    headers: { ...JSON_HEADERS, "Cache-Control": "no-store" },
  })
const bad = (reason, status = 400) => reply(status, { error: "bad", reason })

// ───────── okumalar ─────────
function readLeaves(s, query) {
  const view = query.get("view") === "summary" ? "summary" : "full"
  const from = dayOf(query.get("from")) ? query.get("from") : ymd(new Date())
  const worker = { row: s.worker, alias: PERSONA.mail }
  if (view === "summary") {
    const leaves = s.leaves
      .filter((r) => String(r.end) >= `${from}T00:00:00Z`)
      .sort((a, b) => String(a.start).localeCompare(String(b.start)))
    return reply(200, { worker, balance: [s.balance], leaves, flows: flowsOf(leaves), failed: {}, view })
  }
  const leaves = [...s.leaves].sort(byStartDesc)
  const lines = [...s.lines].sort(byNumberDesc)
  const numbers = new Set(lines.map((r) => r.number))
  const headers = Object.fromEntries(Object.entries(s.headers).filter(([n]) => numbers.has(n)))
  const mine = s.delegations.filter((d) => d.user === ME_USER || d.delegateTo === ME_USER)
  return reply(200, {
    worker,
    balance: [s.balance],
    leaves: { rows: leaves.slice(0, HISTORY_TOP), more: leaves.length > HISTORY_TOP },
    flows: flowsOf(leaves),
    expenses: { rows: lines.slice(0, HISTORY_TOP), more: lines.length > HISTORY_TOP },
    advances: { rows: [...s.advances].sort(byNumberDesc), more: false },
    expenseHeaders: { headers, partial: false },
    delegations: [...mine].sort((a, b) => String(b.from).localeCompare(String(a.from))),
    failed: {},
    view,
  })
}

function readRecord(s, query) {
  const kind = query.get("kind")
  const key = text(query.get("key"))
  if (kind === "leave") {
    if (!GUID.test(key) && !/^\d{1,19}$/.test(key)) return bad("key")
    const rows = s.leaves.filter((r) => lower(r.id) === lower(key) || String(recIdOf(r.id)) === key)
    return reply(200, { leaves: { rows, more: false }, flows: flowsOf(rows) })
  }
  if (kind === "expense") {
    if (!NUMBER.test(key)) return bad("key")
    const rows = s.lines.filter((r) => r.number === key)
    const headers = rows.length && s.headers[key] ? { [key]: s.headers[key] } : {}
    return reply(200, { expenses: { rows, more: false }, expenseHeaders: { headers, partial: false } })
  }
  if (kind === "advance") {
    if (!NUMBER.test(key)) return bad("key")
    return reply(200, { advances: { rows: s.advances.filter((r) => r.number === key), more: false } })
  }
  return bad("kind")
}

// Geri dönen kendi masrafım yeniden gönderilince (ya da geri çekilince) listemde de durumu değişir.
const AFTER_RETURN = {
  Resubmit: { status: 200000001, statusLabel: "Pending approval" },
  Recall: { status: 200000000, statusLabel: "Not submitted" },
}
function actApproval(s, ctx, input) {
  const out = actOnApproval(ctx, input)
  const head = s.headers[out.documentId]
  if (head && AFTER_RETURN[input.Action]) Object.assign(head, AFTER_RETURN[input.Action])
  return out
}

/** Kaydın durumu ve tarihi: `waiting` ile `record-history` aynı akıştan okur. */
function flowOf(s, query, ctx) {
  const kind = query.get("kind")
  const key = text(query.get("key"))
  const dated = (v) => new Date(`${String(v ?? "").slice(0, 10)}T09:20:00`).getTime() || Date.now()
  if (kind === "leave") {
    const r = s.leaves.find((x) => lower(x.id) === lower(key) || String(recIdOf(x.id)) === key)
    return r ? recordFlow(kind, r.statusLabel, dated(r.start) - 9 * DAY_MS, s.sentAt.get(r.id)) : null
  }
  if (kind === "advance") {
    const r = s.advances.find((x) => x.number === key)
    return r ? recordFlow(kind, r.statusLabel, dated(r.date), s.sentAt.get(key)) : null
  }
  const h = kind === "expense" ? s.headers[key] : null
  const returned = h && returnedFlow(ctx, key)
  if (returned) return returned
  return h ? recordFlow(kind, h.statusLabel, dated(h.reportDate), s.sentAt.get(key)) : null
}

// Çevrem: bana bağlılar, yöneticim, yöneticimin öteki bağlıları.
function readCircle() {
  const person = (p, relation) => ({
    key: p.id,
    personnel: personnelOf(p),
    address: lower(p.mail),
    upn: lower(p.mail),
    name: p.displayName.toLocaleUpperCase("tr"),
    title: p.jobTitle,
    company: p.companyName,
    relation,
  })
  return reply(200, {
    people: [
      ...reportsOf(byMail(PERSONA.mail)).map((p) => person(p, "report")),
      person(MANAGER, "manager"),
      ...reportsOf(MANAGER)
        .filter((p) => p.mail !== PERSONA.mail)
        .map((p) => person(p, "peer")),
    ],
  })
}

function readManager(s, query) {
  const email = lower(query.get("email"))
  const mine = !email || MY_ALIASES.includes(email)
  if (!mine && !s.owners.some((r) => activeOwner(r) && lower(r.delegator) === email)) return bad("owner", 403)
  const p = byMail(mine ? PERSONA.mail : email)
  const m = p ? managerOf(p) : null
  return reply(200, {
    manager: m
      ? { name: m.displayName.toLocaleUpperCase("tr"), email: lower(m.mail), personnel: personnelOf(m), title: m.jobTitle }
      : null,
  })
}

/** Sorgunun alt sınırı: yılbaşı ya da bu haftanın Pazartesi'si, hangisi önceyse. */
function leaveFrom(now = new Date()) {
  const today = startOfDay(now)
  const monday = addDays(today, -((today.getDay() + 6) % 7))
  const jan1 = new Date(today.getFullYear(), 0, 1)
  return ymd(monday < jan1 ? monday : jan1)
}

// Ekibim: çember Graph'taki gibi (bana bağlılar, yönetici, yöneticinin öteki bağlıları). Bakiye
// yalnız bana bağlılarda; ötekilerin izni türsüz (tür, saat, açıklama yok).
function readTeam() {
  const now = new Date()
  const reports = reportsOf(byMail(PERSONA.mail))
  const peers = reportsOf(MANAGER).filter((p) => p.mail !== PERSONA.mail)
  const circle = [
    ...reports.map((p) => [p, "report"]),
    [MANAGER, "manager"],
    ...peers.map((p) => [p, "peer"]),
  ]
  const members = Object.fromEntries(
    circle.map(([p, relation]) => [p.id, { alias: lower(p.mail), personnel: personnelOf(p), relation }]),
  )
  const from = `${leaveFrom(now)}T00:00:00Z`
  const recent = (r) => String(r.end) >= from
  const reportRows = teamLeaves(now)
    .map(leaveOf)
    .map((r) => pick(r, ["personnel", "type", "start", "end", "days", "hours", "status", "statusLabel"]))
  const neutralRows = peerLeaves(now)
    .map(leaveOf)
    .filter((r) => r.days >= 1)
    .map((r) => pick(r, ["personnel", "start", "end", "days", "status", "statusLabel"]))
  const leaveRows = [...reportRows, ...neutralRows].filter(recent).sort(byStartDesc)
  return reply(200, {
    status: "ready",
    members,
    balanceRows: reports.map((p) => shape(MAPS.balance, allowanceRow(p))),
    leaveRows,
    flows: [],
    failed: [],
    errors: {},
  })
}

// Doğum yılı görevliden çıkmaz: 2000'e sabitlenir, gün ve ay kalır.
const withoutBirthYear = (row) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(row.birth ?? ""))
  return "birth" in row ? { ...row, birth: m && +m[1] > 1900 ? `2000-${m[2]}-${m[3]}T00:00:00Z` : null } : row
}

/** Kadroda olup kutlama listesinde olmayan kişinin İK satırı (tarihler pencerenin dışında). */
function hrRowOf(p, now) {
  const rnd = seeded(`hr-${p.mail}`)
  const today = startOfDay(now)
  const birth = addDays(today, 40 + Math.floor(rnd() * 280))
  const since = addDays(today, 30 + Math.floor(rnd() * 300))
  return {
    mserp_name: p.displayName.toLocaleUpperCase("tr"),
    mserp_mail: p.mail,
    mserp_personnelnumber: personnelOf(p),
    mserp_companyinfodataarea: COMPANY,
    mserp_companyname: p.companyName,
    mserp_positiondescription: p.jobTitle,
    mserp_birthdate: `${1980 + Math.floor(rnd() * 16)}-${ymd(birth).slice(5)}T00:00:00Z`,
    mserp_senioritydate: `${today.getFullYear() - 1 - Math.floor(rnd() * 8)}-${ymd(since).slice(5)}T00:00:00Z`,
  }
}

function readTeamDates(s, query) {
  const addresses = [
    ...new Set(
      String(query.get("addresses") ?? "")
        .split(",")
        .map(lower)
        .filter((a) => /^[^\s@,]+@[^\s@,]+$/.test(a)),
    ),
  ]
  if (!addresses.length || addresses.length > 100) return bad("addresses")
  const now = new Date()
  const rows = addresses
    .map((a) => s.roster.find((r) => lower(r.mserp_mail) === a) ?? (byMail(a) ? hrRowOf(byMail(a), now) : null))
    .filter(Boolean)
    .map((r) => pick(shape(MAPS.hrView, r), ["mail", "personnel", "companyCode", "companyName", "birth", "since"]))
    .map(withoutBirthYear)
  return reply(200, { rows })
}

/** Gün-ay bugünden itibaren `days` gün içinde mi (yıl sınırını aşar). */
function within(iso, days, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ""))
  if (!m) return false
  const today = startOfDay(now)
  let next = new Date(today.getFullYear(), +m[2] - 1, +m[3])
  if (next < today) next = new Date(today.getFullYear() + 1, +m[2] - 1, +m[3])
  return (next - today) / DAY_MS <= days
}

// Tebrikler: bütün şirketin yaklaşan iki haftası; doğum günü ve kıdem ayrı sorgulardan birleşir.
function readCelebrations(s) {
  const now = new Date()
  const rows = []
  for (const raw of s.roster) {
    const r = shape(MAPS.hrView, raw)
    const birth = within(r.birth, 14, now)
    const since = within(r.since, 14, now) && Number(String(r.since).slice(0, 4)) <= now.getFullYear()
    if (!birth && !since) continue
    rows.push(
      withoutBirthYear(
        pick(r, ["name", "mail", "title", ...(birth ? ["birth"] : []), ...(since ? ["since"] : [])]),
      ),
    )
  }
  return reply(200, { rows })
}

function readCompany(s) {
  const rows = s.roster
    .filter((r) => r.mserp_personnelnumber === MY_PN || MY_ALIASES.includes(lower(r.mserp_mail)))
    .map((r) => pick(shape(MAPS.hrView, r), ["mail", "personnel", "companyCode", "companyName"]))
  return reply(200, { personnel: MY_PN, rows })
}

// Yetki satırı geçerli mi: başlamış ve bitmemiş (boş bitiş 1900: süresiz).
export function activeOwner(row, now = new Date()) {
  const iso = now.toISOString()
  if (row.from && row.from > iso) return false
  return !row.to || row.to < "1901" || row.to >= iso
}

function readOwners(s) {
  const names = {}
  for (const r of s.owners) {
    const p = byMail(r.delegator)
    if (p) names[lower(p.mail)] = p.displayName.toLocaleUpperCase("tr")
  }
  return reply(200, { rows: s.owners, names })
}

// ───────── yazmalar ─────────
function writeLeave(s, body, via) {
  const type = text(body.type)
  const start = dayOf(body.start)
  const end = dayOf(body.end)
  if (!LEAVE_CODES.has(type)) return bad("type")
  if (!start || !end || start > end) return bad("dates")
  if ((end - start) / DAY_MS > MAX_SPAN_DAYS) return bad("span")
  const half = body.half == null || body.half === "" ? null : body.half
  if (half && (!HALF_TIME[half] || start.getTime() !== end.getTime())) return bad("half")
  const days = half ? 0.5 : weekdaysBetween(start, end)
  const row = {
    id: newLeaveId(),
    personnel: MY_PN,
    start: `${body.start}T00:00:00Z`,
    end: `${body.end}T00:00:00Z`,
    type,
    days,
    hours: half ? 4 : days * 8,
    status: STATUS_PENDING.value,
    statusLabel: STATUS_PENDING.label,
    description: "İzin talep ediyorum.",
  }
  if (half) [row.startTime, row.endTime] = HALF_TIME[half]
  s.leaves.push(row)
  return reply(201, { ok: true, via })
}

function writeAdvance(s, body) {
  const date = dayOf(body.date) ? text(body.date) : null
  const amount = Number(body.amount)
  const currency = text(body.currency || "TRY").toUpperCase()
  const purpose = text(body.purpose)
  const destination = text(body.destination)
  const company = text(body.company).toUpperCase()
  const payment = Number(body.payment)
  const undocumented = Number(body.undocumented)
  if (!date) return bad("date")
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) return bad("amount")
  if (!/^[A-Z]{3}$/.test(currency)) return bad("currency")
  if (!PURPOSES.has(purpose)) return bad("purpose")
  if (!destination || [...destination].length > 255) return bad("destination")
  if (!/^[A-Z0-9]{2,8}$/.test(company)) return bad("company")
  if (!CHOICE.has(payment)) return bad("payment")
  if (!CHOICE.has(undocumented)) return bad("document")
  const number = `AVN-${String(++s.seq.advance).padStart(6, "0")}`
  s.advances.push({
    number,
    date: `${date}T00:00:00Z`,
    purpose,
    location: destination,
    amount,
    currency,
    note: "İş avansı talep ediyorum.",
    status: 200000001,
    statusLabel: "Pending approval",
    paymentMode: payment,
    paymentModeLabel: payment === 200000001 ? "Case" : "Bank",
    undocumented,
    undocumentedLabel: undocumented === 200000001 ? "Yes" : "No",
    targetCompany: company,
  })
  return reply(201, { ok: true, number, via: "fno" })
}

function writeExpenseHeader(s, body, via) {
  const owners = new Set([...MY_ALIASES, ...s.owners.filter((r) => activeOwner(r)).map((r) => lower(r.delegator))])
  const owner = lower(body.owner) || PERSONA.mail
  if (!owners.has(owner)) return bad("owner", 403)
  const title = text(body.title)
  const company = text(body.company).toUpperCase()
  if (!title || [...title].length > 100) return bad("title")
  if (company && !/^[A-Z0-9]{2,8}$/.test(company)) return bad("company")
  const number = `HRMS-${String(++s.seq.expense).padStart(6, "0")}`
  const ticket = `${Date.now() + 6 * 3600_000}.${guid().replace(/-/g, "")}`
  s.tickets.set(number, ticket)
  s.expenseOwner.set(number, owner)
  // Başkası adına açılan rapor onun kaydı: benim listeme girmez.
  if (MY_ALIASES.includes(owner))
    s.headers[number] = {
      number,
      status: 200000000,
      statusLabel: "Not submitted",
      reportDate: dvDate(new Date()),
      explanation: title,
      sourceCompany: COMPANY,
      targetCompany: company || COMPANY,
    }
  return reply(201, { ok: true, number, ticket, via })
}

function writeExpenseStep(s, op, body, via) {
  const number = text(body.number)
  if (!number || s.tickets.get(number) !== body.ticket) return bad("ticket", 403)
  const mine = MY_ALIASES.includes(s.expenseOwner.get(number))
  if (op === "expense-line") {
    const costType = text(body.costType)
    const date = dayOf(body.date) ? text(body.date).slice(0, 10) : null
    const amount = Number(body.amount)
    const currency = text(body.currency || "TRY").toUpperCase()
    const location = Number(body.location)
    const people = Number.parseInt(text(body.people), 10)
    if (!costType || [...costType].length > 30) return bad("costType")
    if (!date) return bad("date")
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) return bad("amount")
    if (!/^[A-Z]{3}$/.test(currency)) return bad("currency")
    if (!text(body.receipt)) return bad("receipt-missing")
    if (!text(body.firm)) return bad("firm-missing")
    if (!CHOICE.has(location)) return bad("location")
    if (!Number.isInteger(people) || people < 1 || people > 999) return bad("people")
    if (mine)
      s.lines.push({
        number,
        date: `${date}T00:00:00Z`,
        category: costType,
        amount,
        currency,
        explanation: text(body.note),
        company: COMPANY,
        order: 5637190000 + ++s.seq.line,
        vendor: text(body.firm),
        receipt: text(body.receipt),
        costLocation: location,
        costLocationLabel: location === 200000000 ? "Abroad" : "Domestic",
        people: String(people),
      })
  } else if (op === "expense-workflow") {
    const head = s.headers[number]
    if (head) Object.assign(head, { status: 200000001, statusLabel: "Pending approval" })
  } else {
    const kind = text(body.kind)
    const base64 = String(body.base64 ?? "")
    if (!/^[a-z0-9]{1,5}$/.test(lower(body.ext))) return bad("ext")
    if (kind !== "Resim" && kind !== "Dosya") return bad("kind")
    if (!base64 || base64.length > 1_048_576 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return bad("size")
  }
  return reply(201, { ok: true, via })
}

function writeDelegate(s, body) {
  const delegate = lower(body.delegate)
  const start = dayOf(body.start)
  const end = dayOf(body.end)
  if (!/^[^\s@,]+@[^\s@,]+$/.test(delegate)) return bad("delegate")
  if (userOf(delegate) === ME_USER) return bad("self")
  if (!start || !end || start > end) return bad("dates")
  if ((end - start) / DAY_MS > MAX_SPAN_DAYS) return bad("span")
  // Temsilci ERP'de kayıtlı bir çalışan olmalı (burada: kurgusal kadroda).
  if (!byMail(delegate)) return bad("delegate")
  s.delegations.push({
    id: guid(),
    user: ME_USER,
    delegateTo: userOf(delegate),
    from: `${body.start}T00:00:00Z`,
    to: `${body.end}T23:59:59Z`,
    type: "All",
    enabled: ENABLED_YES,
    enabledLabel: "Yes",
  })
  return reply(201, { ok: true, delegateTo: userOf(delegate), via: "fno" })
}

function endDelegate(s, body, via) {
  const id = lower(body.id)
  if (!GUID.test(id)) return bad("id")
  const row = s.delegations.find((d) => lower(d.id) === id)
  if (!row || row.user !== ME_USER) return bad("id")
  if (row.enabled !== ENABLED_YES) return bad("closed", 409)
  if (Date.parse(row.to) < Date.now()) return bad("ended", 409)
  Object.assign(row, { enabled: ENABLED_NO, enabledLabel: "No" })
  return reply(200, { ok: true, via })
}

// ───────── kapı ─────────
export async function handleSelfService({ url, method, headers, body, ctx, op }) {
  if (!Object.hasOwn(OPS, op)) return reply(404, { error: "unknown" })
  if (String(method ?? "").toUpperCase() !== OPS[op]) return reply(405, { error: "method" })
  const s = state(ctx)
  const query = url.searchParams
  const input = OPS[op] === "POST" ? (parseBody(body) ?? {}) : {}
  if (typeof input !== "object") return bad("body")
  const via = headers?.get?.("X-Tyro-Obo") ? "obo" : "agent"
  if (op.startsWith("v2-")) {
    const out = handleV2(s, op, query, input)
    return reply(out.status, out.body)
  }
  const send = (out) => reply(out.status, out.body)
  switch (op) {
    case "circle":
      return readCircle()
    case "manager":
      return readManager(s, query)
    case "waiting":
      return reply(200, { rows: flowOf(s, query, ctx)?.waiting ?? [] })
    case "record-history":
      return reply(200, { rows: flowOf(s, query, ctx)?.rows ?? [] })
    case "approvals":
      return send(readApprovals(ctx))
    case "approvals-history":
      return send(readApprovalHistory(ctx, query))
    case "approvals-act":
      return send(actApproval(s, ctx, input))
    case "leaves":
      return readLeaves(s, query)
    case "record":
      return readRecord(s, query)
    case "employment":
      return reply(200, { rows: s.employment })
    case "team":
      return readTeam()
    case "team-dates":
      return readTeamDates(s, query)
    case "celebrations":
      return readCelebrations(s)
    case "company":
      return readCompany(s)
    case "owners":
      return readOwners(s)
    case "leave":
      return writeLeave(s, input, via)
    case "advance":
      return writeAdvance(s, input)
    case "delegate":
      return writeDelegate(s, input)
    case "delegate-end":
      return endDelegate(s, input, via)
    case "expense-header":
      return writeExpenseHeader(s, input, via)
    default:
      return writeExpenseStep(s, op, input, via)
  }
}
