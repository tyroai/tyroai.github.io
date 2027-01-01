export type V2Failure = "obo" | "timeout" | "notFound" | "state"

export function v2Failure(
  code: string | null | undefined,
  message?: string | null,
): V2Failure | null {
  const c = code ?? ""
  if (/\bobo\b|\bHTTP 401\b/.test(c) || message === "auth") return "obo"
  if (/\btimeout\b/.test(c)) return "timeout"
  if (/\bnot-found\b|\bowner\b/.test(c) || /no resources were found/i.test(message ?? ""))
    return "notFound"
  if (/\bstate\b/.test(c)) return "state"
  return null
}
