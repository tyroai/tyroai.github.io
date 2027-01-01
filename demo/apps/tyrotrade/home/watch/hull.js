// Gemi silueti: dökme yük gemisi, yandan (merceğin gemisiyle aynı gövde). Boyu tonajından gelir. Su hattı (x, y), burun sağda.
let big, small
/** tall: küçük boyda köşk ve vinçler abartılır ki gemi uzaktan da gemi olsun */
function build(tall) {
  const put = (d, k = 1) => { const p = new Path2D(); p.addPath(new Path2D(d), new DOMMatrix([1 / 150, 0, 0, k / 150, 0, (14 - 14 * k - 33) / 150])); return p }
  return {
    body: put("M3 13L3.5 20Q4 30 12 34L16 39H130Q143 39.5 147 35.5Q149 32.5 142 30.5L150 11.5L137 12.5L136.5 17H130L128 14H116L114 17H109L107 14H95L93 17H88L86 14H74L72 17H67L65 14H53L51 17H46L44 14H32L30 17H25V13Z"),
    house: put(tall > 1.5 ? "M3 14V8H7V4H10V0H19V4H25V7.5H29V10H26V14Z" : "M5 14V5.5H9V1H12V-3H17V1H21V5H25V8H22V14Z", tall), rig: put("M48 16V2L63 8M69.5 16V2L84 8M90.5 16V2L105 8M111.5 16V2L126 8M143 12V2", tall), glass: put(tall > 1.5 ? "M11 7.6H26" : "M10.5 6.4H23", tall),
  }
}
/** Gecede gövde karanlık, ışıkları yanık: lombozlar, direk feneri ve ay ışığı alan kenar */
function lamps(g, px, near, glow) {
  const dot = (x, y, r, tone, halo) => { g.save(); g.shadowColor = halo; g.shadowBlur = near ? 12 : 8; g.fillStyle = tone; g.beginPath(); g.arc(x, y, r * px, 0, 7); g.fill(); g.fill(); g.restore() }
  dot(0.953, near ? -0.17 : -0.2, near ? 1.2 : 0.9, "#fff", "#cfe9ff")
  for (const x of near ? [0.08, 0.115, 0.15] : [0.11]) dot(x, near ? -0.165 : -0.17, near ? 1.1 : 1.3, glow ? "#ffb98a" : "#ffdf96", glow ?? "#ffb84a")
}
/** size px · ghost: adı konmamış gemi (kesik çizgi) · tone: gövde · rim: ışık · glow: altındaki kor */
export function hull(g, { x, y, size, tone, rim, ghost, paper, glow, night }) {
  const near = size > 50, { body, house, rig, glass } = near ? (big ??= build(1.3)) : (small ??= build(1.7)), px = 1 / size
  g.save(); g.translate(x - size / 2, y); g.scale(size, size); g.lineJoin = "round"; g.lineCap = "round"
  if (ghost) {
    g.fillStyle = paper; g.globalAlpha *= 0.92; g.fill(body); g.fill(house); g.globalAlpha /= 0.92
    g.setLineDash([2.4 * px, 1.9 * px]); g.lineWidth = 1.15 * px; g.strokeStyle = tone; g.stroke(body); g.stroke(house)
  } else {
    g.save(); g.shadowColor = glow ?? "rgba(10,20,40,.34)"; g.shadowBlur = glow ? 12 : 6; g.shadowOffsetX = glow ? 0 : 2; g.shadowOffsetY = glow ? 1 : 4
    g.lineWidth = (night ? 2.6 : 2) * px; g.strokeStyle = night ? "#0a0d13" : paper; g.stroke(body); g.stroke(house); g.restore()
    const steel = night ? g.createLinearGradient(0, -0.28, 0, 0.05) : null; if (steel) { steel.addColorStop(0, "#5d6f86"); steel.addColorStop(0.5, "#3d4b5d"); steel.addColorStop(1, "#1a2430") }
    g.lineWidth = Math.max(1, size * 0.014) * px; g.strokeStyle = night ? "#9fb2c9" : tone; g.stroke(rig)
    g.fillStyle = steel ?? tone; g.fill(body); g.fill(house)
    if (night) { g.lineWidth = 0.9 * px; g.strokeStyle = "rgba(214,232,252,.78)"; g.stroke(body); g.stroke(house) } else { g.strokeStyle = rim; g.lineWidth = (near ? 1.5 : 1.1) * px; g.stroke(glass) }
    g.strokeStyle = night && glow ? glow : rim; g.lineWidth = (near ? 1.4 : 1) * px; g.save(); g.globalAlpha *= 0.9; g.beginPath(); g.moveTo(0.05, -0.012); g.lineTo(0.955, -0.012); g.stroke(); g.restore()
    if (night) lamps(g, px, near, glow)
  }
  g.restore()
}
/** 15 bin tondan 58 bin tona: 26 … 35 px */
export const hullSize = (tons, k = 1) => (16 + Math.sqrt(tons / 1000) * 2.5) * k
