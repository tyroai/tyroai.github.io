import { useCallback, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { useLocale } from "@/hooks/useLocale"
import { respondToInvite } from "@/lib/calendarInvites"
import { createFocusBlock, deleteFocusBlock, freeWindows } from "@/lib/focusWindow"
import { resolveJoinUrl } from "@/lib/meetingJoin"
import { STATUS } from "@/lib/graph"
import { notify } from "@/lib/notify"
import { openInTeams } from "@/lib/teamsJoin"
import { buildDay, hhmm } from "./lib/dayModel"
import { isSkipped, readFocusSkips, writeFocusSkips } from "./lib/focusSkip"
import { sampleEvents, sampleTasks, worstEvents, worstTasks } from "@/dev/kadranSamples"

const UNDO_MS = 8000
const DEMO_TASKS = import.meta.env.DEV ? sampleTasks() : null
const WORST_TASKS = import.meta.env.DEV ? worstTasks() : null
// TYRO'nun odak önerisi: bugünün ilk en az 45 dakikalık boş penceresi, en çok bir saat.
const FOCUS_MIN = 45
const FOCUS_MAX = 60

const minutesOf = (d) => d.getHours() * 60 + d.getMinutes()
const dateAt = (m) => {
  const d = new Date()
  d.setHours(0, m, 0, 0)
  return d
}

/**
 * Kadranın günü ve eylemleri — sayfanın verisinden (`env`: takvim, To Do): model (`lib/dayModel`),
 * gerçek "şimdi" (dakika), TYRO'nun önerilerinin işleri (odak bloğunu takvime yazmak, sohbete
 * sormak), toplantıya katılmak ve görevi tamamlamak. Önerinin eklenmesi "Geri al"lı bildirimle.
 */
export function useKadranDay(env) {
  const { t } = useLocale()
  const { instance, accounts } = useMsal()
  const { cal, focus } = env.ctx
  const nowMs = env.now
  const day = useMemo(() => {
    const d = new Date(nowMs)
    d.setHours(0, 0, 0, 0)
    return d
  }, [nowMs])
  const real = minutesOf(new Date(nowMs))
  // DEV: `?kadranDemo=1` örnek gün (oturumsuz geliştirmede takvim boş); üretimde ölü kod.
  const demoKey = import.meta.env.DEV
    ? new URLSearchParams(window.location.search).get("kadranDemo")
    : null
  const demo = demoKey != null
  const worst = demoKey === "worst"
  const realEvents = cal?.status === "ready" ? cal.events : null
  const events = useMemo(
    () => (worst ? worstEvents(new Date()) : demo ? sampleEvents(new Date()) : realEvents),
    [demo, worst, realEvents],
  )
  // Örnek günde Tamamla yerel (To Do'ya gitmez): tamamlanma görünümü oturumsuz denenebilsin.
  const [demoDone, setDemoDone] = useState(() => new Set())
  const demoTasks = useMemo(
    () =>
      (worst ? WORST_TASKS : DEMO_TASKS)?.map((x) =>
        demoDone.has(x.id) ? { ...x, done: true } : x,
      ),
    [worst, demoDone],
  )
  const tasks = demo ? demoTasks : focus?.mode === "todo" && !focus.loading ? focus.tasks : null
  // Az önce eklenen odak bloğu takvim yenilenene dek öneri olarak kalmasın.
  const [added, setAdded] = useState(null)
  // "İstemiyorum" denen boş aralıklar (bugün): o boşlukta bir daha odak önerilmez.
  const dayMs = day.getTime()
  const [skips, setSkips] = useState(() => ({ day: dayMs, spans: readFocusSkips(dayMs) }))
  const spans = skips.day === dayMs ? skips.spans : readFocusSkips(dayMs)

  const focusWindow = useMemo(() => {
    if (!events || added === dayMs) return null
    const w = freeWindows(events, day, new Date(nowMs), { min: FOCUS_MIN }).find(
      (g) => !isSkipped(spans, minutesOf(g.start), minutesOf(g.end)),
    )
    if (!w) return null
    const start = minutesOf(w.start)
    return { start, end: start + Math.min(FOCUS_MAX, w.minutes), gap: [start, minutesOf(w.end)] }
    // Dakikada bir yeniden hesap yeter (`nowMs` dakikalık).
  }, [events, day, dayMs, nowMs, added, spans])

  // Odak istemiyorum: önerinin boşluğu bugün bir daha önerilmez; bildirimde Geri al.
  const skipFocus = useCallback(() => {
    if (!focusWindow) return
    const next = [...spans, focusWindow.gap]
    writeFocusSkips(dayMs, next)
    setSkips({ day: dayMs, spans: next })
    notify.success(t("kadran.focusSkipped"), {
      duration: UNDO_MS,
      action: {
        label: t("widgets.undo"),
        onClick: () => {
          writeFocusSkips(dayMs, spans)
          setSkips({ day: dayMs, spans })
        },
      },
    })
  }, [focusWindow, spans, dayMs, t])

  const model = useMemo(
    () => buildDay({ events, tasks, day, t, focusWindow, now: real }),
    [events, tasks, day, t, focusWindow, real],
  )

  const addFocus = useCallback(async () => {
    if (!focusWindow) return
    const start = dateAt(focusWindow.start)
    const end = dateAt(focusWindow.end)
    const res = await createFocusBlock(instance, accounts[0], {
      start,
      end,
      subject: t("kadran.focusSubject"),
    })
    if (res.status !== STATUS.ready) {
      notify.error(t("kadran.focusFailed"))
      return
    }
    setAdded(day.getTime())
    const id = res.data?.id
    notify.success(
      t("kadran.focusAdded", { time: `${hhmm(focusWindow.start)}–${hhmm(focusWindow.end)}` }),
      {
        duration: UNDO_MS,
        action: id
          ? {
              label: t("widgets.undo"),
              onClick: async () => {
                await deleteFocusBlock(instance, accounts[0], id)
                setAdded(null)
                cal.refresh?.()
              },
            }
          : undefined,
      },
    )
    cal.refresh?.()
  }, [focusWindow, instance, accounts, t, day, cal])

  // Katıl: bağlantı listede yoksa (Outlook'un klasik Teams eklentisi linki gövdeye yazar) Graph'tan
  // bulunur (`lib/meetingJoin`); bulunamazsa söylenir. Pencere hemen açılır (açılır pencere engeli).
  const join = useCallback(
    async (item) => {
      // Teams toplantısı önce masaüstü uygulamasında (`openInTeams`); öteki sağlayıcılar web'de.
      if (item?.joinUrl) {
        if (!openInTeams(item.joinUrl, t))
          window.open(item.joinUrl, "_blank", "noopener,noreferrer")
        return
      }
      const id = item?.source?.type === "event" ? item.source.id : null
      if (!id) return
      const win = window.open("", "_blank")
      const url = await resolveJoinUrl(instance, accounts[0], id)
      if (url && openInTeams(url, t)) win?.close()
      else if (url && win) win.location.href = url
      else {
        win?.close()
        notify.error(t("kadran.joinMissing"))
      }
    },
    [instance, accounts, t],
  )

  // Davete yanıt: uygulamanın kendi yolu (`lib/calendarInvites`), düzenleyiciye bildirimle.
  const answer = useCallback(
    async (item, action) => {
      const id = item?.source?.type === "event" ? item.source.respondId : null
      if (!id) return
      const res = await respondToInvite(instance, accounts[0], id, action)
      if (res.status === STATUS.ready) {
        notify.success(t(`myspace.invite.sent.${action}`))
        cal.refresh?.()
      } else notify.error(t("myspace.invite.failed"))
    },
    [instance, accounts, t, cal],
  )

  const complete = useCallback(
    (item) => {
      if (item?.source?.type !== "task") return
      if (demo) setDemoDone((s) => new Set(s).add(item.source.id))
      else focus?.toggle?.(item.source.id)
    },
    [focus, demo],
  )

  const loading = cal?.status === "loading"
  return { model, events, real, day, loading, addFocus, skipFocus, join, answer, complete }
}
