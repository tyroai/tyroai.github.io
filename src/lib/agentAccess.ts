import { errorCause } from "@/lib/errorCause"

const DENIED =
  /HTTP 403|\b(?:forbidden|access ?denied|not ?authori[sz]ed|unauthori[sz]ed access)\b/i

export function isAgentAccessDenied(error: unknown): boolean {
  return DENIED.test(errorCause("copilot", error))
}
