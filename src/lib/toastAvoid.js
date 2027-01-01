
const EDGE = 24
const CARD_W = 470
const STACK_H = 200
const GAP = 12
const SCREEN_GUTTER = 16
const MOBILE_MAX = 600

const zones = new Map()

export function registerToastAvoid(el, side) {
  zones.set(el, side)
  return () => zones.delete(el)
}

function onScreen(r, vw, vh) {
  return r.width > 0 && r.height > 0 && r.left < vw && r.right > 0 && r.top < vh && r.bottom > 0
}

export function stackInsets({ vw, vh, zones: list }) {
  const mobile = vw <= MOBILE_MAX
  const cardW = Math.min(CARD_W, vw - 2 * SCREEN_GUTTER)

  let right = 0
  if (!mobile) {
    for (const { side, rect } of list) {
      if (side !== "right" || !onScreen(rect, vw, vh)) continue
      const shift = Math.round(vw - rect.left)
      if (vw - EDGE - shift - cardW >= SCREEN_GUTTER) right = Math.max(right, shift)
    }
  }

  const colRight = mobile ? vw : vw - EDGE - right
  const colLeft = mobile ? 0 : colRight - cardW
  let bottom = 0
  for (const { side, rect } of list) {
    if (side !== "bottom" || !onScreen(rect, vw, vh)) continue
    const hits = rect.right > colLeft && rect.left < colRight && rect.bottom > vh - EDGE - STACK_H
    if (hits) bottom = Math.max(bottom, Math.round(vh - rect.top + GAP))
  }
  return { right, bottom }
}

export function placeToastStack() {
  if (typeof window === "undefined") return
  const list = [...zones].map(([el, side]) => ({ side, rect: el.getBoundingClientRect() }))
  const { right, bottom } = stackInsets({
    vw: window.innerWidth,
    vh: window.innerHeight,
    zones: list,
  })
  const style = document.documentElement.style
  style.setProperty("--toast-avoid-right", `${right}px`)
  style.setProperty("--toast-avoid-bottom", `${bottom}px`)
}
