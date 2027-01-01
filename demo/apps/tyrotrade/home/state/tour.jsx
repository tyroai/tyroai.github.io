// Tur: açık görünümün birkaç yeri, tek cümleyle. useLight().light(tourOf(w, görünüm))
import { view } from "./view.js"
import { tx } from "./words.js"

/** Zaman: masaüstünde dok, telefonda sahnenin üstündeki cetvel (orada zamanı parmak kaydırır) */
const clock = () => {
  const dock = document.querySelector(".th-home .ty-dock")?.getBoundingClientRect()
  if (innerWidth > 760) return dock
  const orb = document.querySelector(".th-now > svg")?.getBoundingClientRect()
  return orb && { left: 6, top: orb.top - 4, width: innerWidth - 12, height: orb.height + 26 }
}

const LOOK = () => ({ id: "look", at: "gorunum", text: tx("Aynı filo üç ayrı gözle: görünümü buradan değiştir.", "The same fleet, three ways: change the view here.") })
const SIFT = () => ({ id: "sift", at: "suzgec", text: tx("Ara ve daralt; görünüm değişse de süzgeç kalır.", "Search and narrow. Filters stay when the view changes.") })
/** Açık görünümün turu */
export const tourOf = (w, look = "pano") => {
  if (look === "zaman" && view.get().kind === "flow") return [...flowTour(w), LOOK()]
  if (look === "zaman") return [{ id: "rows", at: "cizelge", text: tx("Her satır bir gemi; kırmızı, para yakan günler.", "Each row is a ship. Red days burn money.") }, { id: "tools", at: "alet", text: tx("Grupla, aralığı değiştir ya da filoyu akış olarak gör.", "Group, change the range, or see the fleet as a flow.") }, LOOK()]
  if (look === "gemiler") return [SIFT(), { id: "list", at: "liste", text: tx("Satıra bas, gemi yanda açılsın; düğme işi bitirir.", "Press a row to open the ship. The button does the job.") }, LOOK()]
  return [{ id: "map", at: "harita", text: tx("Gemiler bugünkü yerinde. Kırmızı halka, yanan para.", "Ships where they are today. A red ring burns money.") }, { id: "day", at: "gun", text: tx("Günü sürükle, filo o güne yürüsün.", "Drag the day. The fleet sails to it.") }, { id: "jobs", at: "isler", text: tx("Bugünün işleri; düğme işi burada bitirir.", "Today's jobs. The button finishes them here.") }, LOOK()]
}

/** Akış: en çok yakan gemi varsa alevin nasıl okunduğu da gösterilir */
export const flowTour = (w) => {
  const s = w.money.ships[0]
  return [
    { id: "money", at: "watch-hero", text: tx("Gemilerinin kaybettiği ya da kaybedeceği para.", "Money your ships are losing, or about to lose.") },
    s && { id: "flame", at: `ship:${s.id}`, text: tx("Bekleyiş para yakar. Her tel $10 bin.", "Waiting burns money. Each thread is $10K.") },
    { id: "stage", at: "watch-stage", text: tx("Her gemi, yüklemeden son tonuna kadar.", "Every ship, from loading to her last ton.") },
    { id: "dock", at: clock, text: tx("Zamanı sürükle, gemiler de yürüsün.", "Drag the time. The ships move with it.") },
    { id: "days", at: "watch-days", text: tx("Önümüzdeki günlere ne düşüyor.", "What lands in the next days.") },
  ].filter(Boolean)
}
