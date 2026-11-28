import "@/lib/i18n/tools"
import { useCallback, useEffect, useState } from "react"
import { BottomSheet } from "@/components/common/BottomSheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { LiveFloat } from "./LiveFloat"
import { LivePanel } from "./LivePanel"
import { LIVE_LANGS } from "./liveSpeech"
import { useLiveCaptions } from "./useLiveCaptions"
import { LIVE_EVENT, liveHandoff, setLiveListening } from "./liveIntent"

// Dil seçimi ve sesli okuma tercihi (kişisel değil).
const PREF = "tyro-live-translate-v1"

function readPref(ui) {
  try {
    const v = JSON.parse(window.localStorage.getItem(PREF) ?? "null")
    if (v && LIVE_LANGS.includes(v.source) && LIVE_LANGS.includes(v.target)) return v
  } catch {
    // Depo kapalı: varsayılan.
  }
  const source = LIVE_LANGS.includes(ui) ? ui : "tr"
  return { source, target: source === "en" ? "tr" : "en", speak: false }
}

/**
 * Canlı çevirinin penceresi — Denetim Merkezi'nin "Canlı çeviri" kutucuğundan açılır (header'da ayrı
 * düğme yok): masaüstünde Denetim'in düğmesinin altında cam pencere (`LiveFloat`), telefonda alt
 * çekmece (`BottomSheet`). Dinleme motoru burada yaşar: pencere kapansa da sürer (konuşma başka
 * sekmede ya da videoda oynarken); Denetim'in düğmesinde ses dalgası görünür. Durdur ile ya da sayfa
 * yenilenince biter.
 */
export default function LiveTranslateCenter() {
  const { t, locale } = useLocale()
  const mobile = useIsMobile()
  const [pref, setPref] = useState(() => readPref(locale))
  const [open, setOpen] = useState(() => liveHandoff.open)
  useEffect(() => {
    try {
      window.localStorage.setItem(PREF, JSON.stringify(pref))
    } catch {
      // Depo kapalı: tercih bu oturumda kalır.
    }
  }, [pref])
  const live = useLiveCaptions(pref)
  useEffect(() => setLiveListening(live.listening), [live.listening])
  useEffect(() => {
    liveHandoff.open = false
    const onOpen = () => {
      liveHandoff.open = false
      setOpen(true)
    }
    window.addEventListener(LIVE_EVENT, onOpen)
    return () => window.removeEventListener(LIVE_EVENT, onOpen)
  }, [])
  const close = useCallback(() => setOpen(false), [])
  const title = t("tools.live.title")

  if (mobile)
    return (
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        returnFocus={() => document.querySelector('[data-tour="control"]')}
      >
        {open && <LivePanel live={live} pref={pref} setPref={setPref} mobile />}
      </BottomSheet>
    )
  return (
    <LiveFloat open={open} onClose={close} label={title}>
      <LivePanel live={live} pref={pref} setPref={setPref} />
    </LiveFloat>
  )
}
