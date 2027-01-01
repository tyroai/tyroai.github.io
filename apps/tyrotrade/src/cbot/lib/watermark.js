import { TYRO_BOX, TYRO_PATHS } from "./tyroLogo"

export const WATERMARK_ALPHA = 0.07

export function drawTYRO(ctx, x, y, width, alpha = WATERMARK_ALPHA) {
  const k = width / TYRO_BOX.w
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.scale(k, k)
  for (const p of TYRO_PATHS) {
    ctx.fillStyle = p.fill
    ctx.fill(new Path2D(p.d))
  }
  ctx.restore()
}

export function drawWatermark(ctx, { x, y, w, h }, alpha = WATERMARK_ALPHA) {
  const width = Math.min(w * 0.5, ((h * 0.6) / TYRO_BOX.h) * TYRO_BOX.w)
  if (width < 40) return
  const height = (width / TYRO_BOX.w) * TYRO_BOX.h
  drawTYRO(ctx, x + (w - width) / 2, y + (h - height) / 2, width, alpha)
}

