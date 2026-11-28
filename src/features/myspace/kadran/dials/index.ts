import { classic } from "./classic"
import { digital } from "./digital"
import { smart } from "./smart"
import { tyro } from "./tyro"
import type { DialFace, DialId } from "./types"

/** Dört kadran yüzü (seçicideki sırayla). Varsayılan Tyro (ürün sahibi). */
export const DIALS: Record<DialId, DialFace> = {
  saat: classic,
  dijital: digital,
  jarvis: smart,
  insan: tyro,
}

export const DIAL_ORDER: DialId[] = ["saat", "dijital", "jarvis", "insan"]
export const DEFAULT_DIAL: DialId = "insan"

export const isDialId = (v: unknown): v is DialId =>
  typeof v === "string" && (DIAL_ORDER as string[]).includes(v)
