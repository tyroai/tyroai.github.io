import "@/lib/i18n/kadran"
import "@/styles/kadran-glass.css"
import { useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { useReducedMotion } from "motion/react"
import { useLocale } from "@/hooks/useLocale"
import { usePalette } from "@/hooks/usePalette"
import { useTheme } from "@/hooks/useTheme"
import { prepareMeeting } from "@/components/common/event-detail/prepareMeeting"
import { openMeetingSummary } from "@/lib/summaryBus"
import { sunTimes } from "@/lib/sun"
import { DialFrame } from "./DialFrame"
import { FocusConfirm } from "./FocusConfirm"
import { useJustDone } from "./useJustDone"
import { DialPicker } from "./DialPicker"
import { KindLegend } from "./KindLegend"
import { NextPill } from "./NextPill"
import { DIALS } from "./dials"
import { DialLayer } from "./DialLayer"
import { byId } from "./lib/dayModel"
import { scrubFocus } from "./lib/scrubFocus"
import { onWhite, palStops, rgbText, ringStops } from "./lib/palStops"
import { useDialPref } from "./lib/kadranPrefs"
import { KadranPanel } from "./panel/KadranPanel"
import { KadranNav } from "./phone/KadranNav"
import { useKadranPhone } from "./phone/phoneView"
import { LazyTellWindow } from "./tell/LazyTellWindow"
import { useTellWindow } from "./tell/useTellWindow"
import { useKadranAsk } from "./useKadranAsk"
import { useKadranDay } from "./useKadranDay"
import "./card.css"

const minutesOf = (d) => d.getHours() * 60 + d.getMinutes()

/**
 * KADRAN KARTI — Kadran düzeninin kahramanı (prototip `b-kadran-sahne.html`): solda günün kadranı
 * (dört yüz: Klasik · Dijital · Akıllı · Tyro; varsayılan Tyro), altında "Sıradaki" kapsülü; sağda
 * gün paneli (Özet · Akış, TYRO'ya sor). Kadran ile panel tek durumu paylaşır: kadranı çevirince
 * (gezinme) Özet o anı anlatır, kadranda bir işe dokununca Akış o satırı gösterir, panelde bir
 * satırın ya da türün üstüne gelince kadranda o işler öne çıkar. Veriler gerçek (`useKadranDay`).
 */
export function KadranCard({ env }) {
  const { t, locale } = useLocale()
  const { theme } = useTheme()
  const { palette } = usePalette()
  const reduce = useReducedMotion()
  const day = useKadranDay(env)
  const dialId = useDialPref()
  const face = DIALS[dialId]
  const [scrub, setScrub] = useState(null)
  const [ownTab, setOwnTab] = useState("ozet")
  // Telefonda panelin sekmesi alttaki çubuğun görünümü (Özet · Akış); kadrandan Akış'a geçmek de
  // görünümü değiştirir. Gezinme (kadranı çevirmek) telefonda görünümü değiştirmez.
  const phone = useKadranPhone()
  const panelView = phone && (phone.view === "ozet" || phone.view === "akis") ? phone.view : null
  const tab = panelView ?? ownTab
  const setTab = (next) => (phone ? phone.setView(next) : setOwnTab(next))
  const [picked, setPicked] = useState(null)
  const [hl, setHl] = useState(null)
  const [hover, setHover] = useState(null)

  const dark = theme === "dark"
  // Palet ya da tema değişince duraklar yeniden okunur.
  const pal = useMemo(() => palStops(document.documentElement, dark), [dark, palette]) // eslint-disable-line react-hooks/exhaustive-deps
  // Mesai halkası: "Yeni sohbet"in logo renkleri (mavi → mor → pembe); ✓'nin gölgesi ortadaki mor.
  const ring = useMemo(
    () => ringStops(document.documentElement, dark),
    [dark, palette], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const ringEnd = useMemo(() => ({ "--kd-wend": rgbText(onWhite(ring[1])) }), [ring])
  const w = env.weather
  const coords = w?.status === "ready" ? w.forecast?.coords : null
  const sunset = useMemo(() => {
    const s = coords ? sunTimes(coords.lat, coords.lon, day.day) : null
    return s?.set ? minutesOf(s.set) : null
  }, [coords, day.day])
  const cel = env.celebration
  const special = cel?.birthday ? "birthday" : cel?.anniversary ? "anniversary" : null

  const ctx = useMemo(
    () => ({
      model: day.model,
      now: scrub ?? day.real,
      real: day.real,
      scrubbing: scrub !== null,
      date: day.day,
      t,
      locale,
      // Hafta sonu mesai halkası yok.
      workRing: !day.model.weekend,
      pal,
      ring,
      sunset,
      reduce: Boolean(reduce),
      special,
    }),
    [day.model, day.real, day.day, scrub, t, locale, pal, ring, sunset, reduce, special],
  )

  const onScrub = (m) => {
    setScrub(m)
    if (m !== null && !phone) setTab("ozet")
  }
  // Kadranda bir işe dokununca Akış açılır ve o satır seçilir.
  const onPick = (id) => {
    setPicked(id)
    setTab("akis")
  }
  // Tyro'nun sevinç anı: iş bitince ya da odak eklenince (kadranın maskotu 2,2 sn).
  const [moment, setMoment] = useState(null)
  const [askFocus, setAskFocus] = useState(false)
  const cheer = (key) => setMoment({ state: "success", say: t(key), at: Date.now() })
  const askBox = useKadranAsk(env)
  // Biten görev Özet'te hemen kaybolmaz: önce yeşil "Tamamlandı", sonra uçar (`justDone`).
  const [justDone, flyDone] = useJustDone()
  const tellUi = useTellWindow(locale)
  // Kadran çevrilirken akrebin altındaki iş: alt çubuk onu gösterir, halkada vurgulanır.
  const scrubbed = useMemo(
    () => (scrub === null ? null : scrubFocus(day.model, scrub)),
    [scrub, day.model],
  )
  const shown = hover
    ? (byId(day.model, hover) ?? null)
    : (scrubbed ?? (picked ? (byId(day.model, picked) ?? null) : null))
  const eventFor = (x) =>
    x?.source?.type === "event" ? (day.events ?? []).find((e) => e.id === x.source.id) : null
  const actions = {
    // "Önce sor": odak her yerden onay kartıyla eklenir; öneri çipi kendi kartını açar (`addFocusNow`).
    addFocus: () => setAskFocus("add"),
    // Önerinin ×'ı da önce sorar: "istemiyorum" denirse aynı boşlukta bir daha önerilmez.
    skipFocus: () => setAskFocus("skip"),
    addFocusNow: async () => {
      if (await day.addFocus()) cheer("kadran.cheer.focus")
    },
    // Hazır soru (hazırlık, günün özeti, toplantı özeti): sohbet çubuğuyla aynı yol — soru
    // asistana park edilir, sohbet paneli açılır, sayfa yerinde kalır.
    ask: (prompt) => askBox.park(prompt),
    join: day.join,
    answer: day.answer,
    // Toplantı evresinin eylemleri (uygulamanın toplantı penceresiyle aynı): öncesinde Hazırlan
    // (asistana hazır istem), bitince Özet (Copilot'un toplantı özeti).
    prepareEvent: (e) => prepareMeeting(e, t, locale),
    prepare: (x) => {
      const e = eventFor(x)
      if (e) prepareMeeting(e, t, locale)
    },
    summary: (x) => {
      const e = eventFor(x)
      if (e) openMeetingSummary(x.joinUrl ? { ...e, joinUrl: x.joinUrl } : e)
    },
    complete: (item) => {
      day.complete(item)
      cheer("kadran.cheer.task")
      flyDone(item.id)
    },
    askBox,
    // "TYRO'ya anlat": cümleden doğru form (izin · masraf · avans · toplantı · görev).
    tell: tellUi.show,
    // Sohbet çubuğu Özet'te: Akış açıksa önce Özet'e dönülür.
    focusAsk: () => {
      setTab("ozet")
      requestAnimationFrame(askBox.focus)
    },
    talk: () => {
      setTab("ozet")
      requestAnimationFrame(askBox.talk)
    },
  }

  return (
    <section
      className="kd-card"
      aria-label={t("widgets.kadran.title")}
      data-face={dialId}
      style={ringEnd}
    >
      <div className="kd-top">
        {/* Telefonda seçici sahne şeridinin solunda (yer `KadranHome`un yuvası). */}
        {phone?.pickerSlot ? (
          createPortal(<DialPicker value={dialId} />, phone.pickerSlot)
        ) : (
          <DialPicker value={dialId} />
        )}
        <KindLegend />
      </div>
      <div className="kd-body">
        <div className="kd-dialcol">
          <DialFrame
            face={face}
            ctx={ctx}
            onScrub={onScrub}
            onPick={onPick}
            onHover={setHover}
            highlight={hl ?? scrubbed?.id ?? null}
            label={t(`kadran.label.${dialId}`)}
          >
            {(layer) => (
              <DialLayer dialId={dialId} ctx={ctx} {...layer} actions={actions} moment={moment} />
            )}
          </DialFrame>
          {/* Kadran çevrilince kapsül de seçilen ana göre (prototip). */}
          <NextPill
            model={day.model}
            real={ctx.now}
            actual={day.real}
            // Üstüne gelinen önce (önizleme), sonra çevirirken akrebin altındaki, yoksa dokunulan.
            picked={shown}
            pinned={Boolean(picked) && shown?.id === picked}
            eventOf={eventFor}
            onUnpick={() => setPicked(null)}
            events={env.ctx.cal?.events}
            actions={actions}
          />
        </div>
        <KadranPanel
          model={day.model}
          events={day.events}
          ctx={ctx}
          tab={tab}
          setTab={setTab}
          picked={picked}
          setPicked={setPicked}
          hover={hover}
          onHighlight={setHl}
          actions={actions}
          env={env}
          justDone={justDone}
          loading={day.loading}
        />
      </div>
      {askFocus && (
        <FocusConfirm
          model={day.model}
          mode={askFocus}
          onOk={() => {
            setAskFocus(false)
            if (askFocus === "skip") {
              setPicked(null)
              day.skipFocus()
            } else actions.addFocusNow()
          }}
          onCancel={() => setAskFocus(false)}
        />
      )}
      {tellUi.used && <LazyTellWindow open={tellUi.open} onOpenChange={tellUi.setOpen} />}
      {phone && (
        <KadranNav
          view={phone.view}
          onView={phone.setView}
          onTalk={actions.talk}
          onNewChat={env.onNewChat}
        />
      )}
    </section>
  )
}
