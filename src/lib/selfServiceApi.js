import { ymd } from "@/lib/leaveDays"
import { readEmploymentService, readLeaveService } from "@/lib/leaveService"
import { dropMirrorAdvances } from "@/lib/advanceSource"
import { toAdvance, toBalance, toExpenses, toLeave } from "@/lib/selfServiceModel"
import { splitLeaves } from "@/lib/selfServiceSanity"
import { recIdOf } from "@/lib/selfServiceLeaveFlow"
import { toDelegations, userIdOf } from "@/lib/selfServiceDelegations"
import { SelfServiceError } from "@/lib/selfServiceError"
import { toEmployment } from "@/lib/selfServiceProfile"


export const HISTORY_TOP = 500

export { SelfServiceError }

export function aliasesOf(account) {
  const out = [account?.username, account?.idTokenClaims?.email]
  return [...new Set(out.filter(Boolean).map((s) => s.trim().toLowerCase()))]
}

export function dropPartialReport(rows) {
  const last = rows.at(-1)?.number
  const rest = rows.filter((r) => r.number !== last)
  return rest.length ? rest : rows
}

const MAIN = ["balance", "leaves", "expenses", "advances"]

async function service(account, params) {
  const srv = await readLeaveService(account, params)
  if (!srv) throw new SelfServiceError("error", "görevli · unavailable")
  if (!srv.ok) throw srv.error
  return srv
}

export async function fetchSelfService(account) {
  const srv = await service(account, { view: "full" })
  const worker = srv.worker
  if (!worker) return { worker: null }
  const failed = []
  const truncated = []
  const denied = {}
  const errors = {}
  let firstDenied = null
  const guard = (name, p) =>
    p.catch((err) => {
      if (err?.kind === "denied") {
        denied[name] = err.message
        firstDenied ??= err
      }
      errors[name] = err?.message || "unknown"
      failed.push(name)
      return null
    })
  const rowsOf = (name, res) => {
    if (res?.more) truncated.push(name)
    return res ? res.rows : null
  }

  const uid = userIdOf(worker.alias)
  const [balance, leavePage, expensePage, advancePage, delegationRows] = await Promise.all(
    ["balance", "leaves", "expenses", "advances", "delegations"].map((name) =>
      guard(name, srv.section(name)),
    ),
  )
  if (firstDenied && MAIN.every((name) => failed.includes(name))) throw firstDenied
  const leaves = rowsOf("leaves", leavePage)
  const advanceRows = rowsOf("advances", advancePage)
  const advances = advanceRows ? dropMirrorAdvances(advanceRows) : advanceRows
  let expenseRows = rowsOf("expenses", expensePage)
  if (expensePage?.more) expenseRows = dropPartialReport(expenseRows)

  const numbers = [...new Set((expenseRows ?? []).map((r) => r.number).filter(Boolean))]
  const recOf = (r) => recIdOf(r.id)
  const status = numbers.length
    ? await guard("expenseStatus", srv.section("expenseHeaders"))
    : { headers: {} }
  const flows = srv.flows()
  if (status?.partial) failed.push("expenseStatus")

  const leaveSplit = leaves
    ? splitLeaves(leaves.map((r) => toLeave(r, flows.get(recOf(r)) ?? null)))
    : null
  return {
    worker,
    balance: balance ? toBalance(balance[0]) : null,
    leaves: leaveSplit ? leaveSplit.ok : null,
    suspect: { leaves: leaveSplit?.suspect ?? [] },
    expenses: expenseRows ? toExpenses(expenseRows, status?.headers ?? {}) : null,
    advances: advances ? advances.map(toAdvance) : null,
    delegations: delegationRows ? toDelegations(delegationRows, uid) : null,
    failed,
    truncated,
    denied,
    errors,
  }
}

export async function fetchLeaveSummary(account, { now = new Date() } = {}) {
  const srv = await service(account, { view: "summary", from: ymd(now) })
  const worker = srv.worker
  if (!worker) return { worker: null }
  const failed = []
  let firstDenied = null
  const guard = (name, p) =>
    p.catch((err) => {
      if (err?.kind === "denied") firstDenied ??= err
      failed.push(name)
      return null
    })
  const [balance, leavePart] = await Promise.all([
    guard("balance", srv.section("balance")),
    guard("leaves", srv.section("leaves")),
  ])
  if (firstDenied && failed.length === 2) throw firstDenied
  const leaveRows = Array.isArray(leavePart) ? leavePart : (leavePart?.rows ?? null)
  const recOf = (r) => recIdOf(r.id)
  const flows = leaveRows ? srv.flows() : null
  const split = leaveRows
    ? splitLeaves(leaveRows.map((r) => toLeave(r, flows?.get(recOf(r)) ?? null)))
    : null
  return {
    worker,
    balance: balance ? toBalance(balance[0]) : null,
    leaves: split ? split.ok : null,
    failed,
  }
}

export async function fetchEmployment() {
  const rows = await readEmploymentService()
  if (!rows) throw new SelfServiceError("error", "görevli · unavailable")
  return toEmployment(rows)
}
