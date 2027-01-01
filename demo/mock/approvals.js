// Onaylarım'ın sahtesi (`approvals`, `approvals-history`, `approvals-act`) ve kendi kaydımın iş akışı
// (`waiting`, `record-history`). İşler Ömer'in ekibinden gelir; onaylanan, reddedilen ya da devredilen
// iş oturum boyunca listeden düşer ve geçmişine yazılır. Tarihler "bugüne" göredir.
import { PERSONA } from "../persona.js"
import { MANAGER, byMail, byName } from "../org.js"
import { DAY, HOUR, MIN, addDays, atTime, bizAdd, dvDate, isWeekend, startOfDay } from "../time.js"

const TYPE = {
  leave: "DemoAllowanceTransSelfServiceWFType",
  expense: "DemoEmployeExpenseWFType",
  advance: "TrvCashAdvanceWFType",
  role: "DemoSelfServiceRoleRequestsWFType",
}
const ACTIONS = {
  leave: "Approve;Reject;RequestChange;Delegate;",
  expense: "Approve;Reject;RequestChange;Delegate;",
  advance: "Approve;Reject;Delegate;",
  role: "Approve;Reject;Delegate;",
}
const KNOWN = new Set(["Approve", "Reject", "RequestChange", "Delegate", "Resubmit", "Recall"])
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/

const guidOf = (block, n) => `${block}-0000-4000-8000-${String(n).padStart(12, "0")}`
const userOf = (p) => p.mail.split("@")[0]

/** `n` gün sonrasının (öncesinin) günü; hafta sonuna denk gelirse pazartesiye kayar. */
function workday(n) {
  let d = addDays(startOfDay(), n)
  while (isWeekend(d)) d = addDays(d, 1)
  return dvDate(d)
}

/** `days` gün öncesinde (eksiyse sonrasında) mesai saati; hafta sonu en yakın iş gününe çekilir. */
function office(days, hhmm) {
  let d = addDays(startOfDay(), -days)
  while (isWeekend(d)) d = addDays(d, days > 0 ? -1 : 1)
  return atTime(d, hhmm).getTime()
}

/** Bugün, `hours` saat önce (gece açılınca düne düşmez). */
const today = (hours) => Math.max(startOfDay().getTime() + 5 * MIN, Date.now() - hours * HOUR)

/** `n` gün sonrasındaki ilk pazartesiden başlayan `days` iş günlük izin. */
function weekLeave(n, days) {
  let d = addDays(startOfDay(), n)
  while (d.getDay() !== 1) d = addDays(d, 1)
  return { start: dvDate(d), end: dvDate(bizAdd(d, days - 1)), days }
}

function seeds() {
  const line = (category, off, amount, currency = "TRY") => ({ category, date: workday(off), amount, currency })
  const sum = (lines) => lines.reduce((n, l) => n + l.amount, 0)
  const expense = (purpose, lines, currency = "TRY") => ({ amount: sum(lines), currency, purpose, lines })
  return [
    {
      kind: "leave", who: "Zeynep Acar", doc: "Yıllık izin", id: "5637728114", at: today(2),
      step: "Yönetici onayı",
      summary: { leaveType: "Yıllık izin", ...weekLeave(11, 5) },
    },
    {
      kind: "expense", who: "Kaan Özdemir", doc: "Ankara bayi ziyareti", id: "HRMS-062371", at: today(5),
      step: "Yönetici onayı",
      summary: expense("Ankara bayi ziyareti", [
        line("Konaklama (Yurtiçi)", -6, 3900), line("Yemek (Yurtiçi)", -6, 1240), line("Ulaşım (Yurtiçi)", -5, 700),
        line("Taşıt akaryakıt", -5, 1000),
      ]),
    },
    {
      kind: "advance", who: "Onur Polat", doc: "Hannover fuar seyahati", id: "AVN-000437", at: office(1, "14:35"), due: office(-2, "17:00"),
      step: "Yönetici onayı", note: "Döviz avansı; ödeme banka hesabına yapılacak.",
      summary: { amount: 1200, currency: "EUR", purpose: "Fuar" },
    },
    {
      kind: "role", who: "Melis Sarıçam", doc: "Satış raporları okuyucusu", id: "RR-02291", at: office(2, "11:10"),
      step: "Rol sahibi onayı",
      summary: { role: "Satış raporları okuyucusu" },
    },
    {
      kind: "leave", who: "Derya Çelik", doc: "Yarım gün izin", id: "5637728087", at: office(4, "09:25"),
      step: "Yönetici onayı",
      summary: { leaveType: "Yıllık izin", start: workday(4), end: workday(4), days: 0.5 },
    },
    {
      kind: "expense", who: "Gizem Tunç", doc: "Müşteri memnuniyeti eğitimi", id: "HRMS-062356", at: office(5, "16:05"), due: office(1, "17:00"),
      step: "Yönetici onayı",
      summary: expense("Müşteri memnuniyeti eğitimi", [line("Eğitim giderleri", -10, 1900), line("Kırtasiye", -9, 450)]),
    },
    {
      kind: "expense", who: PERSONA.displayName, doc: "Bursa ekip çalışması", id: "HRMS-062338", at: office(8, "15:10"), sent: office(11, "10:05"),
      step: "Masraf sahibine dönüş", note: "Yemek fişi okunmuyor; yeniden ekleyip gönderir misin?", returned: true,
      summary: expense("Bursa ekip çalışması", [
        // Aynı masraf `hr.js`te de var: günler kaydırılmaz.
        { ...line("Yemek (Yurtiçi)", 0, 860), date: dvDate(addDays(startOfDay(), -14)) },
        { ...line("Ulaşım (Yurtiçi)", 0, 340), date: dvDate(addDays(startOfDay(), -13)) },
      ]),
    },
    {
      kind: "advance", who: "Zeynep Acar", doc: "İzmir müşteri ziyareti", id: "AVN-000429", at: office(9, "11:20"),
      due: office(3, "17:00"), step: "Yönetici onayı",
      summary: { amount: 4500, currency: "TRY", purpose: "Müşteri Ziyareti" },
    },
  ]
}

