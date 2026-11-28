import type { Point } from "../lib/geometry"
import type { DayItem, DayModel, TyroItem } from "../lib/dayModel"

export type DialId = "saat" | "dijital" | "jarvis" | "insan"

type Translate = (key: string, vars?: Record<string, string | number>) => string

/** Kadran yüzünün çizim bağlamı (`DialFrame` her çizimde kurar). */
export interface DialCtx {
  model: DayModel
  /** Gösterilen an (dakika; gezinirken seçilen). */
  now: number
  /** Gerçek şimdi (dakika, saniyeli). */
  real: number
  scrubbing: boolean
  date: Date
  t: Translate
  locale: string
  /** Mesai halkası açık mı (ayar; yüz destekliyorsa çizer). */
  workRing: boolean
  /** Paletin durakları (rgb), açık temada koyu uçlu. */
  pal: number[][]
  /** Mesai halkasının durakları: paletin ana tonu açıktan koyuya (`ringStops`). */
  ring?: number[][]
  /** Gün batımı (dakika) ya da bilinmiyor. */
  sunset: number | null
  reduce: boolean
  /** Bugün kişinin özel günü (doğum günü, iş yıl dönümü): Tyro'nun aksesuarı. */
  special: "birthday" | "anniversary" | null
}

/**
 * Kadran yüzü. SVG'yi `build` bir kez kurar (tikler, rakamlar, sabit katmanlar), `draw` her
 * dakika ve gezinirken çizer. Etkileşimli her öğe `data-id` taşır (işin kimliği): çerçeve
 * üstüne gelince vurgular ve ipucunu açar, tıklayınca panelde gösterir. Öğeler `class` ile
 * boyanır (`dials/*.css`); renk ve ölçü CSS'te.
 */
export interface DialFace {
  id: DialId
  /** viewBox yarısı (kadran -vb..vb). */
  vb: number
  /** İpucunun yarıçapı (işin yayının ortası). */
  r: number
  /** Mesai halkasını bu yüz taşır mı. */
  workRing: boolean
  build(svg: SVGSVGElement, ctx: DialCtx): void
  draw(svg: SVGSVGElement, ctx: DialCtx): void
  /** "Şimdi" kapsülünün merkezden dikey yeri (viewBox birimi). */
  pill(ctx: DialCtx): number
  /** İpucunun yeri (verilmezse `pt(r, angS(mid))`). */
  tipPos?(item: DayItem | TyroItem, mid: number): Point
  /** Yüz kendi ipucunu söyler (Tyro balonda): çerçevenin ipucu kutusu açılmaz. */
  ownTip?: boolean
}

export type { DayItem, DayModel, TyroItem }
