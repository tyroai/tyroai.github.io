import { STATUS } from "@/lib/graphRequest"
import type { GraphFailure } from "@/lib/graphRequest"

export const BIG_ACCOUNT_CODES: ReadonlySet<string> = new Set(["20266", "10008", "10013", "30103"])

const part = (detail: string, word: string): boolean =>
  new RegExp(`(^| · )${word}( · |$)`).test(detail)

export function isBigAccount(failure: GraphFailure): boolean {
  if (failure.status !== STATUS.error) return false
  const detail = failure.detail ?? ""
  return (
    BIG_ACCOUNT_CODES.has(failure.code ?? "") ||
    failure.httpStatus === 500 ||
    failure.httpStatus === 504 ||
    failure.httpStatus === 408 ||
    failure.error === "timeout" ||
    part(detail, "timeout") ||
    part(detail, "network")
  )
}

export function chainDetail(first?: string, then?: string): string | undefined {
  if (first && then) return `${first} · → ${then.replace(/^Graph · /, "")}`.slice(0, 220)
  return first || then || undefined
}
