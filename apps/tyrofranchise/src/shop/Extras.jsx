// Büyük cephenin ekleri: tabela lambaları (puanın beş parçası), bir üst kademenin hayalet katı, vitrindeki paketler.
import { num, pct } from "@tyro/ui"
import { PACKAGES } from "@/state/index.js"
import { FLOOR, GROUND } from "./house.js"

export const partText = (p) => (p.kind === "pct" ? pct(p.value) : p.kind === "gün" ? `${num(p.value)} gün önce` : num(p.value))
/** Her lamba puanın bir parçası: tam yanıyorsa payını tam almış, sönükse puan orada kaybediliyor */
export const Lamps = ({ w, parts }) => {
  const step = (w - 5) / parts.length
  return parts.map((p, i) => {
    const x = 2.5 + step * (i + 0.5), k = p.got / p.max, y = -GROUND - 0.6
    return (
      <g key={p.id} className="by-lampe" data-tip={`${p.label} ${num(p.got, 0)}/${num(p.max, 0)}, ${partText(p)}`} style={{ "--k": k }}>
        <path d={`M${x - 1.6} ${y + 1.6}L${x - Math.min(5.4, step / 2)} -33L${x + Math.min(5.4, step / 2)} -33L${x + 1.6} ${y + 1.6}Z`} fill="url(#by-spill)" className="by-cone" />
        <path d={`M${x} ${y - 5}v2.600`} className="by-arm" /><path d={`M${x - 3} ${y + 1.4}q.4-4 3-4t3 4z`} className="by-dome" /><ellipse cx={x} cy={y + 1.5} rx="2.300" ry=".85" className="by-bulb" />
        <rect x={x - step / 2} y={y - 6} width={step} height="16" fill="transparent" />
      </g>
    )
  })
}
/** Sıradaki kademe: kaç koşul tamamsa o kadar tuğla dizilmiş kat */
export const NextFloor = ({ w, h, next }) => {
  const ok = next.checks.filter((c) => c.ok).length, n = next.checks.length, y = -h - 1.5
  return (
    <g className="by-next" data-ready={next.ready || undefined} data-tip={next.ready ? `${next.next} için hazır` : `${next.next}: ${n - ok} koşul eksik`}>
      <rect x="1" y={y - FLOOR} width={w - 2} height={FLOOR} rx=".6" className="by-next-line" />
      {next.checks.map((c, i) => <rect key={c.label} x={1.6 + ((w - 3.2) / n) * i + 0.4} y={y - 0.6 - (FLOOR - 1.2) * Math.min(1, c.value / c.need)} width={(w - 3.2) / n - 0.8} height={(FLOOR - 1.2) * Math.min(1, c.value / c.need)} rx=".4" data-ok={c.ok || undefined} />)}
    </g>
  )
}
/** Paket karışımı: vitrindeki altı ürünün etiketi */
export const Mix = ({ mix }) => {
  const top = Math.max(...mix, 1), all = mix.reduce((a, b) => a + b, 0) || 1
  return <div className="by-mix">{PACKAGES.map((p, i) => <span key={p.id} data-tip={`${p.name}, ${pct(mix[i] / all)}`} data-none={!mix[i] || undefined}><i style={{ "--h": mix[i] / top }} /><b>{mix[i]}</b>{p.name}</span>)}</div>
}
