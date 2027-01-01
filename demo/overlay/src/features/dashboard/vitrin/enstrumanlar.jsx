// Vitrin: yedi uygulamanın enstrümanından küçük, canlı birer çizim. Hepsinde aynı siyah küre "şimdi"dir, ışığı
// uygulamanın rengidir. Her çizimin iki yüzü var: `Ciz` durağan öğeleri kurar, `boya(n, k, t, m, s)` hareketlileri.
//   n: `data-p` düğümleri · k: uyanıklık (0 uykuda, 1 uyanık) · t: uyandığından beri geçen saniye (bir kezlik işler)
//   m: imleç (-1..1) · s: uyanık geçen toplam süre (süren işler: uyuyunca olduğu yerde durur, geri sarmaz)
// Uykudayken (k = 0) hiçbir şey dönmez; `boya` yalnız uyanırken çalışır (bkz. Vitrin.jsx).
import { HALKALAR } from "./turkiye"
import { bell, clamp, curve, mix, onThread, rng, set, smooth, span, thread } from "./cizim"

const TAU = Math.PI * 2

/** TYRO'nun küresi: camsı siyah, kenarında uygulamanın ışığı. */
function Kure({ id, x, y, r, shadow = true }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id={`${id}kb`} cx=".33" cy=".27" r=".86">
          <stop offset="0" stopColor="#5d5d6b" />
          <stop offset=".24" stopColor="#292932" />
          <stop offset=".6" stopColor="#0f0f14" />
          <stop offset="1" stopColor="#020203" />
        </radialGradient>
        <radialGradient id={`${id}kg`} cx=".62" cy=".98" r=".56">
          <stop offset="0" className="vt-hi" stopOpacity=".9" />
          <stop offset="1" className="vt-lit" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}kr`} x1=".14" y1=".08" x2=".88" y2=".94">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".5" className="vt-lit" stopOpacity=".35" />
          <stop offset="1" className="vt-hi" stopOpacity=".95" />
        </linearGradient>
      </defs>
      {shadow && <ellipse cx={r * 0.12} cy={r * 1.06} rx={r * 0.9} ry={r * 0.24} fill="#000" opacity=".16" />}
      <circle r={r} fill={`url(#${id}kb)`} data-kure="" />
      <circle r={r} fill={`url(#${id}kg)`} />
      <circle r={r * 0.97} fill="none" stroke={`url(#${id}kr)`} strokeWidth={Math.max(0.5, r * 0.07)} />
      <g data-p="goz" fill="#fff">
        <circle cx={-r * 0.21} cy={r * 0.1} r={r * 0.135} />
        <circle cx={r * 0.24} cy={r * 0.1} r={r * 0.135} />
      </g>
    </g>
  )
}
/** Gözler imlece bakar, uyanınca bir kez kırpar. */
function bak(n, r, k, t, m) {
  const shut = t < 0.34 ? 1 - Math.sin(clamp((t - 0.14) / 0.2) * Math.PI) * 0.92 : 1
  set(n.goz, "transform", `translate(${m.x * r * 0.17 * k} ${m.y * r * 0.12 * k + r * 0.1 * (1 - shut)}) scale(1 ${shut})`)
}

// ── Forecast: ufuk. Geçmiş tek mürekkep çizgi, gelecek ışığın yüzlerce teli. ──
const UFUK = { x: 168, y: 92 }
const GECMIS = [[-14, 118], [14, 112], [36, 106], [52, 72], [68, 58], [82, 84], [98, 60], [116, 66], [132, 57], [146, 62], [158, 84], [UFUK.x, UFUK.y]]
const ORTA = [[UFUK.x, UFUK.y], [190, 80], [212, 101], [240, 42], [264, 60], [290, 49], [316, 63], [342, 58], [372, 33], [402, 66], [434, 100], [470, 116]]
const TELLER = (() => {
  const r = rng(7)
  return Array.from({ length: 46 }, () => {
    const dev = bell(r)
    let w = 0
    return { dev, faz: r() * TAU, gez: ORTA.map(() => (w = w * 0.55 + bell(r) * 0.55)) }
  })
})()
const TEL_TUR = (d) => (Math.abs(d) > 1.05 ? "uzak" : Math.abs(d) > 0.45 ? "orta" : "yakin")

