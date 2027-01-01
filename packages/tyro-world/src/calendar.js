// Resmî tatiller (gerçek takvim, 2023-2028). Ramazan ve Kurban her yıl ~11 gün öne kayar: talep modelleri bunu kullanır.
const FIXED = [["01-01", "Yılbaşı"], ["04-23", "Ulusal Egemenlik ve Çocuk Bayramı"], ["05-01", "Emek ve Dayanışma Günü"], ["05-19", "Gençlik ve Spor Bayramı"], ["07-15", "Demokrasi ve Millî Birlik Günü"], ["08-30", "Zafer Bayramı"], ["10-29", "Cumhuriyet Bayramı"]]
/** yıl → [Ramazan ayının başı, Ramazan Bayramı ilk günü, Kurban Bayramı ilk günü] */
export const MOVING = { 2022: ["2022-04-02", "2022-05-02", "2022-07-09"], 2023: ["2023-03-23", "2023-04-21", "2023-06-28"], 2024: ["2024-03-11", "2024-04-10", "2024-06-16"], 2025: ["2025-03-01", "2025-03-30", "2025-06-06"], 2026: ["2026-02-19", "2026-03-20", "2026-05-27"], 2027: ["2027-02-08", "2027-03-09", "2027-05-16"], 2028: ["2028-01-28", "2028-02-26", "2028-05-05"], 2029: ["2029-01-16", "2029-02-14", "2029-04-24"], 2030: ["2030-01-05", "2030-02-04", "2030-04-13"] }
const at = (s, n = 0) => { const [y, m, d] = s.split("-").map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}` }
export const HOLIDAYS = new Map()
for (const [y, [, r, k]] of Object.entries(MOVING)) {
  for (const [md, name] of FIXED) HOLIDAYS.set(`${y}-${md}`, name)
  for (let i = 0; i < 3; i++) HOLIDAYS.set(at(r, i), "Ramazan Bayramı")
  for (let i = 0; i < 4; i++) HOLIDAYS.set(at(k, i), "Kurban Bayramı")
}
/** "2027-03-09" ya da Date → tatil adı | undefined */
export const holiday = (d) => HOLIDAYS.get(typeof d === "string" ? d : at(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`))
export const isWorkday = (d) => d.getDay() !== 0 && d.getDay() !== 6 && !holiday(d)
export function workdays(from, to) { let c = 0; for (let d = new Date(from); d <= to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) if (isWorkday(d)) c++; return c }