const iso = (t) => new Date(t).toISOString()
const NO_DATE = "1900-01-01T00:00:00Z"

let trackSeq = 5637900000
/** Geçmiş satırı (`WireHistory`). `p`: işi yapan kişi. */
const step = (type, name, p, at, comment = "", message = "") => ({
  id: ++trackSeq,
  type,
  name,
  userId: p ? userOf(p) : "",
  user: p ? p.displayName : "",
  email: p ? p.mail : "",
  at: iso(at),
  comment,
  message,
})

function build() {
  const me = byMail(PERSONA.mail)
  return seeds().map((s, n) => {
    const who = byName(s.who)
    const correlationId = guidOf("5a1c0002", n + 1)
    const assigned = s.at
    const sent = s.sent ?? assigned - 20 * MIN
    const item = {
      id: guidOf("5a1c0001", n + 1),
      recId: 5637810000 + n,
      correlationId,
      itemType: s.returned ? "Return" : "WorkItem",
      workflowType: TYPE[s.kind],
      subject: `${s.doc} – ${s.who}`,
      instruction: s.note ?? "",
      step: s.step,
      document: s.doc,
      documentId: s.id,
      company: "TYTC",
      instance: `WF-${String(118400 + n * 7).padStart(8, "0")}`,
      assigned: iso(assigned),
      due: s.due == null ? NO_DATE : iso(s.due),
      originator: userOf(who),
      originatorName: s.who,
      originatorEmail: who.mail,
      actions: s.returned ? "Resubmit;" : ACTIONS[s.kind],
    }
    const history = [step("Submission", "Gönderildi", who, sent)]
    if (s.returned) {
      history.push(step("Creation", "Yönetici onayı", MANAGER, sent + MIN))
      history.push(step("RequestChange", "Yönetici onayı", MANAGER, assigned - MIN, s.note))
    }
    history.push(step("Creation", s.step, me, assigned))
    return { item, summary: s.summary, history, open: true }
  })
}

const flowsOf = (ctx) => (ctx.approvals ??= build())
const bad = (reason, status = 400) => ({ status, body: { error: "bad", reason } })
const same = (a, b) => String(a ?? "").toLowerCase() === String(b ?? "").toLowerCase()

export function readApprovals(ctx) {
  const rows = flowsOf(ctx)
    .filter((f) => f.open)
    .map(({ item, summary }) => ({ item, summary }))
    .sort((a, b) => b.item.assigned.localeCompare(a.item.assigned))
  return { status: 200, body: { rows } }
}

export function readApprovalHistory(ctx, query) {
  const flow = flowsOf(ctx).find((f) => same(f.item.correlationId, query.get("correlation")))
  if (!flow) return bad("correlation")
  return { status: 200, body: { rows: [...flow.history].reverse(), closed: !flow.open } }
}

