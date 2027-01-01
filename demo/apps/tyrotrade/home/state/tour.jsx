// Tur: sahnenin dört yeri, tek cümleyle. useLight().light(TOUR)
/** Zaman: masaüstünde dok, telefonda sahnenin üstündeki cetvel (orada zamanı parmak kaydırır) */
const clock = () => {
  const dock = document.querySelector(".th-home .ty-dock")?.getBoundingClientRect()
  if (innerWidth > 760) return dock
  const orb = document.querySelector(".th-now > svg")?.getBoundingClientRect()
  return orb && { left: 6, top: orb.top - 4, width: innerWidth - 12, height: orb.height + 26 }
}

export const TOUR = [
  { id: "money", at: "watch-hero", text: "Money your ships are losing, or about to lose." },
  { id: "stage", at: "watch-stage", text: "Every ship, from loading to her last ton." },
  { id: "dock", at: clock, text: "Drag the time. The ships move with it." },
  { id: "days", at: "watch-days", text: "What lands in the next days." },
]
