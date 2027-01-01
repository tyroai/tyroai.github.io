import { useEffect, useMemo, useRef } from "react"
import ViewOffSlashIcon from "@hugeicons/core-free-icons/ViewOffSlashIcon"
import { useLocale } from "@/hooks/useLocale"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { notify } from "@/lib/notify"
import { setPresentMode, usePresentMode } from "@/lib/presentMode"
import { setPrivateTitlesHidden } from "@/lib/privateTitles"
import { interruptsMuted } from "@/lib/quietMode"
import { useTrayCalendar } from "../headerWidgets/faces/usePeeks"
import { joinableMeeting, meetingKey } from "./joinModel"

const offered = new Set()

export function SmartPresent() {
  const { t } = useLocale()
  const cal = useTrayCalendar()
  const now = useMinuteNow().getTime()
  const present = usePresentMode()
  const live = useMemo(() => joinableMeeting(cal.events, now, 0), [cal.events, now])
  const auto = useRef(null)

  useEffect(() => {
    setPrivateTitlesHidden(present)
  }, [present])
  useEffect(() => () => setPrivateTitlesHidden(false), [])

  useEffect(() => {
    if (!live || present || interruptsMuted()) return
    const key = meetingKey(live)
    if (offered.has(key)) return
    offered.add(key)
    notify.ask(t("control.present.offer"), {
      description: t("control.present.offerSub"),
      icon: ViewOffSlashIcon,
      confirm: {
        label: t("control.present.turnOn"),
        onClick: () => {
          auto.current = key
          setPresentMode(true)
        },
      },
      cancel: { label: t("control.present.later") },
    })
  }, [live, present, t])

  useEffect(() => {
    if (!present) {
      auto.current = null
      return
    }
    const key = auto.current
    if (!key || (live && meetingKey(live) === key)) return
    auto.current = null
    setPresentMode(false)
    notify.info(t("control.present.autoOff"))
  }, [live, present, t])

  return null
}