const RESULT = {
  Approve: "Onaylandı",
  Reject: "Reddedildi",
  RequestChange: "Değişiklik istendi",
  Delegate: "Devredildi",
  Resubmit: "Yeniden gönderildi",
  Recall: "Geri çekildi",
}
const TRACK = {
  Approve: "Approval",
  Reject: "Rejection",
  RequestChange: "RequestChange",
  Delegate: "Delegation",
  Resubmit: "Resubmission",
  Recall: "Recalled",
}

export function actOnApproval(ctx, body) {
  const action = String(body.Action ?? "")
  const comment = String(body.Comment ?? "").trim()
  if (!KNOWN.has(action)) return bad("action")
  if ((action === "Reject" || action === "RequestChange") && !comment) return bad("comment")
  const target = String(body.TargetEmail ?? "").toLowerCase()
  if (action === "Delegate" && !EMAIL.test(target)) return bad("target")
  const flow = flowsOf(ctx).find((f) => f.open && same(f.item.id, body.WorkItemId))
  if (!flow) return bad("owner", 403)
  const me = byMail(PERSONA.mail)
  const now = Date.now()
  flow.open = false
  flow.history.push(step(TRACK[action], flow.item.step, me, now, comment))
  if (action === "Delegate") {
    const to = byMail(target)
    if (to) flow.history.push(step("Creation", flow.item.step, to, now + 1000))
  } else if (action === "Approve" || action === "Reject") flow.history.push(step("Completion", "Tamamlandı", null, now + 1000))
  else if (action === "Resubmit") flow.history.push(step("Creation", "Yönetici onayı", MANAGER, now + 1000))
  const result = `${RESULT[action]}: ${flow.item.document}`
  return { status: 201, body: { ok: true, result }, documentId: flow.item.documentId }
}

// ───────── kendi kaydım: onay kimde, neler oldu ─────────

/** Onaylarım'da duran kendi kaydımın akışı (geri dönen masraf); orada yoksa `null`. */
export function returnedFlow(ctx, number) {
  const flow = flowsOf(ctx).find((f) => f.item.itemType === "Return" && f.item.documentId === number)
  if (!flow) return null
  const last = flow.history.at(-1)
  const waiting = last.type === "Creation" ? [{ name: last.user, email: last.email, since: last.at }] : []
  return { rows: [...flow.history].reverse(), waiting }
}

/** Kaydın akışı durumundan kurulur. `at`: kaydın tarihi, `sentAt`: bu oturumda gönderildiyse anı. */
export function recordFlow(kind, label, at, sentAt = null) {
  const me = byMail(PERSONA.mail)
  const finance = byName("Can Yıldız")
  const s = String(label ?? "").toLowerCase()
  if (/not submitted/.test(s)) return { rows: [], waiting: [] }
  const now = Date.now()
  // Kaydın günü ileride olabilir (izin): gönderim bugünden önce kalır.
  const pending = /first manager|pending|submitted|bekliyor/.test(s)
  const twoDaysAgo = addDays(startOfDay(), -2).getTime() + 10 * HOUR
  const recent = Math.max(at, twoDaysAgo)
  const waitingSince = recent <= now ? recent : kind === "leave" ? twoDaysAgo : now - 2 * HOUR
  const sent = sentAt ?? (pending ? waitingSince : Math.min(at, now - 6 * DAY) - 2 * DAY)
  const rows = [
    step("Submission", "Gönderildi", me, sent),
    step("Creation", "Yönetici onayı", MANAGER, sent + 60_000),
  ]
  if (pending)
    return {
      rows: rows.reverse(),
      waiting: [{ name: MANAGER.displayName, email: MANAGER.mail, since: iso(sent + 60_000) }],
    }
  rows.push(step("Approval", "Yönetici onayı", MANAGER, sent + 6 * HOUR, kind === "leave" ? "İyi tatiller." : "Uygundur."))
  if (kind !== "leave") {
    rows.push(step("Creation", "Finans onayı", finance, sent + 6 * HOUR + 60_000))
    rows.push(step("Approval", "Finans onayı", finance, sent + DAY + 2 * HOUR))
  }
  rows.push(step("Completion", "Tamamlandı", null, sent + DAY + 7 * HOUR))
  return { rows: rows.reverse(), waiting: [] }
}
