import "@/lib/i18n/selfService"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import Beach02Icon from "@hugeicons/core-free-icons/Beach02Icon"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon"
import MoneyReceive01Icon from "@hugeicons/core-free-icons/MoneyReceive01Icon"
import { number } from "../kinds"

export const ALERT_LOOK = {
  returned: { icon: Alert02Icon, tone: "warning" },
  unsubmitted: { icon: Invoice03Icon, tone: "warning" },
  unsettledAdvance: { icon: MoneyReceive01Icon, tone: "warning" },
  nextLeave: { icon: Beach02Icon, tone: "info" },
  yearEnd: { icon: Calendar03Icon, tone: "info" },
}

export const ALERT_TONE = {
  warning: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  info: "bg-brand/10 text-brand-ink",
}

export const ASKABLE = new Set(["returned", "unsubmitted", "unsettledAdvance"])

export function alertSentence(alert, t, locale) {
  if (alert.id === "yearEnd")
    return t("selfService.alert.yearEnd", { n: number(alert.remain, locale) })
  const n = alert.id === "nextLeave" ? alert.inDays : alert.count
  return t(`selfService.alert.${alert.id}.${n === 1 ? "one" : "other"}`, { n: number(n, locale) })
}

export function alertQuestion(alert, t) {
  const list = (alert.numbers ?? []).filter(Boolean)
  return t(`selfService.alert.ask.${alert.id}.${list.length === 1 ? "one" : "other"}`, {
    numbers: list.join(", "),
  })
}

export function alertShort(alert, t, locale) {
  if (alert.id === "yearEnd")
    return t("selfService.alert.short.yearEnd", { n: number(alert.remain, locale) })
  if (alert.id === "nextLeave")
    return t(`selfService.alert.short.nextLeave.${alert.inDays === 1 ? "one" : "other"}`, {
      n: number(alert.inDays, locale),
    })
  return t(`selfService.alert.short.${alert.id}`, { n: number(alert.count, locale) })
}