const Ufuk = {
  box: [440, 150],
  Ciz: ({ id }) => (
    <>
      <defs>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform={`translate(${UFUK.x} ${UFUK.y - 8}) scale(210 104)`}>
          <stop offset="0" className="vt-isik" stopOpacity=".85" />
          <stop offset=".32" className="vt-isik" stopOpacity=".34" />
          <stop offset="1" className="vt-isik" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="vt-ink" stopOpacity=".11" />
          <stop offset="1" className="vt-ink" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="vt-isik" stopOpacity="0" />
          <stop offset=".5" className="vt-isik" stopOpacity=".42" />
          <stop offset="1" className="vt-isik" stopOpacity=".1" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" x2="1">
          <stop offset="0" className="vt-ink" stopOpacity=".12" />
          <stop offset=".22" className="vt-ink" stopOpacity="1" />
        </linearGradient>
      </defs>
      <rect data-p="isik" x="-20" y="-20" width="520" height="200" fill={`url(#${id}g)`} />
      <g className="vt-blend" data-p="sutun">
        <rect x="231" y="6" width="17" height="150" fill={`url(#${id}s)`} />
        <rect x="363" y="0" width="17" height="156" fill={`url(#${id}s)`} />
      </g>
      <path d={`${curve(GECMIS)}V160H-14Z`} fill={`url(#${id}a)`} />
      <g className="vt-blend vt-tel" fill="none">
        <path data-p="uzak" strokeWidth=".55" opacity=".34" />
        <path data-p="orta" strokeWidth=".6" opacity=".42" />
        <path data-p="yakin" strokeWidth=".7" opacity=".5" />
      </g>
      <path data-p="beklenen" className="vt-tel" fill="none" strokeWidth="1.900" strokeLinecap="round" />
      <path d={curve(GECMIS)} fill="none" stroke={`url(#${id}l)`} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <Kure id={id} x={UFUK.x} y={UFUK.y} r={9.5} shadow={false} />
    </>
  ),
  boya(n, k, t, m, s) {
    const ac = mix(0.5, 1, k)
    const d = { uzak: "", orta: "", yakin: "" }
    for (const tel of TELLER) {
      d[TEL_TUR(tel.dev)] += curve(
        ORTA.map(([x, y], i) => {
          const e = (i / (ORTA.length - 1)) ** 0.7
          return [x, y + (tel.dev * 29 + tel.gez[i] * 12) * e * ac + Math.sin(s * 1.9 + tel.faz + i * 0.7) * 2.2 * e * k]
        }),
      )
    }
    for (const key of ["uzak", "orta", "yakin"]) set(n[key], "d", d[key])
    set(n.beklenen, "d", curve(ORTA.map(([x, y], i) => [x, y + Math.sin(s * 1.5 + i * 0.6) * 1.1 * (i / 11) * k])))
    set(n.isik, "opacity", mix(0.6, 1, k))
    set(n.sutun, "opacity", mix(0.4, 0.95, k))
    bak(n, 9.5, k, t, m)
  },
}

