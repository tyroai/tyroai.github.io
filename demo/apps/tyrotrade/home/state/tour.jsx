// Tur: sahnenin beş yeri, tek cümleyle. useLight().light(tourOf(w))
/** Zaman: masaüstünde dok, telefonda sahnenin üstündeki cetvel (orada zamanı parmak kaydırır) */
const clock = () => {
  const dock = document.querySelector(".th-home .ty-dock")?.getBoundingClientRect()
  if (innerWidth > 760) return dock
  const orb = document.querySelector(".th-now > svg")?.getBoundingClientRect()
  return orb && { left: 6, top: orb.top - 4, width: innerWidth - 12, height: orb.height + 26 }
}

const TOUR = [
  { id: "money", at: "watch-hero", text: "Money your ships are losing, or about to lose." },
  { id: "stage", at: "watch-stage", text: "Every ship, from loading to her last ton." },
  { id: "dock", at: clock, text: "Drag the time. The ships move with it." },
  { id: "days", at: "watch-days", text: "What lands in the next days." },
]
/** En çok yakan gemi varsa alevin nasıl okunduğu da gösterilir */
export const tourOf = (w) => { const s = w.money.ships[0]; return s ? [TOUR[0], { id: "flame", at: `ship:${s.id}`, text: "Waiting burns money. Each thread is $10K." }, ...TOUR.slice(1)] : TOUR }
