import type { Position } from "geojson";

/**
 * Hazar kapalı bir deniz ve `searoute-ts`'in deniz ağında yok: Amirabad'a giden rota ağın en yakın
 * düğümüne (Basra Körfezi) oturur, oradan İran'ın üstünden düz bir çizgiyle limana bağlanırdı.
 * Gerçek yol Azak Denizi → Don → Volga-Don Kanalı → Volga → Hazar; o yol burada elle çizilir.
 */

/** Hazar ve Volga deltası; Rostov (Azak) dışarıda kalır. */
const BOX = { w: 46.5, e: 55.5, s: 36.3, n: 47.0 };

export function inCaspian(p: Position): boolean {
  return p[0] >= BOX.w && p[0] <= BOX.e && p[1] >= BOX.s && p[1] <= BOX.n;
}

/** Azak tarafındaki kapı (Don'un ağzı, Rostov); deniz ağı buraya kadar gelir. */
export const AZOV_GATE: Position = [39.72, 47.23];

/** Rostov → Don → Tsimlyansk → Volga-Don Kanalı → Volgograd → Volga → Astrahan → Hazar'ın açığı. */
const WATERWAY: Position[] = [
  AZOV_GATE,
  [40.35, 47.52],
  [41.1, 47.58],
  [42.1, 47.66],
  [42.9, 48.2],
  [43.5, 48.69],
  [44.55, 48.52],
  [45.1, 48.15],
  [45.9, 47.75],
  [46.6, 47.2],
  [47.35, 46.75],
  [48.03, 46.35],
  [48.35, 45.95],
  [48.7, 45.55],
  [49.1, 45.15],
];

/** Hazar'ın açık suyu (Volga kanalının ucu); Hazar içindeki her düz çizgi buradan geçer. */
const OPEN_WATER = WATERWAY[WATERWAY.length - 1];

/** Volga deltasındaki liman (Astrahan): açık suya kanal boyunca çıkar. */
const inDelta = (p: Position) => p[1] > OPEN_WATER[1] + 0.3;

/** Hazar içi: delta limanı kanaldan çıkar, ötesi açık su, düz çizgi. */
function insideCaspian(from: Position, to: Position): Position[] {
  const out = WATERWAY.slice(WATERWAY.findIndex((w) => w[0] >= 48));
  const head = inDelta(from) ? [from, ...out.slice(1)] : [from];
  const tail = inDelta(to) ? [...[...out].reverse().slice(0, -1), to] : [to];
  return [...head, ...tail];
}

/**
 * Bir ucu Hazar'da olan bacak. `seaLeg` dışarıdaki uçtan Azak kapısına deniz ağı rotası verir
 * (ya da null). Hazar dışı iki uçta null: bu bacak bu dosyanın işi değil.
 */
export function caspianLeg(
  from: Position,
  to: Position,
  seaLeg: (a: Position, b: Position) => Position[] | null,
): Position[] | null {
  const a = inCaspian(from);
  const b = inCaspian(to);
  if (!a && !b) return null;
  if (a && b) return insideCaspian(from, to);
  const outside = a ? to : from;
  const caspianEnd = a ? from : to;
  const toGate = seaLeg(outside, AZOV_GATE);
  if (!toGate) return null;
  // Kapıdan Hazar'ın açığına kanal, oradan limana (delta limanıysa kanalın içinde biter).
  const lastWater = WATERWAY.findIndex((w) => w[0] >= 48);
  const intoCaspian = inDelta(caspianEnd)
    ? [...WATERWAY.slice(0, lastWater), caspianEnd]
    : [...WATERWAY, caspianEnd];
  const path = [...toGate, ...intoCaspian.slice(1)];
  return a ? path.reverse() : path;
}
