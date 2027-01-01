// Self Servis'in taslaklı talepleri (`v2-*`): izin, avans ve masraf önce TASLAK açılır, düzenlenir, silinir,
// ayrı adımla onaya gider. Kayıtlar öteki okumalarla aynı listelerde durur; taslak, durumu "Not submitted"
// olan kayıttır.
import { EXPENSE_CATEGORY_PAIRS } from "../../src/data/hrValues.js"
import { PERSONA } from "../persona.js"
import { EVERYONE } from "../org.js"
import { dvDate, startOfDay, thisYearDay } from "../time.js"
import { MY_PN, newLeaveId, weekdaysBetween } from "./hr.js"
import {
  CHOICE,
  COMPANY,
  HALF_TIME,
  LEAVE_CODES,
  MAX_SPAN_DAYS,
  MY_ALIASES,
  PURPOSES,
  STATUS_PENDING,
  activeOwner,
  dayOf,
  recIdOf,
} from "./selfservice.js"

const DRAFT = { status: 200000000, statusLabel: "Not submitted" }
const SENT = { status: 200000001, statusLabel: "Pending approval" }
const ABROAD = 200000000
const CASH = 200000001
const DAY_MS = 86_400_000
// Yabancı para taslağının TRY karşılığı için kurgusal kur.
const RATES = { TRY: 1, USD: 43.2, EUR: 50.4, GBP: 57.8, AED: 11.8 }
const PEOPLE = /yemek|ağırlama|sosyal/i

const text = (v) => String(v ?? "").trim()
const lower = (v) => text(v).toLowerCase()
const isDraft = (r) => r?.statusLabel === DRAFT.statusLabel
const ok = (body, status = 201) => ({ status, body })
const bad = (reason, status = 400) => ({ status, body: { error: "bad", reason } })
const round = (n) => Math.round(n * 100) / 100

/** Sayfa ilk açıldığında bekleyen iki taslak: yarım kalmış bir masraf ve bir avans. */
export function seedDrafts(s, now = new Date()) {
  const day = (n) => dvDate(thisYearDay(startOfDay(now), n))
  const number = "HRMS-062389"
  s.headers[number] = {
    number,
    ...DRAFT,
    reportDate: day(-2),
    explanation: "Eskişehir müşteri ziyareti",
    sourceCompany: COMPANY,
    targetCompany: COMPANY,
  }
  const line = (off, category, amount, firm, receipt, note) => ({
    number,
    date: day(off),
    category,
    amount,
    currency: "TRY",
    amountMst: amount,
    explanation: note,
    company: COMPANY,
    order: 5637190000 + ++s.seq.line,
    vendor: firm,
    receipt,
    costLocation: 200000001,
    costLocationLabel: "Domestic",
    people: "1",
  })
  s.lines.push(
    line(-3, "y.içi ulaşım", 640, "Anadolu Raylı Ulaşım", "A-20814", "Hızlı tren, gidiş dönüş"),
    line(-3, "y.içi yemek", 485, "Porsuk Lokantası", "F-1187", "Müşteriyle öğle yemeği"),
  )
  s.advances.push({
    number: "AVN-000439",
    date: day(-1),
    purpose: "Müşteri Ziyareti",
    location: "Antalya",
    amount: 6000,
    currency: "TRY",
    note: "İş avansı talep ediyorum.",
    ...DRAFT,
    paymentMode: 200000000,
    paymentModeLabel: "Bank",
    undocumented: 200000000,
    undocumentedLabel: "No",
    targetCompany: COMPANY,
  })
}

// ───────── okumalar ─────────
function drafts(s) {
  const date = (v) => text(v).slice(0, 10) || null
  const leaveState = (r) =>
    isDraft(r) ? "draft" : /reject/i.test(r.statusLabel) ? "rejected" : /cancel/i.test(r.statusLabel) ? "cancelled" : null
  return {
    leaves: s.leaves
      .map((r) => ({ r, status: leaveState(r) }))
      .filter((x) => x.status)
      .map(({ r, status }) => ({
        id: recIdOf(r.id),
        status,
        type: r.type,
        start: date(r.start),
        end: date(r.end),
        days: r.days,
        hours: r.hours,
        half: r.days !== 0.5 ? null : r.startTime === HALF_TIME.am[0] ? "am" : "pm",
      })),
    advances: s.advances.filter(isDraft).map((a) => ({
      number: a.number,
      date: date(a.date),
      amount: a.amount,
      currency: a.currency,
      rate: a.rate ?? null,
      amountTry: round(a.amount * (a.rate ?? RATES[a.currency] ?? 1)),
      purpose: a.purpose,
      destination: a.location,
      company: a.targetCompany,
      payment: a.paymentMode === CASH ? "cash" : "bank",
      undocumented: a.undocumented === CASH,
    })),
    expenses: Object.values(s.headers)
      .filter(isDraft)
      .map((h) => {
        const lines = s.lines.filter((l) => l.number === h.number)
        return {
          number: h.number,
          title: h.explanation,
          company: h.targetCompany,
          date: date(h.reportDate),
          total: round(lines.reduce((n, l) => n + (l.amountMst ?? l.amount), 0)),
          lines: lines.map((l) => ({
            id: l.order,
            category: l.category,
            date: date(l.date),
            amount: l.amount,
            currency: l.currency,
            amountTry: l.amountMst ?? l.amount,
            receipt: l.receipt ?? "",
            location: l.costLocation === ABROAD ? "abroad" : "domestic",
            note: l.explanation ?? "",
            firm: l.vendor ?? "",
            people: Number(l.people) || 1,
            costCenter: l.costCenter ?? "",
            department: l.department ?? "",
            localization: "TR",
          })),
        }
      }),
  }
}

