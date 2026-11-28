import type { Position } from "geojson";

/**
 * Nehir limanları denizden yüzlerce km içeride; `searoute-ts` onları en yakın açık deniz düğümüne
 * düz çizgiyle bağlar: Itacoatiara 1078 km, Santarem 794 km (Amazon ormanının üstünden), Rosario /
 * San Lorenzo / Timbúes ~290 km (Arjantin ovasının üstünden), Kandla 245 km (Kathiawar). Bu limanlar
 * için nehir ya da körfez boyunca açık denize inen yol elle çizilir; deniz rotası oradan başlar.
 * Koordinatlar limandan denize doğru sıralı.
 */
interface River {
  id: string;
  path: Position[];
}

const RIVERS: River[] = [
  {
    id: "amazon",
    path: [
      [-58.44, -3.14], [-57.75, -2.95], [-57.0, -2.75], [-56.73, -2.62], [-56.1, -2.2], [-55.52, -1.93],
      [-55.1, -2.15], [-54.71, -2.44], [-54.25, -2.15], [-53.7, -1.95], [-53.0, -1.65], [-52.55, -1.52],
      [-52.0, -1.45], [-51.65, -1.38], [-51.35, -0.95], [-51.22, -0.45], [-51.18, 0.05], [-50.75, 0.35],
      [-50.2, 0.7], [-49.4, 1.2],
    ],
  },
  {
    id: "para",
    path: [[-48.74, -1.49], [-48.55, -1.25], [-48.45, -0.95], [-48.2, -0.6], [-47.9, -0.2]],
  },
  {
    id: "parana",
    path: [
      [-60.72, -32.66], [-60.74, -32.75], [-60.64, -32.98], [-60.45, -33.12], [-60.3, -33.25], [-60.2, -33.33],
      [-59.95, -33.5], [-59.65, -33.68], [-59.3, -33.9], [-59.02, -34.1], [-58.7, -34.25], [-58.45, -34.35],
      [-58.1, -34.5], [-57.6, -34.75], [-57.0, -34.95], [-56.3, -35.1], [-55.4, -35.25], [-54.6, -35.5],
    ],
  },
  {
    // Nehir değil, körfez: Kandla'nın bağlantısı yoksa Kathiawar yarımadasının üstünden geçer.
    id: "kutch",
    path: [[70.22, 23.03], [70.0, 22.9], [69.6, 22.75], [69.2, 22.62], [68.85, 22.45], [68.6, 22.1]],
  },
  {
    id: "danube",
    path: [[28.04, 45.43], [28.25, 45.4], [28.5, 45.27], [28.8, 45.18], [29.1, 45.18], [29.4, 45.16], [29.68, 45.16], [29.9, 45.12]],
  },
];

/** Nehrin üstünde sayılma eşiği: limana en yakın nehir noktası bundan uzaksa liman kıyıdadır. */
const ON_RIVER_KM = 60;

export function km(a: Position, b: Position): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b[1] - a[1]) / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(r(b[0] - a[0]) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export interface RiverAccess {
  river: string;
  /** Limandan nehir ağzının açığına; ilk nokta liman, son nokta deniz rotasının başladığı yer. */
  path: Position[];
}

/** Liman bir nehrin üstündeyse ağza inen yol; kıyı limanında null. */
export function riverAccess(port: Position): RiverAccess | null {
  let best: { river: River; i: number; d: number } | null = null;
  for (const river of RIVERS) {
    river.path.forEach((p, i) => {
      const d = km(port, p);
      if (!best || d < best.d) best = { river, i, d };
    });
  }
  const hit = best as { river: River; i: number; d: number } | null;
  if (!hit || hit.d > ON_RIVER_KM) return null;
  return { river: hit.river.id, path: [port, ...hit.river.path.slice(hit.i + 1)] };
}
