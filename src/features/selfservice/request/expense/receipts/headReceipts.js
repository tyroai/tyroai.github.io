
export const receiptsId = (idBase) => `${idBase}-receipts`
export const receiptsAddId = (idBase) => `${idBase}-receipts-add`
export const receiptsCameraId = (idBase) => `${idBase}-receipts-camera`
export const receiptsPickId = (idBase) => `${idBase}-receipts-pick`

const later = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn))
const calm = () => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)

export function revealHeadReceipts(idBase) {
  later(() => {
    const bar = document.getElementById(receiptsId(idBase))
    if (!bar) return
    const box = bar.closest(".overflow-y-auto")?.getBoundingClientRect()
    const at = bar.getBoundingClientRect()
    if (box && at.top >= box.top && at.bottom <= box.bottom) return
    bar.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" })
  })
}

export function openHeadReceipts(idBase) {
  document.getElementById(receiptsAddId(idBase))?.click()
  later(() => {
    const add = document.getElementById(receiptsAddId(idBase))
    add?.focus({ preventScroll: true })
    add?.scrollIntoView({ block: "nearest" })
  })
}
