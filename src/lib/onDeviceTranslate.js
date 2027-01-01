import { bcp47 } from "@/lib/intl-cache"


export const TRANSLATE_TARGETS = ["tr", "en", "ru", "ar", "zh", "ro", "nl", "es"]

const MIN_CONFIDENCE = 0.5
const ANSWER_MS = 2500

const STALL_MS = 10_000

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms)),
  ])

export function onDeviceTranslateSupported() {
  return "Translator" in globalThis && "LanguageDetector" in globalThis
}

let ready = null

export function onDeviceTranslateReady() {
  ready ??= onDeviceTranslateSupported()
    ? withTimeout(globalThis.LanguageDetector.availability(), ANSWER_MS).then(
        (answer) => answer !== "unavailable",
        () => false,
      )
    : Promise.resolve(false)
  return ready
}

export function pickTarget(source, uiLang) {
  if (source !== uiLang) return uiLang
  return uiLang === "en" ? "tr" : "en"
}

const primary = (tag) =>
  String(tag ?? "")
    .toLowerCase()
    .split("-")[0]

export function createWatched(api, options, onProgress) {
  return new Promise((resolve, reject) => {
    let settled = false
    let timer
    const arm = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        settled = true
        reject(new Error("stalled"))
      }, STALL_MS)
    }
    arm()
    api
      .create({
        ...options,
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => {
            if (settled) return
            arm()
            onProgress?.(e.loaded / (e.total || 1))
          })
        },
      })
      .then(
        (instance) => {
          clearTimeout(timer)
          if (settled) return instance.destroy?.()
          settled = true
          resolve(instance)
        },
        (err) => {
          clearTimeout(timer)
          if (settled) return
          settled = true
          reject(err)
        },
      )
  })
}

export async function detectLanguage(text, onProgress) {
  const detector = await createWatched(globalThis.LanguageDetector, {}, onProgress)
  try {
    const [top] = await detector.detect(text)
    if (!top || top.detectedLanguage === "und" || top.confidence < MIN_CONFIDENCE) return null
    return primary(top.detectedLanguage)
  } finally {
    detector.destroy?.()
  }
}

export async function translateOnDevice(text, { source, target, onProgress }) {
  const pair = { sourceLanguage: source, targetLanguage: target }
  const answer = await withTimeout(globalThis.Translator.availability(pair), ANSWER_MS).catch(
    () => "unavailable",
  )
  if (answer === "unavailable") return null
  const translator = await createWatched(globalThis.Translator, pair, onProgress)
  try {
    return await translator.translate(text)
  } finally {
    translator.destroy?.()
  }
}

const names = new Map()

export function languageName(code, locale) {
  let dn = names.get(locale)
  if (!dn) {
    dn = new Intl.DisplayNames([bcp47(locale)], { type: "language" })
    names.set(locale, dn)
  }
  return dn.of(code) ?? code
}