const categories = () =>
  EXPENSE_CATEGORY_PAIRS.map(([title, value]) => ({
    value,
    text: title,
    localization: "TR",
    abroad: /yurtdışı|y\.dışı/i.test(`${title} ${value}`),
    people: PEOPLE.test(value),
    max: null,
  }))

const DEPARTMENTS = [...new Set(EVERYONE.map((p) => p.department))]
const unitsOf = () => {
  const own = DEPARTMENTS.indexOf(PERSONA.department)
  const code = (i) => String(1010 + i * 10)
  return {
    departments: DEPARTMENTS.map((d, i) => ({ value: `D${code(i)}`, text: d })),
    centers: DEPARTMENTS.map((d, i) => ({ value: `M${code(i)}`, text: `${d} · Genel` })),
    own: { center: `M${code(own)}` },
    failed: false,
  }
}

// ───────── yazmalar ─────────
function leaveOf(body) {
  const type = text(body.type)
  const start = dayOf(body.start)
  const end = dayOf(body.end)
  if (!LEAVE_CODES.has(type)) return { error: "type" }
  if (!start || !end || start > end) return { error: "dates" }
  if ((end - start) / DAY_MS > MAX_SPAN_DAYS) return { error: "span" }
  const half = body.half == null || body.half === "" ? null : body.half
  if (half && (!HALF_TIME[half] || start.getTime() !== end.getTime())) return { error: "half" }
  const days = half ? 0.5 : weekdaysBetween(start, end)
  const row = {
    id: newLeaveId(),
    personnel: MY_PN,
    start: `${body.start}T00:00:00Z`,
    end: `${body.end}T00:00:00Z`,
    type,
    days,
    hours: half ? 4 : days * 8,
    ...DRAFT,
    description: "İzin talep ediyorum.",
  }
  if (half) [row.startTime, row.endTime] = HALF_TIME[half]
  return { row }
}

function advanceOf(body) {
  const date = text(body.date).slice(0, 10)
  const amount = Number(body.amount)
  const currency = text(body.currency || "TRY").toUpperCase()
  const purpose = text(body.purpose)
  const destination = text(body.destination)
  const company = text(body.company || COMPANY).toUpperCase()
  const payment = Number(body.payment)
  const undocumented = Number(body.undocumented)
  const rate = body.rate == null || body.rate === "" ? null : Number(body.rate)
  if (!dayOf(date)) return { error: "date" }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) return { error: "amount" }
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "currency" }
  if (!PURPOSES.has(purpose)) return { error: "purpose" }
  if (!destination || [...destination].length > 255) return { error: "destination" }
  if (!CHOICE.has(payment)) return { error: "payment" }
  if (!CHOICE.has(undocumented)) return { error: "document" }
  if (rate !== null && !(rate > 0)) return { error: "rate" }
  return {
    row: {
      date: `${date}T00:00:00Z`,
      purpose,
      location: destination,
      amount,
      currency,
      paymentMode: payment,
      paymentModeLabel: payment === CASH ? "Case" : "Bank",
      undocumented,
      undocumentedLabel: undocumented === CASH ? "Yes" : "No",
      targetCompany: company,
      ...(rate ? { rate } : {}),
    },
  }
}

function lineOf(body) {
  const costType = text(body.costType)
  const date = text(body.date).slice(0, 10)
  const amount = Number(body.amount)
  const currency = text(body.currency || "TRY").toUpperCase()
  const location = Number(body.location)
  const people = Number.parseInt(text(body.people || 1), 10)
  if (!costType) return { error: "costType" }
  if (!dayOf(date)) return { error: "date" }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) return { error: "amount" }
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "currency" }
  if (!CHOICE.has(location)) return { error: "location" }
  return {
    row: {
      date: `${date}T00:00:00Z`,
      category: costType,
      amount,
      currency,
      amountMst: round(amount * (RATES[currency] ?? 1)),
      explanation: text(body.note),
      vendor: text(body.firm),
      receipt: text(body.receipt),
      costLocation: location,
      costLocationLabel: location === ABROAD ? "Abroad" : "Domestic",
      people: String(people >= 1 ? people : 1),
      costCenter: text(body.costCenter),
      department: text(body.department),
    },
  }
}

const ownExpense = (s, number) => (s.expenseOwner.has(number) ? { other: true } : (s.headers[number] ?? null))

