import { tradeCall } from "@/lib/tradeApi"
import { applyLiveData } from "./useCbotData"

export async function fetchBehindNow() {
  const out = await tradeCall("cbotRefresh", { method: "POST", body: {}, timeoutMs: 50_000 })
  await applyLiveData(out?.live)
  return out?.results ?? {}
}
