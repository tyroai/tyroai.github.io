
const SPEECH = {
  tr: "tr-TR",
  en: "en-US",
  ru: "ru-RU",
  ar: "ar-SA",
  zh: "zh-CN",
  ro: "ro-RO",
  nl: "nl-NL",
  es: "es-ES",
  de: "de-DE",
  fr: "fr-FR",
}

export const LIVE_LANGS = Object.keys(SPEECH)

export const speechLang = (code) => SPEECH[code] ?? code

export function speechRecognitionCtor() {
  if (typeof window === "undefined") return null
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null
}

export function readResults(event) {
  const finals = []
  let interim = ""
  for (let i = event.resultIndex; i < event.results.length; i++) {
    const r = event.results[i]
    const text = r[0]?.transcript ?? ""
    if (r.isFinal) {
      const clean = text.trim()
      if (clean) finals.push(clean)
    } else interim += text
  }
  return { finals, interim: interim.trim() }
}

export function tailWords(text, n = 40) {
  const words = String(text ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  return words.length > n ? `… ${words.slice(-n).join(" ")}` : words.join(" ")
}

export function speechErrorKind(code) {
  if (code === "not-allowed" || code === "service-not-allowed") return "mic"
  if (code === "audio-capture") return "noMic"
  if (code === "network") return "network"
  if (code === "language-not-supported") return "lang"
  return null
}
