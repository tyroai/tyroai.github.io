import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"


export const HR_AGENT = "tyroOffice"

const pad = (n) => String(n).padStart(2, "0")

export const delegateDate = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`

function who(person) {
  const address = person.address.trim()
  const name = (person.name || "").trim()
  return name && name.toLowerCase() !== address.toLowerCase() ? `${name} (${address})` : address
}

export function delegateQuestion(t, { person, start, end }) {
  return t("selfService.erp.delegate.ask", {
    who: who(person),
    start: delegateDate(start),
    end: delegateDate(end),
  })
}

export function askDelegate(t, plan) {
  setPendingAsk({ question: delegateQuestion(t, plan), agent: HR_AGENT })
  requestOpenChat({ focusComposer: Boolean(window.matchMedia?.("(pointer: fine)").matches) })
}
