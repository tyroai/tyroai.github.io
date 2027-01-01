import { ymd } from "@/lib/leaveDays"

const DEMO_MS = 1400

export const TYPE_ALL = 200000000
export const ENABLED_YES = 200000001

export const aliasOf = (address) =>
  String(address || "")
    .split("@")[0]
    .trim()
    .toLowerCase()

export function delegatePlan({ person, start, end, email }) {
  const errors = {}
  if (!person?.address) errors.person = "needPerson"
  else if (email && aliasOf(person.address) === aliasOf(email)) errors.person = "self"
  if (!start) errors.start = "needDate"
  if (!end) errors.end = "needDate"
  if (start && end && end < start) errors.end = "endBefore"
  if (Object.keys(errors).length) return { ok: false, errors }
  return {
    ok: true,
    person: { name: person.name || person.address, address: person.address },
    start,
    end,
    record: {
      user: aliasOf(email),
      delegateTo: aliasOf(person.address),
      from: `${ymd(start)}T00:00:00Z`,
      to: `${ymd(end)}T23:59:59Z`,
      scope: TYPE_ALL,
      enabled: ENABLED_YES,
    },
  }
}

const writeRecord = async (_kind, _body, plan) =>
  (await import("@/lib/delegateService")).createDelegate({
    delegate: plan.person.address,
    start: ymd(plan.start),
    end: ymd(plan.end),
  })

export const DELEGATE_SET = "delegate"

export async function submitDelegate(plan, { onStep, demo = true, create = writeRecord } = {}) {
  onStep?.("delegate")
  if (demo) {
    await new Promise((r) => setTimeout(r, DEMO_MS))
    return { kind: "delegate", number: null, demo: true, record: plan.record }
  }
  await create(DELEGATE_SET, plan.record, plan)
  return { kind: "delegate", number: null, record: plan.record }
}
