// Taşıma türleri: gemi, konteyner, tır, demiryolu, hava. Hepsi aynı hesaba oturur: izinli süre, dolunca günlük bedel.
// Değişen yalnız söz ve işaret: gemi demuraj öder, kutu ardiye; gemi rıhtım bekler, tır sınırı.
import { tx } from "./words.js"

export const MODE_IDS = ["ship", "box", "truck", "rail", "air"]
const W = {
  ship: () => ({
    one: tx("Gemi", "Ship"), many: tx("Gemi", "Ships"), go: tx("Denizde", "At sea"), path: tx("Deniz yolu", "At sea"), wait: tx("Rıhtım bekleme", "Waiting for a berth"),
    burning: tx("Demurajda", "On demurrage"), burn: tx("Demuraj", "Demurrage"), out: tx("Boşaltıyor", "Discharging"), none: tx("Gemisi yok", "No vessel"), window: "laycan", Window: "Laycan",
    began: tx("Demuraja girdi", "Went on demurrage"), begins: tx("Demuraj başlar", "Demurrage starts"), left: (x) => tx(`Kalan süre ${x}`, `${x} of laytime left`), free: tx("İzinli süre", "Laytime"),
    came: (to) => tx(`${to} limanına vardı`, `Arrived off ${to}`), comes: (to) => tx(`${to} limanına varır`, `Arrives ${to}`), freed: (to) => tx(`${to} rıhtımına yanaştı`, `Berthed in ${to}`), frees: (to) => tx(`${to} rıhtımına yanaşır`, `Berths in ${to}`),
    ended: (to) => tx(`${to} limanında bitti`, `Finished in ${to}`), ends: (to) => tx(`${to} limanında biter`, `Finishes in ${to}`), loads: (x) => tx(`${x} limanında yükler`, `Loads in ${x}`), leaves: (x) => tx(`${x} limanından kalkar`, `Leaves ${x}`),
    misses: (n) => tx(`Laycan'ı ${n} kaçırıyor`, `Misses laycan by ${n}`), extend: tx("Laycan'ı uzat", "Extend laycan"),
    nudge: tx("Acenteyi uyar", "Nudge the agent"), ask: tx("Acenteyi uyar", "Nudge agent"), name: tx("Anlaş", "Name ship"), carrier: tx("Armatör", "Owner"), write: tx("Armatöre yaz", "Write to owner"), desk: tx("Acente", "Agent"), paper: "Bill of lading",
  }),
  box: () => ({ ...land, one: tx("Konteyner", "Container"), many: tx("Konteyner", "Containers"), go: tx("Denizde", "At sea"), path: tx("Deniz yolu", "At sea"), wait: tx("Terminalde bekleme", "Waiting at the terminal"), none: tx("Hattı yok", "No line"), carrier: tx("Hat", "Line"), write: tx("Hatta yaz", "Write to the line"), paper: "Bill of lading", units: (n) => tx(`${n} kutu`, `${n} ${n === 1 ? "box" : "boxes"}`) }),
  truck: () => ({ ...land, one: tx("Tır", "Truck"), many: tx("Tır", "Trucks"), go: tx("Karayolunda", "On the road"), path: tx("Karayolu", "On the road"), wait: tx("Sınırda bekleme", "Waiting at the border"), burning: tx("Beklemede", "Paying to wait"), burn: tx("Bekleme ücreti", "Waiting fee"), none: tx("Tırı yok", "No truck"), name: tx("Tırı tut", "Book truck"), carrier: tx("Nakliyeci", "Haulier"), write: tx("Nakliyeciye yaz", "Write to haulier"), paper: "CMR waybill" }),
  rail: () => ({ ...land, one: tx("Tren", "Train"), many: tx("Tren", "Trains"), go: tx("Raylarda", "On the rails"), path: tx("Demiryolu", "On the rails"), wait: tx("Aktarmada bekleme", "Waiting at the rail border"), none: tx("Treni yok", "No train"), carrier: tx("Demiryolu", "Operator"), write: tx("Demiryoluna yaz", "Write to operator"), paper: "Rail waybill", units: (n) => tx(`${n} vagon`, `${n} wagons`) }),
  air: () => ({ ...land, one: tx("Hava kargo", "Air cargo"), many: tx("Hava", "Air"), go: tx("Havada", "In the air"), path: tx("Hava yolu", "In the air"), wait: tx("Gümrükte bekleme", "Waiting at customs"), none: tx("Uçağı yok", "No flight"), carrier: tx("Hava yolu", "Airline"), write: tx("Hava yoluna yaz", "Write to airline"), paper: "Air waybill" }),
}
/** Gemi dışının ortak sözü: ücretsiz gün, serbest kalma, kapıya teslim */
const land = {
  get burning() { return tx("Ardiyede", "Paying storage") }, get burn() { return tx("Ardiye", "Storage") }, get out() { return tx("Teslimatta", "Out for delivery") }, get window() { return tx("yükleme günü", "loading date") }, get Window() { return tx("Yükleme günü", "Loading date") },
  get began() { return tx("Ücretsiz süresi bitti", "Free days ran out") }, get begins() { return tx("Ücretsiz süre biter", "Free days end") }, left: (x) => tx(`Ücretsiz ${x} kaldı`, `${x} of free time left`), get free() { return tx("Ücretsiz süre", "Free time") },
  came: (at) => tx(`${at}, geldi`, `Reached ${at}`), comes: (at) => tx(`${at}, gelir`, `Reaches ${at}`), freed: (at) => tx(`${at}, serbest`, `Released at ${at}`), frees: (at) => tx(`${at}, serbest kalır`, `Released at ${at}`),
  ended: (to) => tx(`${to}, teslim edildi`, `Delivered in ${to}`), ends: (to) => tx(`${to}, teslim edilir`, `Delivered in ${to}`), loads: (x) => tx(`${x}, yüklenir`, `Loads in ${x}`), leaves: (x) => tx(`${x}, yola çıkar`, `Leaves ${x}`),
  misses: (n) => tx(`Yüklemeye ${n} geç`, `Misses loading by ${n}`), get extend() { return tx("Yüklemeyi ertele", "Move loading date") },
  get nudge() { return tx("Gümrükçüyü uyar", "Nudge the broker") }, get ask() { return tx("Gümrükçüyü uyar", "Nudge broker") }, get name() { return tx("Anlaş", "Book it") }, get desk() { return tx("Gümrükçü", "Customs broker") },
}
/** Bir türün o dildeki sözleri. `x`: sevkiyat ya da tür kimliği */
export const modeOf = (x) => W[typeof x === "string" ? x : x.mode]()
export const sails = (s) => s.mode === "ship"
/** "24 t" ya da "96 t, 4 kutu" */
export const unitsOf = (s) => (s.units > 1 ? modeOf(s).units?.(s.units) ?? null : null)

