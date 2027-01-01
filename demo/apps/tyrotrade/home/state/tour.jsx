// Tur: sahnenin beş yeri, tek cümleyle. useLight().light(tourOf(w))
import { tx } from "./words.js"

/** Zaman: masaüstünde dok, telefonda sahnenin üstündeki cetvel (orada zamanı parmak kaydırır) */
const clock = () => {
  const dock = document.querySelector(".th-home .ty-dock")?.getBoundingClientRect()
  if (innerWidth > 760) return dock
  const orb = document.querySelector(".th-now > svg")?.getBoundingClientRect()
  return orb && { left: 6, top: orb.top - 4, width: innerWidth - 12, height: orb.height + 26 }
}

/** En çok yakan gemi varsa alevin nasıl okunduğu da gösterilir */
export const tourOf = (w) => {
  const s = w.money.ships[0]
  return [
    { id: "money", at: "watch-hero", text: tx("Gemilerinin kaybettiği ya da kaybedeceği para.", "Money your ships are losing, or about to lose.") },
    s && { id: "flame", at: `ship:${s.id}`, text: tx("Bekleyiş para yakar. Her tel $10 bin.", "Waiting burns money. Each thread is $10K.") },
    { id: "stage", at: "watch-stage", text: tx("Her gemi, yüklemeden son tonuna kadar.", "Every ship, from loading to her last ton.") },
    { id: "dock", at: clock, text: tx("Zamanı sürükle, gemiler de yürüsün.", "Drag the time. The ships move with it.") },
    { id: "days", at: "watch-days", text: tx("Önümüzdeki günlere ne düşüyor.", "What lands in the next days.") },
  ].filter(Boolean)
}
