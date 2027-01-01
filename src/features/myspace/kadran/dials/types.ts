import type { Point } from "../lib/geometry"
import type { DayItem, DayModel, TyroItem } from "../lib/dayModel"

export type DialId = "saat" | "dijital" | "jarvis" | "insan"

type Translate = (key: string, vars?: Record<string, string | number>) => string

export interface DialCtx {
  model: DayModel
  now: number
  real: number
  scrubbing: boolean
  date: Date
  t: Translate
  locale: string
  workRing: boolean
  pal: number[][]
  ring?: number[][]
  sunset: number | null
  reduce: boolean
  special: "birthday" | "anniversary" | null
}

export interface DialFace {
  id: DialId
  vb: number
  r: number
  workRing: boolean
  build(svg: SVGSVGElement, ctx: DialCtx): void
  draw(svg: SVGSVGElement, ctx: DialCtx): void
  pill(ctx: DialCtx): number
  tipPos?(item: DayItem | TyroItem, mid: number): Point
  ownTip?: boolean
}

export type { DayItem, DayModel, TyroItem }
