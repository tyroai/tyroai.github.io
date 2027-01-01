import { useId } from "react"
import { motion, useReducedMotion } from "motion/react"
import "./paperClip.css"

// Kart açılır, kağıt oturur, sonra ataş köşeye takılır (nadir an: küçük sekme serbest). Ataş kartın
// kendi gecikmesinin üstüne, kartın yayı yerine oturduktan sonra gelir (`after`).
const ATTACH = { type: "spring", duration: 0.6, bounce: 0.28 }
const SETTLE = 0.42
const OUT = { duration: 0.12, ease: [0.4, 0, 1, 1] }
// Kağıda takılı ataş (birim: viewBox). Ataşın iki halkası tek dönemeçle birleşir; takarken iç halka
// öne itilir, sayfalar halkaların arasına girer ve kağıdın kenarı bu dönemece dayanır. Görünen:
//  · ön: dar iç halka kağıdın üstünde boylu boyunca + dönemecin sağ yarısı (tepeye kadar);
//  · arka: dönemecin sol yarısı ve geniş dış halka — kağıttan ÖNCE çizilir, kağıt onu kendi
//    kenarıyla örter; yalnız kenarın üstündeki dönemeç görünür. İki parça dönemecin tepesinde
//    (kenarın üstünde) birleşir: tel kesintisiz.
const PATH = {
  front: "M5 10V28a3.5 3.5 0 0 0 7 0V6a5.5 5.5 0 0 0-5.5-5.5",
  back: "M6.5 .5A5.5 5.5 0 0 0 1 6V30a7 7 0 0 0 14 0V13",
}
// Duruştaki eğim (kağıda hafif çapraz), dönme noktası kenarın yakınında.
const TILT = "rotate(-16 6.5 7)"

/**
 * Yardım kartının beyaz kağıdını tutturan ataşın bir parçası (ürün sahibi: "beyaz cam temamıza
 * uygun, gerçekçi; küçük kıvrım önde, büyük kısım beyazın arkasında, uçlar yuvarlak birleşsin"):
 * `part="back"` kağıttan ÖNCE (arkasında kalır), `part="front"` kağıttan SONRA çizilir; ikisi aynı
 * yerde ve aynı hareketle. Gümüş-beyaz tel: ışıklı metal degradesi, ince koyu kenar, üstünde ince
 * parıltı; ön parça kağıda hafif gölge düşürür. Kart açılırken kağıt oturduktan sonra köşenin
 * dışından dönerek gelip yayla takılır; `after`: kartın giriş gecikmesi (sn). Azaltılmış harekette yerinde durur.
 */
export function PaperClip({ part, after = 0 }) {
  const reduce = useReducedMotion()
  const metal = `orb-clip-${part}-${useId().replace(/:/g, "")}`
  const d = PATH[part]
  return (
    <motion.svg
      className="orb-clip"
      data-part={part}
      viewBox="-1.5 -1 18 40"
      aria-hidden="true"
      initial={reduce ? false : { x: 10, y: -14, rotate: -24, opacity: 0 }}
      animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
      exit={{ opacity: 0, transition: reduce ? { duration: 0 } : OUT }}
      transition={reduce ? { duration: 0 } : { ...ATTACH, delay: after + SETTLE }}
    >
      <defs>
        {/* Gümüş-beyaz tel: kenarlarda koyu, ortada ışık (silindirin parlaması). */}
        <linearGradient id={metal} gradientUnits="userSpaceOnUse" x1="-1" y1="6" x2="16" y2="12">
          <stop offset="0" stopColor="#aeb6c5" />
          <stop offset="0.3" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#dde1e9" />
          <stop offset="0.8" stopColor="#ffffff" />
          <stop offset="1" stopColor="#9aa3b4" />
        </linearGradient>
      </defs>
      <g transform={TILT}>
        {/* Ön parçanın koyu kenarı birleşme noktasından hemen önce biter: tepede dikiş görünmez. */}
        <path
          className="orb-clip-rim"
          d={d}
          pathLength={100}
          strokeDasharray={part === "front" ? "98.6 100" : undefined}
        />
        <path d={d} stroke={`url(#${metal})`} className="orb-clip-wire" />
        <path className="orb-clip-shine" d={d} />
      </g>
    </motion.svg>
  )
}
