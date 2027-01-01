import { adminDv as dvApi } from "./tyroService"


const SET = "tyro_tradeusersecurities"
export const TRADE_SYNC_FAILED = "tyro:trade-sync-failed"
const TRADE_APP = "tyrotrade"

const norm = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()
const quote = (v) => String(v).replace(/'/g, "''")

export function hasTradeApp(apps) {
  return (apps ?? []).some((a) => norm(a) === TRADE_APP)
}

async function findRows(upn) {
  const key = norm(upn)
  if (!key) return []
  const data = await dvApi(
    `/${SET}?$select=tyro_tradeusersecurityid&$filter=tyro_useremail eq '${quote(key)}'`,
  )
  return data?.value ?? []
}

export async function ensureTradeRow(upn) {
  const key = norm(upn)
  if (!key || (await findRows(key)).length) return
  await dvApi(`/${SET}`, { method: "POST", body: JSON.stringify({ tyro_useremail: key }) })
}

export async function removeTradeRow(upn) {
  for (const r of await findRows(upn)) {
    await dvApi(`/${SET}(${r.tyro_tradeusersecurityid})`, { method: "DELETE" })
  }
}

export async function moveTradeRow(fromUpn, toUpn) {
  const [from, to] = [norm(fromUpn), norm(toUpn)]
  if (!from || !to || from === to) return
  const old = await findRows(from)
  if (!old.length) return ensureTradeRow(to)
  if ((await findRows(to)).length) return removeTradeRow(from)
  await dvApi(`/${SET}(${old[0].tyro_tradeusersecurityid})`, {
    method: "PATCH",
    body: JSON.stringify({ tyro_useremail: to }),
  })
}

async function guard(work) {
  try {
    await work()
  } catch (err) {
    console.error("[tyroTrade eşitleme]", err)
    window.dispatchEvent(
      new CustomEvent(TRADE_SYNC_FAILED, { detail: String(err?.message ?? err).slice(0, 240) }),
    )
  }
}

export function syncTradeAccess(before, after) {
  const had = before ? hasTradeApp(before.apps) : false
  const has = after ? hasTradeApp(after.apps) : false
  return guard(async () => {
    if (had && has && norm(before.upn) !== norm(after.upn))
      return moveTradeRow(before.upn, after.upn)
    if (!had && has) return ensureTradeRow(after.upn)
    if (had && !has) return removeTradeRow(before.upn)
  })
}
