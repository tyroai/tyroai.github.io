// Cihaz çizimleri: ekranın içi, payı kadar dolar
const S = { dizustu: [132, 84, <><rect x="17" y="5" width="98" height="62" rx="7" /><path d="M5 73.500h122l-4.500 5.200a3 3 0 0 1-2.200.9H11.700a3 3 0 0 1-2.200-.9z" /></>, [22, 10, 88, 52, 3.5]], telefon: [132, 84, <><rect x="44" y="3" width="44" height="78" rx="9" /><path d="M62 74.500h8" /></>, [49, 9, 34, 60, 4]], tablet: [132, 84, <><rect x="31" y="4" width="70" height="76" rx="8" /><path d="M61 75h10" /></>, [37, 10, 58, 60, 3.5]] }
export function DeviceArt({ id, w = 132, fill }) {
  const [W, H, line, [x, y, bw, bh, r]] = S[id] ?? S.dizustu, k = fill ?? 1, key = `ot-${id}-${w}`
  return <svg className="ot-ciz" width={w} height={(w * H) / W} viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><clipPath id={key}><rect x={x} y={y} width={bw} height={bh} rx={r} /></clipPath><rect x={x} y={y} width={bw} height={bh} rx={r} className="ot-bos" /><rect x={x} y={y + bh * (1 - k)} width={bw} height={bh * k} className="ot-dolu" clipPath={`url(#${key})`} /><g className="ot-cizgi">{line}</g></svg>
}