// ── Project: tezgâh. Solda dokunmuş günler, sağda ipler; uyanınca düğüm açılır, yük dağılır. ──
const SIMDI = 128
const IPLER = [
  { c: "c4", w: 2.6, yol: [0, 1, 1, 0] },
  { c: "c1", w: 2.1, yol: [1, 0, 2, 3] },
  { c: "c4", w: 3.1, yol: [2, 3, 0, 1] },
  { c: "c2", w: 2.1, yol: [3, 2, 4, 2] },
  { c: "c4", w: 3.6, yol: [4, 4, 3, 5] },
  { c: "c3", w: 2.3, yol: [5, 6, 5, 4] },
  { c: "c1", w: 2.9, yol: [6, 5, 7, 7] },
  { c: "c5", w: 2.2, yol: [7, 8, 6, 8] },
  { c: "c4", w: 2.5, yol: [8, 7, 8, 6] },
]
const SIRA = (i) => 38 + i * 11.4
const IP_YOLU = (ip, k, s = 0, i = 0) => {
  const fark = ip.yol[0] - 4
  const sis = (1 - k) * (fark === 0 ? 0 : Math.sign(fark) * Math.max(0, 8.5 - Math.abs(fark) * 2.1))
  const sal = (q) => Math.sin(s * 1.7 + i * 0.9 + q) * 1.1 * k
  return [[SIMDI, SIRA(ip.yol[0])], [166, SIRA(ip.yol[0]) + sis + sal(1)], [222, SIRA(ip.yol[1]) + sal(2)], [290, SIRA(ip.yol[2]) + sal(3)], [374, SIRA(ip.yol[3])]]
}
const Tezgah = {
  box: [360, 150],
  Ciz: ({ id }) => (
    <>
      <defs>
        <linearGradient id={`${id}f`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".34" stopColor="#fff" />
        </linearGradient>
        <mask id={`${id}m`}>
          <rect x="-10" y="0" width={SIMDI + 10} height="160" fill={`url(#${id}f)`} />
        </mask>
        <linearGradient id={`${id}n`} x1="0" x2="1">
          <stop offset="0" className="vt-lit" stopOpacity=".34" />
          <stop offset="1" className="vt-lit" stopOpacity="0" />
        </linearGradient>
        <pattern id={`${id}k`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" className="vt-kumas" />
          <path className="vt-cozgu" d="M0 1H2M2 3H4M1 2V4M3 0V2" strokeWidth=".9" />
        </pattern>
        <pattern id={`${id}o`} width="5" height="3.200" patternUnits="userSpaceOnUse">
          <rect width="2.500" height="1.600" fill="#fff" opacity=".34" />
          <rect x="2.500" y="1.600" width="2.500" height="1.600" fill="#fff" opacity=".34" />
          <path d="M0 0V3.200M2.500 0V3.200" stroke="#000" strokeOpacity=".2" strokeWidth=".5" />
        </pattern>
        <radialGradient id={`${id}h`}>
          <stop offset="0" stopColor="#f0452f" stopOpacity=".62" />
          <stop offset="1" stopColor="#f0452f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={SIMDI} y="0" width="74" height="160" fill={`url(#${id}n)`} />
      <g mask={`url(#${id}m)`}>
        <rect x="-10" y="29" width={SIMDI + 10} height="110" fill={`url(#${id}k)`} />
        {IPLER.map((ip, i) => {
          const q = { x: [40, 8, -10, 64, 20, 50, -10, 74, 30][i], y: SIRA(i) - 3.2, width: SIMDI - [40, 8, -10, 64, 20, 50, -10, 74, 30][i], height: 6.4 }
          return (
            <g key={i}>
              <rect {...q} className={`vt-f${ip.c}`} />
              <rect {...q} fill={`url(#${id}o)`} />
            </g>
          )
        })}
      </g>
      <ellipse data-p="ates" cx="168" cy={SIRA(4)} rx="44" ry="30" fill={`url(#${id}h)`} />
      <g fill="none" strokeLinecap="round">
        {IPLER.map((ip, i) => (
          <g key={i}>
            <path data-p={`g${i}`} stroke="#000" opacity=".07" strokeWidth={ip.w + 0.6} transform="translate(1.200 3.400)" />
            <path data-p={`b${i}`} className="vt-zemin" strokeWidth={ip.w + 2.2} />
            <path data-p={`i${i}`} className={`vt-${ip.c}`} strokeWidth={ip.w} />
            <path data-p={`p${i}`} stroke="#fff" strokeWidth={ip.w * 0.5} strokeDasharray="16 320" opacity="0" />
          </g>
        ))}
      </g>
      <path className="vt-tel" d={`M${SIMDI} 20V150`} strokeWidth="1.400" />
      <Kure id={id} x={SIMDI} y={20} r={9.5} shadow={false} />
    </>
  ),
  boya(n, k, t, m, s) {
    const coz = smooth(k)
    IPLER.forEach((ip, i) => {
      const d = thread(IP_YOLU(ip, coz, s, i))
      for (const q of "gbip") set(n[q + i], "d", d)
      set(n[`p${i}`], "stroke-dashoffset", 16 - ((s * 120 + i * 71) % 336))
      set(n[`p${i}`], "opacity", 0.75 * k)
    })
    set(n.ates, "opacity", 1 - coz)
    bak(n, 9.5, k, t, m)
  },
}

// ── Sign: masa. Kartvizite imza atılır, üstüne mum mühür basılır. ──
const IMZA =
  "M-63 7C-70-6-61-27-49-24C-38-21-42 6-56 7C-68 7-66-17-50-22C-40-25-35-13-31-4C-29 1-29-10-24-10C-19-10-22 4-18 4C-13 4-14-9-8-9C-3-9-6 5-1 4C5 2 5-9 12-8C17-7 6 5 14 4C21 3 21-10 28-9C32-8 24 8 32 3C40-2 46-17 62-23"
const MUHUR = (() => {
  const r = rng(21)
  return curve(Array.from({ length: 13 }, (_, i) => {
    const a = (i / 13) * TAU
    const q = 21 + bell(r) * 1.5
    return [Math.cos(a) * q, Math.sin(a) * q]
  }), true)
})()
const Masa = {
  box: [300, 150],
  Ciz: ({ id }) => (
    <>
      <defs>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="vt-kart1" />
          <stop offset="1" className="vt-kart2" />
        </linearGradient>
        <radialGradient id={`${id}w`} cx=".34" cy=".26" r=".9">
          <stop offset="0" stopColor="#ff8d6c" />
          <stop offset=".38" stopColor="#dc4522" />
          <stop offset="1" stopColor="#8a210d" />
        </radialGradient>
        <linearGradient id={`${id}p`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}k`}>
          <rect x="-88" y="-50" width="176" height="100" rx="9" />
        </clipPath>
        <filter id={`${id}b`} x="-30%" y="-30%" width="170%" height="190%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <g data-p="kart">
        <rect x="-82" y="-36" width="176" height="96" rx="12" fill="#3a120a" opacity=".24" filter={`url(#${id}b)`} />
        <rect x="-88" y="-48.500" width="176" height="100" rx="9" fill="#9a8f8c" opacity=".55" />
        <rect x="-88" y="-50" width="176" height="100" rx="9" fill={`url(#${id}c)`} />
        <g clipPath={`url(#${id}k)`}>
          <path className="vt-lit-fill" d="M-88 50C-40 26 30 22 88 36V50Z" opacity=".9" />
          <path fill="#5c1407" d="M-88 50C-30 35 40 32 88 42V50Z" opacity=".55" />
          <rect data-p="parla" x="-40" y="-70" width="46" height="140" fill={`url(#${id}p)`} transform="rotate(18)" />
        </g>
        <path d="M-88-41a9 9 0 0 1 9-9H79a9 9 0 0 1 9 9" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1" />
        <path data-p="imza" className="vt-murekkep" d={IMZA} fill="none" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" pathLength="100" strokeDasharray="100 100" transform="translate(-4 -8)" />
        <g data-p="golge" transform="translate(70 27)">
          <ellipse cx="3" cy="7" rx="21" ry="19" fill="#3a0d04" opacity=".34" filter={`url(#${id}b)`} />
        </g>
        <g data-p="muhur" transform="translate(66 22)">
          <path d={MUHUR} fill={`url(#${id}w)`} />
          <circle r="13.500" fill="#a62c12" opacity=".5" />
          <circle r="13.500" fill="none" stroke="#6f1809" strokeOpacity=".7" strokeWidth="1.300" />
          <circle r="13.500" fill="none" stroke="#ffb39c" strokeOpacity=".7" strokeWidth=".8" transform="translate(.7 .9)" />
          <circle cx="-3.800" cy="1.400" r="2.300" fill="#64150700" stroke="#5f1406" strokeWidth="1.500" />
          <circle cx="4.200" cy="1.400" r="2.300" fill="#64150700" stroke="#5f1406" strokeWidth="1.500" />
          <path d="M-14-9C-9-16 1-18 8-15" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="1.800" strokeLinecap="round" />
        </g>
      </g>
      <Kure id={id} x={258} y={98} r={12} />
    </>
  ),
  boya(n, k, t, m, s) {
    const eski = t < 0.16 // önceki imza ve mühür önce silinir
    const yaz = eski ? 1 : span(t, 0.16, 1.15)
    const bas = eski ? 1 : span(t, 1.05, 1.32)
    const sil = 1 - clamp(t / 0.16)
    set(n.imza, "stroke-dashoffset", 100 * (1 - yaz))
    set(n.imza, "opacity", eski ? sil : 1)
    const boy = mix(1.5, 1, bas) - Math.sin(clamp((t - 1.3) / 0.3) * Math.PI) * 0.05
    set(n.muhur, "transform", `translate(66 ${mix(6, 22, bas)}) rotate(${mix(-16, 0, bas)}) scale(${boy})`)
    set(n.muhur, "opacity", eski ? sil : span(t, 0.95, 1.12))
    set(n.golge, "opacity", eski ? sil : bas)
    set(n.kart, "transform", `translate(132 75) rotate(${-6 + m.x * 2.4 * k}) skewX(${-m.x * 1.6 * k}) translate(0 ${-3 * k})`)
    set(n.parla, "transform", `rotate(18) translate(${mix(-90, 60 + m.x * 60, k)} 0)`)
    set(n.parla, "opacity", k)
    bak(n, 12, k || 1, t, t < 1.5 || !k ? { x: -1, y: -0.35 } : m)
  },
}

// ── Trade: deniz. Küreden inen çizgi bugündür; gemi dalgayı yarar, önünde rotası. ──
const DALGA = [
  { y: 76, a: 3.2, l: 118, v: 0.9, o: 0.16 },
  { y: 88, a: 3.8, l: 156, v: -0.7, o: 0.24 },
  { y: 102, a: 4.6, l: 190, v: 0.6, o: 0.34 },
  { y: 120, a: 5, l: 236, v: -0.5, o: 0.5 },
]
const dalgaY = (w, x, s) => w.y + Math.sin((x / w.l) * TAU + w.v * 2.2 * s) * w.a + Math.sin((x / w.l) * TAU * 2.3 + w.v * 1.4 * s + 1) * w.a * 0.3
const DALGA_X = Array.from({ length: 17 }, (_, i) => i * 25 - 20)
const KUTULAR = (() => {
  const r = rng(5)
  const c = ["a", "b", "a", "c", "b", "a", "d", "b"]
  const out = []
  for (let q = 0; q < 9; q++) for (let s = 0; s < 2 + (q > 1 && q < 7 && r() > 0.35 ? 1 : 0); s++) out.push({ x: 20 + q * 6.5, y: 8 - s * 4.6, c: c[Math.floor(r() * c.length)] })
  return out
})()
const ROTA = [[214, 70], [256, 62], [300, 74], [352, 56]]
const Deniz = {
  box: [360, 150],
  Ciz: ({ id }) => (
    <>
      <defs>
        {DALGA.map((w, i) => (
          <linearGradient key={i} id={`${id}d${i}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={w.y - 6} y2="152">
            <stop offset="0" className="vt-lit" stopOpacity={w.o} />
            <stop offset="1" className="vt-lit" stopOpacity={w.o * 0.55} />
          </linearGradient>
        ))}
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(104 24) scale(190 92)">
          <stop offset="0" className="vt-isik" stopOpacity=".7" />
          <stop offset="1" className="vt-isik" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}n`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="24" y2="140">
          <stop offset="0" className="vt-lit" />
          <stop offset="1" className="vt-lit" stopOpacity=".25" />
        </linearGradient>
      </defs>
      <rect data-p="isik" x="-20" y="-20" width="400" height="190" fill={`url(#${id}g)`} />
      <path data-p="w0" fill={`url(#${id}d0)`} />
      <path data-p="rota" className="vt-tel" d={curve(ROTA)} fill="none" strokeWidth="1.800" strokeLinecap="round" strokeDasharray="0.100 6" />
      <g transform="translate(352 56)">
        <circle data-p="liman" r="4" className="vt-zemin-dolu vt-tel" strokeWidth="1.800" />
      </g>
      <g data-p="gemi">
        <path className="vt-gemi" d="M0 13.500H84.500L92 8.500L86 23.500Q84.500 27 81 27H10Q5.500 27 4 23.500Z" />
        <path className="vt-lit-fill" d="M3.200 20.500H87.100L86 23.500Q84.500 27 81 27H10Q5.500 27 4 23.500Z" opacity=".85" />
        {KUTULAR.map((q, i) => (
          <rect key={i} x={q.x} y={q.y} width="5.900" height="4" rx=".5" className={`vt-kutu-${q.c}`} />
        ))}
        <path className="vt-kopru" d="M5 13.500V-4.500H15V13.500Z" />
        <path className="vt-gemi" d="M5-4.500H16.500V-7H5ZM7.500-7V-12H11.500V-7Z" />
        <path stroke="#fff" strokeOpacity=".7" strokeWidth="1" d="M6.500-1.500H13.500M6.500 2H13.500M6.500 5.500H13.500" />
      </g>
      <path data-p="w1" fill={`url(#${id}d1)`} />
      <path d="M104 24V152" stroke={`url(#${id}n)`} strokeWidth="1.400" />
      <path data-p="w2" fill={`url(#${id}d2)`} />
      <path data-p="w3" fill={`url(#${id}d3)`} />
      <path data-p="kopuk" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.200" strokeLinecap="round" strokeDasharray="14 26 30 44" />
      <Kure id={id} x={104} y={22} r={9.5} shadow={false} />
    </>
  ),
  boya(n, k, t, m, s) {
    DALGA.forEach((w, i) => {
      const ust = DALGA_X.map((x) => [x, dalgaY(w, x, s)])
      set(n[`w${i}`], "d", `${curve(ust)}V160H-20Z`)
      if (i === 1) {
        set(n.kopuk, "d", curve(ust))
        set(n.kopuk, "stroke-dashoffset", s * 12)
      }
    })
    const x = 116 + 12 * smooth(k)
    const y = dalgaY(DALGA[1], x + 46, s) - 26
    const yat = Math.sin(s * 1.5) * 1.7 * k
    set(n.gemi, "transform", `translate(${x} ${y}) rotate(${yat} 46 20)`)
    set(n.rota, "stroke-dashoffset", -s * 9)
    set(n.liman, "r", 4 + Math.abs(Math.sin(s * 2)) * 1.6 * k)
    set(n.isik, "opacity", mix(0.55, 1, k))
    bak(n, 9.5, k, t, m)
  },
}

// ── Franchise: ağ. Kabartma Türkiye'de yanan bayiler; uyanınca dalga İstanbul'dan yayılır. ──
const BAYI = [
  [57, 56, 27], [67, 63, 15], [45, 58, 11], [58, 67, 13], [31, 89, 21], [59, 97, 10], [113, 70, 24], [79, 72, 9], [82, 108, 16],
  [108, 96, 10], [149, 107, 14], [151, 85, 11], [163, 54, 12], [179, 106, 13], [212, 57, 10], [220, 96, 12], [235, 71, 8], [192, 90, 7], [264, 88, 7],
].map(([x, y, h]) => ({ x, y, h, d: Math.hypot(x - 57, (y - 56) / 0.68) / 18 }))
const Ag = {
  box: [300, 140],
  Ciz: ({ id }) => (
    <>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="vt-hi" />
          <stop offset=".45" className="vt-lit" />
          <stop offset="1" className="vt-lit" stopOpacity=".55" />
        </linearGradient>
        <radialGradient id={`${id}h`}>
          <stop offset="0" className="vt-lit" stopOpacity=".6" />
          <stop offset="1" className="vt-lit" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(57 50) scale(150 80)">
          <stop offset="0" className="vt-isik" stopOpacity=".55" />
          <stop offset="1" className="vt-isik" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect data-p="isik" x="-30" y="-20" width="360" height="180" fill={`url(#${id}g)`} />
      <g fill="none" strokeLinecap="round">
        {HALKALAR.map((h, i) => {
          const q = h.split(" ")
          let d = ""
          for (let j = 0; j < q.length; j += 2) d += `M${q[j]} ${q[j + 1]}h0`
          return (
            <g key={i} data-p={`h${i}`}>
              <path className="vt-kabart-alt" d={d} strokeWidth="4.900" transform="translate(.4 2.600)" />
              <path className="vt-kabart" d={d} strokeWidth="4.700" />
              <path data-p={`y${i}`} className="vt-tel" d={d} strokeWidth="4.700" opacity="0" />
            </g>
          )
        })}
      </g>
      {BAYI.map((b, i) => (
        <g key={i}>
          <ellipse data-p={`e${i}`} cx={b.x} cy={b.y} rx={8 + b.h * 0.5} ry={5 + b.h * 0.28} fill={`url(#${id}h)`} />
          <rect data-p={`s${i}`} x={b.x - 1.8} width="3.600" rx="1.800" fill={`url(#${id}s)`} />
          <circle data-p={`t${i}`} cx={b.x} r="1.500" fill="#fff" opacity=".85" />
        </g>
      ))}
      <g data-p="ust">
        <Kure id={id} x={57} y={0} r={8} shadow={false} />
      </g>
    </>
  ),
  boya(n, k, t, m, s) {
    const dalga = (d) => Math.exp(-((((t * 7.5) % 19) - d) ** 2) / 3.2) * k
    HALKALAR.forEach((_, i) => {
      const q = dalga(i)
      set(n[`h${i}`], "transform", `translate(0 ${-3.4 * q})`)
      set(n[`y${i}`], "opacity", 0.75 * q)
    })
    BAYI.forEach((b, i) => {
      // İstanbul'un kulesi küreyi taşır, pencerenin üst kenarına çarpmasın diye az uzar
      const h = b.h * mix(0.9, i ? 1.35 : 1.05, span(k, clamp(b.d / 26), clamp(0.5 + b.d / 26))) + (i ? dalga(b.d) * 5 : 0)
      set(n[`s${i}`], "y", b.y - h)
      set(n[`s${i}`], "height", h + 1.5)
      set(n[`t${i}`], "cy", b.y - h + 2)
      set(n[`e${i}`], "opacity", mix(0.75, 1, k))
      if (!i) set(n.ust, "transform", `translate(0 ${b.y - h - 7})`)
    })
    set(n.isik, "opacity", mix(0.5, 1, k))
    bak(n, 8, k, t, m)
  },
}

// ── Stock: yaş halkaları. Kütüğün kesiti: kabuk taze mal, öz en eski; küre kabuğun üstünde, yani bugün. ──
const YAS = ["y6", "y6", "y5", "y5", "y4", "y4", "y4", "y3", "y3", "y3", "y2", "y2", "y2", "y2", "y1", "y1", "y1", "y1", "y1", "y0", "y0", "y0", "y0", "y0", "y0", "y0"]
const KESIT = (() => {
  const r = rng(33)
  return YAS.map((c, i) => {
    const R = 5 + i * 2.52
    const faz = [r() * 0.5, r() * 0.5]
    return {
      c,
      w: 0.9 + r() * 1.1,
      p: Array.from({ length: 22 }, (_, j) => {
        const a = (j / 22) * TAU
        return [a, R * (1 + 0.05 * Math.sin(2 * a + 0.6 + faz[0]) + 0.032 * Math.sin(3 * a + 2 + faz[1]) + 0.014 * Math.sin(7 * a + i * 0.5)), i]
      }),
    }
  })
})()
const OZ = { x: 116, y: 82 }
const Halka = {
  box: [230, 150],
  Ciz: ({ id }) => (
    <>
      <defs>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx={OZ.x} cy={OZ.y} r="96">
          <stop offset=".55" className="vt-isik" stopOpacity=".62" />
          <stop offset="1" className="vt-isik" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}v`}>
          <stop offset=".76" stopColor="#000" stopOpacity=".16" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}o`} cx=".4" cy=".34" r=".7">
          <stop offset="0" className="vt-odun1" />
          <stop offset="1" className="vt-odun2" />
        </radialGradient>
      </defs>
      <circle data-p="isik" cx={OZ.x} cy={OZ.y} r="96" fill={`url(#${id}g)`} />
      <ellipse cx={OZ.x + 6} cy={OZ.y + 9} rx="82" ry="78" fill={`url(#${id}v)`} />
      <path data-p="govde" fill={`url(#${id}o)`} />
      <g fill="none">
        {KESIT.map((h, i) => (
          <path key={i} data-p={`r${i}`} className={`vt-${h.c}`} strokeWidth={h.w} />
        ))}
      </g>
      <g data-p="kabuk">
        <Kure id={id} x={0} y={0} r={8.5} shadow={false} />
      </g>
    </>
  ),
  boya(n, k, t, m, s) {
    const buyu = mix(0.9, 1, smooth(k))
    KESIT.forEach((h, i) => {
      const it = Math.sin(i * 0.55 - s * 3.4) * 1.1 * k
      const d = curve(h.p.map(([a, R]) => [OZ.x + Math.cos(a) * (R * buyu + it), OZ.y + Math.sin(a) * (R * buyu + it) * 0.97]), true)
      set(n[`r${i}`], "d", d)
      if (i === KESIT.length - 1) set(n.govde, "d", d)
    })
    const a = mix(-0.86, -0.86 + 0.5, smooth(k)) + Math.sin(s * 0.8) * 0.12 * k
    const R = 69 * buyu + 6
    set(n.kabuk, "transform", `translate(${OZ.x + Math.cos(a) * R * 1.02} ${OZ.y + Math.sin(a) * R})`)
    set(n.isik, "opacity", mix(0.5, 1, k))
    bak(n, 8.5, k, t, m)
  },
}

// ── Ticket: akış. Dağınık gelen talepler küreden geçer, üç kök nedene ayrılır. ──
const KAPI = { x: 96, y: 74 }
const GELEN = [14, 34, 52, 70, 90, 110, 132].map((y, i) => [[-16, y], [34, y + (i % 2 ? 3 : -3)], [KAPI.x, KAPI.y + (i - 3) * 1.3]])
const GIDEN = [
  { w: 17, y: 38, o: 0.95, dy: -4 },
  { w: 11, y: 86, o: 0.62, dy: 3 },
  { w: 6.5, y: 122, o: 0.42, dy: 8 },
].map((g) => ({ ...g, yol: [[KAPI.x, KAPI.y + g.dy], [172, g.y], [256, g.y]] }))
const FIS = "M-6.500-4H6.500V-1.400A1.400 1.400 0 0 0 6.500 1.400V4H-6.500V1.400A1.400 1.400 0 0 0-6.500-1.400Z"
const FISLER = Array.from({ length: 13 }, (_, i) => {
  const r = rng(90 + i * 13)
  const giden = i % 2 ? 0 : i % 3 ? 1 : 2
  return { g: GELEN[(i * 3) % 7], c: GIDEN[i < 5 ? 0 : giden].yol, b: i / 13 + r() * 0.03 }
})
const Akis = {
  box: [230, 150],
  Ciz: ({ id }) => (
    <>
      <defs>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1={KAPI.x} x2="236" y1="0" y2="0">
          <stop offset="0" className="vt-lit" stopOpacity=".95" />
          <stop offset=".55" className="vt-lit" stopOpacity=".55" />
          <stop offset="1" className="vt-hi" stopOpacity=".35" />
        </linearGradient>
        <radialGradient id={`${id}g`} gradientUnits="userSpaceOnUse" cx={KAPI.x} cy={KAPI.y} r="92">
          <stop offset="0" className="vt-isik" stopOpacity=".7" />
          <stop offset="1" className="vt-isik" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle data-p="isik" cx={KAPI.x} cy={KAPI.y} r="92" fill={`url(#${id}g)`} />
      <g fill="none" className="vt-gelen">
        {GELEN.map((g, i) => (
          <path key={i} d={thread(g)} strokeWidth="1.100" />
        ))}
      </g>
      <g fill="none" stroke={`url(#${id}b)`}>
        {GIDEN.map((g, i) => (
          <path key={i} data-p={`k${i}`} d={thread(g.yol)} strokeWidth={g.w} opacity={g.o} />
        ))}
      </g>
      {FISLER.map((_, i) => (
        <path key={i} data-p={`f${i}`} d={FIS} className="vt-fis" strokeWidth=".9" />
      ))}
      <Kure id={id} x={KAPI.x} y={KAPI.y} r={14} shadow={false} />
    </>
  ),
  boya(n, k, t, m, s) {
    FISLER.forEach((q, i) => {
      const u = (q.b + s * 0.17) % 1
      const sag = u > 0.46
      const [x, y, e] = sag ? onThread(q.c, (u - 0.46) / 0.54) : onThread(q.g, u / 0.46)
      const yakin = clamp(Math.abs(x - KAPI.x) / 20)
      set(n[`f${i}`], "transform", `translate(${x} ${y}) rotate(${e}) scale(${mix(0.3, 0.92, yakin)})`)
      set(n[`f${i}`], "opacity", yakin)
    })
    GIDEN.forEach((g, i) => set(n[`k${i}`], "stroke-width", g.w + Math.sin(s * 2.4 - i) * 1.3 * k))
    set(n.isik, "opacity", mix(0.5, 1, k))
    bak(n, 14, k, t, m)
  },
}

/** Uygulama kimliği (`tyroApps.js`) → çizim. `odak`: ışığın çıktığı yer, çizim kutusunun yüzdesi. */
export const ENSTRUMAN = {
  forecast: { ...Ufuk, odak: [38, 46] },
  project: { ...Tezgah, odak: [36, 8] },
  sign: { ...Masa, odak: [80, 52] },
  trade: { ...Deniz, odak: [29, 12] },
  franchise: { ...Ag, odak: [19, 20] },
  stock: { ...Halka, odak: [50, 42] },
  ticket: { ...Akis, odak: [42, 38] },
}
