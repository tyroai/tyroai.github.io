// TYRO'nun yeri bütün ailede aynıdır: üst şeridin sağı, telefonda alt çubuğun ortası. Yer kabukta durur (layout/TyroSeat.jsx);
// anasayfa açıkken küreyi o doldurur (gördükleri), öteki sayfalarda aynı küre sohbeti açar.
import { useSyncExternalStore } from "react"

let spot = null, taken = false
const subs = new Set(), tell = () => subs.forEach((f) => f())
const on = (f) => { subs.add(f); return () => subs.delete(f) }
/** Kabuğun verdiği yer: <span ref={seatRef}> */
export const seatRef = (el) => { spot = el; tell() }
export const useSeat = () => useSyncExternalStore(on, () => spot)
/** Yeri tutar; dönen işlev bırakır */
export function takeSeat() { taken = true; tell(); return () => { taken = false; tell() } }
export const useTaken = () => useSyncExternalStore(on, () => taken)
