// Bir ayın bileti: ay, talep sayısı ve koparma çizgisinin altında barkod. Barkodun çizgileri o ayın
// konularının payı ve rengi. Gölge pahalı olduğundan bilet bir kez çizilir, sahne resmini kullanır.
import { barsOf } from "../lib/pace"

export const W = 136
export const H = 196
const TEAR = 0.7
const ROUND = 9
const NOTCH = 6
const SHADE = 26
const PAPER = "rgb(251 250 247)"
const INK = "rgb(23 18 31)"
const SOFT = "rgb(104 98 112)"

/** Konu renkleri CSS'ten (`colors.css`), sırası `TOPIC_KEYS`. */
export function topicColors(root) {
  const dot = document.createElement("i")
  dot.style.cssText = "position:absolute;visibility:hidden;background:var(--trp-hue)"
  root.append(dot)
  const out = Array.from({ length: 9 }, (_, k) => {
    dot.dataset.topic = k
    return getComputedStyle(dot).backgroundColor
  })
  dot.remove()
  return out
}

/** Bilet biçimi, merkezi (0,0): koparma çizgisinin iki ucunda yarım daire çentik. */
export function outline(g) {
  const [x, y] = [-W / 2, -H / 2]
  const tear = y + H * TEAR
  g.beginPath()
  g.moveTo(x + ROUND, y)
  g.arcTo(-x, y, -x, y + ROUND, ROUND)
  g.arc(-x, tear, NOTCH, -Math.PI / 2, Math.PI / 2, true)
  g.arcTo(-x, -y, -x - ROUND, -y, ROUND)
  g.arcTo(x, -y, x, -y - ROUND, ROUND)
  g.arc(x, tear, NOTCH, Math.PI / 2, -Math.PI / 2, true)
  g.arcTo(x, y, x + ROUND, y, ROUND)
  g.closePath()
}

/** `face`: `{ month, year, count, unit }`. Döner: ortasından çizilecek resim. */
export function printTicket({ topics, count }, face, { colors, font, scale }) {
  const pic = document.createElement("canvas")
  pic.width = Math.ceil((W + SHADE * 2) * scale)
  pic.height = Math.ceil((H + SHADE * 2) * scale)
  const g = pic.getContext("2d")
  g.scale(scale, scale)
  g.translate(W / 2 + SHADE, H / 2 + SHADE)
  g.shadowColor = "rgb(0 0 0 / 0.36)"
  g.shadowBlur = 18 * scale
  g.shadowOffsetY = 6 * scale
  outline(g)
  g.fillStyle = PAPER
  g.fill()
  g.shadowColor = "transparent"
  const [left, right, top] = [-W / 2 + 12, W / 2 - 12, -H / 2]
  const write = (text, x, y, size, weight, color, align = "left") => {
    g.font = `${weight} ${size}px ${font}`
    g.fillStyle = color
    g.textAlign = align
    g.fillText(text, x, y)
  }
  // Yelpazede biletin yalnız sol kenarı görünür: ay solda, sayı sağda durur ki yarım okunmasın.
  write(face.month, left, top + 27, 15, 600, INK)
  write(face.year, left, top + 43, 11, 500, SOFT)
  write(face.count, right, top + 97, 29, 700, INK, "right")
  write(face.unit, right, top + 115, 12, 500, SOFT, "right")
  const tear = top + H * TEAR
  g.strokeStyle = "rgb(23 18 31 / 0.3)"
  g.lineWidth = 1.4
  g.lineCap = "round"
  g.setLineDash([0.1, 5])
  g.beginPath()
  g.moveTo(left, tear)
  g.lineTo(right, tear)
  g.stroke()
  const bars = barsOf({ topics, count })
  const step = (right - left) / bars.length
  for (const [i, topic] of bars.entries()) {
    g.fillStyle = colors[topic]
    g.fillRect(
      left + i * step,
      tear + 14,
      step * (0.45 + ((i * 7) % 5) * 0.09),
      H * (1 - TEAR) - 27,
    )
  }
  return pic
}
export const paste = (g, pic) =>
  g.drawImage(pic, -W / 2 - SHADE, -H / 2 - SHADE, W + SHADE * 2, H + SHADE * 2)
