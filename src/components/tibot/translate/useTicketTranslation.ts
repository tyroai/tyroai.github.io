import { useCallback, useEffect, useRef, useState } from "react"
import { onDeviceTranslateReady } from "@/lib/onDeviceTranslate"
import { deviceEngine, translateTexts } from "@/lib/tibot/ticketTranslate"

export type TranslateStatus = "idle" | "working" | "done" | "unsupported" | "error"

interface State {
  /** Hangi talebin çevirisi (pencere başka talebe geçince çeviri kendiliğinden kapanır). */
  key: unknown
  on: boolean
  status: TranslateStatus
  progress: number | null
  texts: Map<string, string>
}

const OFF: Omit<State, "key"> = { on: false, status: "idle", progress: null, texts: new Map() }

// Son seçilen dil oturum boyunca hatırlanır; varsayılan Türkçe (ürün sahibinin kararı).
let lastTarget = "tr"

/**
 * Talep penceresinin çevirisi: `translate(dil)` konu ve notları çevirir, `showOriginal()` asıl
 * metne döner, `tx(metin)` ekranda gösterilecek hâli verir. `ready`: cihazda çeviri var mı
 * (`null` = henüz bilinmiyor).
 */
export function useTicketTranslation(texts: readonly string[], key: unknown) {
  const [ready, setReady] = useState<boolean | null>(null)
  const [target, setTarget] = useState(lastTarget)
  const [state, setState] = useState<State>({ key, ...OFF })
  const runRef = useRef(0)
  const cache = useRef(new Map<string, string>())

  useEffect(() => {
    let alive = true
    onDeviceTranslateReady().then((ok: boolean) => alive && setReady(ok))
    return () => {
      alive = false
    }
  }, [])

  const current = state.key === key ? state : { key, ...OFF }

  // Çevirinin kendisi: durumu yalnız beklemeden sonra yazar (etkiden de güvenle çağrılır).
  const runTranslation = useCallback(
    async (lang: string): Promise<TranslateStatus | null> => {
      const id = ++runRef.current
      const live = () => id === runRef.current
      try {
        const engine = deviceEngine((p) => live() && setState((s) => ({ ...s, progress: p })))
        const out = await translateTexts(texts, lang, engine, cache.current)
        if (!live()) return null
        const status: TranslateStatus = out.unsupported && !out.changed ? "unsupported" : "done"
        setState({ key, on: status === "done", status, progress: null, texts: out.texts })
        return status
      } catch {
        if (!live()) return null
        setState({ key, ...OFF, status: "error" })
        return "error"
      }
    },
    [texts, key],
  )

  /** Kişinin bastığı çeviri. Sonuç durumu döner (çağıran bildirim gösterir); yerini yeni çeviri aldıysa `null`. */
  const translate = useCallback(
    (lang: string) => {
      lastTarget = lang
      setTarget(lang)
      setState((s) => ({ ...(s.key === key ? s : { key, ...OFF }), on: true, status: "working" }))
      return runTranslation(lang)
    },
    [key, runTranslation],
  )

  // Talep değişir (yeni not, düzenlenen konu): çeviri açıkken henüz çevrilmemiş metin gelirse o da
  // çevrilir. Öncekiler önbellekten gelir, yalnız yeni metin çevirmene gider.
  const missing =
    current.on &&
    current.status === "done" &&
    texts.some((x) => x.trim() && !current.texts.has(x.trim()))
  useEffect(() => {
    if (missing) void runTranslation(target)
  }, [missing, runTranslation, target])

  const showOriginal = useCallback(() => {
    runRef.current++
    setState({ key, ...OFF })
  }, [key])

  const { on, texts: map } = current
  const tx = useCallback(
    (text: string | null | undefined) =>
      on && text ? (map.get(String(text).trim()) ?? text) : (text ?? ""),
    [on, map],
  )

  return {
    ready,
    target,
    on: current.on,
    status: current.status,
    progress: current.progress,
    translate,
    showOriginal,
    tx,
  }
}
