
export type OneNoteFailureKind = "tooBig" | "busy" | "drive" | "network" | "other"

const TOO_BIG = new Set(["20266", "10008", "10013", "30103", "504", "408", "timeout"])
const DRIVE = new Set(["30105", "30106", "30108", "30101", "30104"])
const BUSY = new Set(["429", "503", "20166", "10003", "10007", "10002", "10015", "10014"])

export function failureKind(detail: string | undefined | null): OneNoteFailureKind {
  const codes: string[] = String(detail ?? "").match(/\d{3,5}|timeout|network/g) ?? []
  if (codes.some((c) => TOO_BIG.has(c))) return "tooBig"
  if (codes.some((c) => DRIVE.has(c))) return "drive"
  if (codes.some((c) => BUSY.has(c))) return "busy"
  if (codes.includes("network")) return "network"
  return "other"
}

export const BIG_ACCOUNT_CODES: ReadonlySet<string> = new Set(["20266", "10008", "10013", "30103"])
