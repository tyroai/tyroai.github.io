
export const EASE = [0.22, 1, 0.36, 1]

export const INTRO = {
  duration: 2.9,
  times: [0, 0.36, 0.58, 1],
  textAt: 1.75,
}

export const HANDOFF = {
  chrome: 0.22,
  center: 0.45,
  scrambleMs: 2380,
}
export const HANDOFF_MS = Math.round(HANDOFF.center * 1000) + HANDOFF.scrambleMs

const HIDDEN = { opacity: 0, y: 10, filter: "blur(4px)" }
const SHOWN = { opacity: 1, y: 0, filter: "blur(0px)" }
const GONE = { opacity: 0, y: -8, filter: "blur(6px)" }

export function reveal(reduce, at, leaving) {
  if (leaving)
    return {
      animate: reduce ? { opacity: 0 } : GONE,
      transition: { duration: HANDOFF.chrome, ease: EASE },
    }
  if (reduce) return { initial: false, animate: SHOWN }
  return {
    initial: HIDDEN,
    animate: SHOWN,
    transition: { duration: 1, delay: at, ease: EASE },
  }
}

export function wordReveal(reduce, at, index) {
  if (reduce) return { initial: false, animate: SHOWN }
  return {
    initial: { opacity: 0, y: "0.3em", filter: "blur(6px)" },
    animate: SHOWN,
    transition: { duration: 0.9, delay: at + 0.05 * index, ease: EASE },
  }
}