function submit(s, body) {
  const kind = text(body.kind)
  if (kind === "leave") {
    const row = s.leaves.find((r) => recIdOf(r.id) === Number(body.id))
    if (!row) return bad("owner", 403)
    if (!isDraft(row)) return bad("state", 403)
    Object.assign(row, { status: STATUS_PENDING.value, statusLabel: STATUS_PENDING.label })
    s.sentAt.set(row.id, Date.now())
    return ok({ ok: true })
  }
  const number = text(body.number)
  const row = kind === "advance" ? s.advances.find((r) => r.number === number) : ownExpense(s, number)
  if (!row) return bad("owner", 403)
  if (row.other) return ok({ ok: true })
  if (!isDraft(row)) return bad("state", 403)
  Object.assign(row, SENT)
  s.sentAt.set(number, Date.now())
  return ok({ ok: true })
}

/** `op` → `{ status, body }`. */
export function handleV2(s, op, query, body) {
  switch (op) {
    case "v2-categories":
      return ok({ rows: categories() }, 200)
    case "v2-drafts":
      return ok(drafts(s), 200)
    case "v2-units":
      return ok(unitsOf(), 200)
    case "v2-dimension":
      return ok({ missing: false, company: COMPANY }, 200)
    case "v2-leave": {
      const { row, error } = leaveOf(body)
      if (error) return bad(error)
      s.leaves.push(row)
      return ok({ id: recIdOf(row.id), days: row.days, hours: row.hours })
    }
    case "v2-leave-delete": {
      const i = s.leaves.findIndex((r) => recIdOf(r.id) === Number(body.id))
      if (i < 0) return bad("owner", 403)
      if (!/not submitted|reject|cancel/i.test(s.leaves[i].statusLabel)) return bad("state", 403)
      s.leaves.splice(i, 1)
      return ok({ ok: true })
    }
    case "v2-advance": {
      const { row, error } = advanceOf(body)
      if (error) return bad(error)
      const number = `AVN-${String(++s.seq.advance).padStart(6, "0")}`
      s.advances.push({ number, note: "İş avansı talep ediyorum.", ...DRAFT, ...row })
      return ok({ number })
    }
    case "v2-advance-update":
    case "v2-advance-delete": {
      const i = s.advances.findIndex((r) => r.number === text(body.number))
      if (i < 0) return bad("owner", 403)
      if (!isDraft(s.advances[i])) return bad("state", 403)
      if (op === "v2-advance-delete") s.advances.splice(i, 1)
      else {
        const { row, error } = advanceOf(body)
        if (error) return bad(error)
        Object.assign(s.advances[i], row)
      }
      return ok({ ok: true })
    }
    case "v2-expense": {
      const owner = lower(body.owner) || lower(PERSONA.mail)
      const mine = MY_ALIASES.includes(owner)
      if (!mine && !s.owners.some((r) => activeOwner(r) && lower(r.delegator) === owner)) return bad("owner", 403)
      const title = text(body.title)
      if (!title || [...title].length > 100) return bad("title")
      const number = `HRMS-${String(++s.seq.expense).padStart(6, "0")}`
      // Başkası adına açılan masraf onun kaydı: benim listeme girmez.
      if (!mine) s.expenseOwner.set(number, owner)
      else
        s.headers[number] = {
          number,
          ...DRAFT,
          reportDate: dvDate(new Date()),
          explanation: title,
          sourceCompany: COMPANY,
          targetCompany: text(body.company).toUpperCase() || COMPANY,
        }
      return ok({ number })
    }
    case "v2-expense-update":
    case "v2-expense-delete": {
      const number = text(body.number)
      const row = ownExpense(s, number)
      if (!row) return bad("owner", 403)
      if (row.other) return ok({ ok: true })
      if (!isDraft(row)) return bad("state", 403)
      if (op === "v2-expense-delete") {
        delete s.headers[number]
        s.lines = s.lines.filter((l) => l.number !== number)
      } else {
        const title = text(body.title)
        if (!title) return bad("title")
        Object.assign(row, { explanation: title, targetCompany: text(body.company).toUpperCase() || row.targetCompany })
      }
      return ok({ ok: true })
    }
    case "v2-line": {
      const number = text(body.number)
      const head = ownExpense(s, number)
      if (!head) return bad("owner", 403)
      const { row, error } = lineOf(body)
      if (error) return bad(error)
      const id = 5637190000 + ++s.seq.line
      if (!head.other) s.lines.push({ number, company: COMPANY, order: id, ...row })
      return ok({ id })
    }
    case "v2-line-update":
    case "v2-line-delete": {
      const i = s.lines.findIndex((l) => l.order === Number(body.id))
      if (i < 0) return bad("owner", 403)
      if (!isDraft(s.headers[s.lines[i].number])) return bad("state", 403)
      if (op === "v2-line-delete") s.lines.splice(i, 1)
      else {
        const { row, error } = lineOf(body)
        if (error) return bad(error)
        Object.assign(s.lines[i], row)
      }
      return ok({ ok: true })
    }
    case "v2-file": {
      if (!ownExpense(s, text(body.number))) return bad("owner", 403)
      if (!text(body.base64)) return bad("size")
      return ok({ ok: true })
    }
    case "v2-submit":
      return submit(s, body)
  }
  return { status: 404, body: { error: "unknown" } }
}
