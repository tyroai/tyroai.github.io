import { useState } from "react"

function scroller(el) {
  for (let n = el?.parentElement; n; n = n.parentElement) {
    const y = getComputedStyle(n).overflowY
    if ((y === "auto" || y === "scroll") && n.scrollHeight > n.clientHeight) return n
  }
  return null
}

export function usePhoneSteps({ kind, mobile, bodyRef }) {
  const stepped = mobile && (kind === "leave" || kind === "advance")
  const [step, setStep] = useState("form")
  const go = (to) => {
    setStep(to)
    requestAnimationFrame(() => scroller(bodyRef.current)?.scrollTo({ top: 0 }))
  }
  return {
    stepped,
    step: stepped ? step : null,
    first: stepped && step === "form",
    next: () => go("summary"),
    back: () => go("form"),
  }
}
