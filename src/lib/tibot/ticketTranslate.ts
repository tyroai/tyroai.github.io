import { createWatched, detectLanguage } from "@/lib/onDeviceTranslate"

/**
 * Talep penceresinde "Çevir": konu ve notlar hedef dile çevrilir. Çeviri cihazda yapılır
 * (`lib/onDeviceTranslate`, masaüstü Chrome); metin cihazdan çıkmaz.
 */

export interface Translator {
  translate(text: string): Promise<string>
  destroy?(): void
}

/** Dil tanıma ve çevirmen kurma — testte sahtesi verilir. */
export interface TranslateEngine {
  detect(text: string): Promise<string | null>
  /** Dil çifti cihazda yoksa `null`. */
  translator(source: string, target: string): Promise<Translator | null>
}

export interface TranslateOutcome {
  /** Kırpılmış asıl metin → gösterilecek metin (çevrilemeyen asıl hâliyle). */
  texts: Map<string, string>
  /** En az bir dil çifti cihazda yoktu. */
  unsupported: boolean
  /** En az bir metin gerçekten çevrildi. */
  changed: boolean
}

const cacheKey = (target: string, text: string) => `${target}\u0000${text}`

// Satır satır: çevirmen satır sonlarını korumuyor, not paragrafları birleşmesin.
async function translateLines(text: string, tr: Translator): Promise<string> {
  const out: string[] = []
  for (const line of text.split("\n")) out.push(line.trim() ? await tr.translate(line) : line)
  return out.join("\n")
}

function mostCommon(values: readonly string[]): string | null {
  const counts = new Map<string, number>()
  let best: string | null = null
  for (const v of values) {
    const n = (counts.get(v) ?? 0) + 1
    counts.set(v, n)
    if (best === null || n > (counts.get(best) ?? 0)) best = v
  }
  return best
}

/**
 * Metinleri `target` diline çevirir. Dili anlaşılamayan kısa metin (çoğu zaman konu) talebin geri
 * kalanında en sık görülen dilden çevrilir; hiç dil anlaşılamazsa asıl hâli kalır. Aynı dil çifti
 * için tek çevirmen kurulur. `cache` pencere açık kaldıkça dil değiştirip geri dönmeyi hızlandırır.
 */
export async function translateTexts(
  texts: readonly string[],
  target: string,
  engine: TranslateEngine,
  cache: Map<string, string> = new Map(),
): Promise<TranslateOutcome> {
  const out = new Map<string, string>()
  const todo: string[] = []
  for (const raw of texts) {
    const text = String(raw ?? "").trim()
    if (!text || out.has(text) || todo.includes(text)) continue
    const hit = cache.get(cacheKey(target, text))
    if (hit !== undefined) out.set(text, hit)
    else todo.push(text)
  }

  const detected = new Map<string, string | null>()
  for (const text of todo) detected.set(text, await engine.detect(text))
  const fallback = mostCommon([...detected.values()].filter((v): v is string => Boolean(v)))

  const bySource = new Map<string, string[]>()
  for (const text of todo) {
    const source = detected.get(text) ?? fallback
    if (!source || source === target) {
      out.set(text, text)
      cache.set(cacheKey(target, text), text)
      continue
    }
    bySource.set(source, [...(bySource.get(source) ?? []), text])
  }

  let unsupported = false
  let changed = [...out].some(([from, to]) => from !== to)
  for (const [source, list] of bySource) {
    const tr = await engine.translator(source, target)
    if (!tr) {
      unsupported = true
      for (const text of list) out.set(text, text)
      continue
    }
    try {
      for (const text of list) {
        const done = await translateLines(text, tr)
        out.set(text, done)
        cache.set(cacheKey(target, text), done)
        if (done !== text) changed = true
      }
    } finally {
      tr.destroy?.()
    }
  }
  return { texts: out, unsupported, changed }
}

// `availability()` bazı kurulumlarda hiç dönmüyor (bkz. onDeviceTranslate): yanıtsızlık "yok" sayılır.
const ANSWER_MS = 2500

interface TranslatorApi {
  availability(pair: { sourceLanguage: string; targetLanguage: string }): Promise<string>
}

/** Tarayıcının yerleşik dil tanıyıcısı ve çevirmeni; `onProgress(0–1)` dil paketi inerken. */
export function deviceEngine(onProgress?: (p: number) => void): TranslateEngine {
  return {
    detect: (text) => detectLanguage(text, onProgress),
    async translator(source, target) {
      const api = (globalThis as { Translator?: TranslatorApi }).Translator
      if (!api) return null
      const pair = { sourceLanguage: source, targetLanguage: target }
      const answer = await Promise.race([
        api.availability(pair),
        new Promise<string>((resolve) => setTimeout(() => resolve("unavailable"), ANSWER_MS)),
      ]).catch(() => "unavailable")
      if (answer === "unavailable") return null
      return (await createWatched(api, pair, onProgress)) as Translator
    },
  }
}
