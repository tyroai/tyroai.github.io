export const SEEN_ONE_BY_ONE = 2
export const TWIN_LINES = 2

export function warningCount(info) {
  const seen = info.submitted?.length ?? 0
  return (
    (info.future.length ? 1 : 0) +
    (seen > SEEN_ONE_BY_ONE ? 1 : seen) +
    Math.min(info.duplicates.length, TWIN_LINES)
  )
}

export const attentionCount = (info) => info.missing.length + warningCount(info)
