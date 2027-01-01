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

const LOOK = () => ({ id: "look", at: "gorunum", text: tx("Aynı ticaret üç ayrı gözle: görünümü buradan değiştir.", "The same trade, three ways: change the view here.") })
const SIFT = () => ({ id: "sift", at: "suzgec", text: tx("Ara ve daralt; görünüm değişse de süzgeç kalır.", "Search and narrow. Filters stay when the view changes.") })
const KIND = () => ({ id: "modes", at: "turler", text: tx("Gemi, konteyner, tır, tren, hava: türe bas, ekran ona dönsün.", "Ship, container, truck, train, air. Press one to see only that.") })
/** Açık görünümün turu */
export const tourOf = (w, look = "pano") => {
  if (look === "zaman" && view.get().kind === "flow") return [...flowTour(w), LOOK()]
  if (look === "zaman") return [{ id: "rows", at: "cizelge", text: tx("Her satır bir sevkiyat; kırmızı, para yakan günler.", "Each row is a shipment. Red days burn money.") }, { id: "tools", at: "alet", text: tx("Grupla, aralığı değiştir ya da gemileri akış olarak gör.", "Group, change the range, or see the ships as a flow.") }, LOOK()]
  if (look === "gemiler") return [KIND(), SIFT(), { id: "list", at: "liste", text: tx("Satıra bas, sevkiyat yanda açılsın; düğme işi bitirir.", "Press a row to open the shipment. The button does the job.") }, LOOK()]
  if (look === "hatlar") return [{ id: "lanes", at: "hat", text: tx("Her renk bir hat. Birine bas, düzleşip önüne gelsin.", "Each colour is a lane. Press one to bring it forward.") }, { id: "list", at: "liste", text: tx("Hatlar yan yana: nerede yük var, nerede para yanıyor.", "Lanes side by side: where the cargo is, where money burns.") }, SIFT(), LOOK()]
  return [KIND(), { id: "map", at: "harita", text: tx("Her yük bugünkü yerinde. Kırmızıya bas, yerine in, kararı orada ver.", "Every load where it is today. Press a red one to go there and decide.") }, { id: "day", at: "gun", text: tx("Günü sürükle, yükler o güne yürüsün.", "Drag the day. The loads move to it.") }, { id: "jobs", at: "isler", text: tx("Bugünün işleri; düğme işi burada bitirir.", "Today's jobs. The button finishes them here.") }, LOOK()]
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
