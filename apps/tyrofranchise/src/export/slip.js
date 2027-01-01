// Fişin görseli: ekrandaki kâğıdın aynısı, SVG'den PNG'ye
import { dayLong, moneyFull, slug, svgToPng } from "@tyro/ui"
import { PAY_STATES } from "@/state/index.js"

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), DOT = { good: "#0f8a5f", light: "#b02a63", bad: "#c2410c" }
export async function slipPng(p) {
  const lines = [[`${p.pkgName}, ${p.plan.toLocaleLowerCase("tr")}, ${p.kind.toLocaleLowerCase("tr")}`, moneyFull(p.net)], ["KDV", moneyFull(p.vat)], ["Ödeme yolu", p.way], ...(p.refund ? [["İade", dayLong(p.refund)]] : [])]
  const W = 480, X = 64, R = W - 64, top = 208, end = top + lines.length * 30, H = end + 116, teeth = Array.from({ length: 23 }, (_, i) => `L${W - 32 - (i + 1) * ((W - 64) / 23)} ${H - 40 + (i % 2 ? 0 : 9)}`).join("")
  const t = (x, y, s, o = "") => `<text x="${x}" y="${y}" ${o}>${esc(s)}</text>`, grey = 'fill="#6d6d7b"', far = 'text-anchor="end"'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Onest Variable, sans-serif" font-size="14" fill="#0f0f16"><defs><linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#f6f5f8"/></linearGradient><filter id="g" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#2a1020" flood-opacity=".16"/></filter></defs><rect width="${W}" height="${H}" fill="#fdf1f6"/><path filter="url(#g)" fill="url(#k)" d="M32 32H${W - 32}V${H - 40}${teeth}V32Z"/>
    ${t(X, 70, p.code, `${grey} font-size="12.5"`)}${t(R, 70, dayLong(p.date), `${far} ${grey} font-size="12.5"`)}${t(X, 128, moneyFull(p.gross), `font-size="42" font-weight="340" letter-spacing="-1.6"${p.state === "iade" ? ' text-decoration="line-through"' : ""}`)}${t(X, 156, p.biz, 'font-weight="540"')}${t(R, 156, p.dealerName, `${far} ${grey}`)}
    <path d="M${X} 180H${R}M${X} ${end}H${R}" stroke="#cfcfd8" stroke-dasharray="4 4"/>${lines.map(([a, b], i) => t(X, top + i * 30, a, grey) + t(R, top + i * 30, b, far)).join("")}
    <circle cx="${X + 4}" cy="${end + 27}" r="4" fill="${DOT[PAY_STATES[p.state].tone]}"/>${t(X + 16, end + 32, PAY_STATES[p.state].label)}${t(R, end + 32, "tyro franchise", `${far} ${grey} font-size="12.5"`)}</svg>`
  await svgToPng(svg, W, H) // ilk çizim yazı tipini ısıtır: yoksa harfler boş çıkabiliyor
  return svgToPng(svg, W * 3, H * 3, `fis-${slug(p.code)}.png`)
}