/** Tür işaretleri: 24'lük tek çizgi, metnin renginde */
export const MODE_PATH = {
  ship: "M3 14h18l-2.300 5.200a1.400 1.400 0 0 1-1.300.800H6.600a1.400 1.400 0 0 1-1.300-.8zM7 14v-4h10v4M10 10V6h4v4",
  box: "M3 7.500h18v9.500H3zM7 10v4.500M10.300 10v4.500M13.700 10v4.500M17 10v4.500",
  truck: "M2.500 7h11.500v9.500H2.500zM14 10.500h4l3.500 3.200v2.800H14M7 19a1.700 1.700 0 1 0 0-3.400A1.700 1.700 0 0 0 7 19zM17.500 19a1.700 1.700 0 1 0 0-3.400 1.700 1.700 0 0 0 0 3.400z",
  rail: "M6.500 4h11a2 2 0 0 1 2 2v8.500a2.500 2.500 0 0 1-2.500 2.500H7a2.500 2.500 0 0 1-2.500-2.500V6a2 2 0 0 1 2-2zM4.500 11h15M12 4v7M8.300 14h.01M15.700 14h.01M8 17l-2.500 3.500M16 17l2.500 3.500",
  air: "M12 2.800c1 0 1.600 1.200 1.600 2.700v3.700l7.400 4.600v2l-7.400-2.300v4.300l2.300 1.700v1.600L12 20l-3.900 1.100v-1.600l2.300-1.700v-4.300L3 15.800v-2l7.400-4.600V5.500c0-1.500.600-2.700 1.600-2.700z",
}
