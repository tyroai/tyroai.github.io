export function rovingIndex(key, at, count, rtl = false) {
  if (count < 1) return -1
  const last = count - 1
  const next = rtl ? "ArrowLeft" : "ArrowRight"
  const prev = rtl ? "ArrowRight" : "ArrowLeft"
  if (key === next || key === "ArrowDown") return at >= last ? 0 : at + 1
  if (key === prev || key === "ArrowUp") return at <= 0 ? last : at - 1
  if (key === "Home") return 0
  if (key === "End") return last
  return -1
}

export const isRtl = (el) => Boolean(el) && getComputedStyle(el).direction === "rtl"
