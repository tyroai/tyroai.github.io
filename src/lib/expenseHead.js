import "@/lib/i18n/selfService"
import { getDateTimeFormat } from "@/lib/intl-cache"

export const SELF = "self"
export const OWN = "own"

export const initialHead = (company = OWN) => ({
  owner: SELF,
  company: company || OWN,
  title: null,
})

const MONTH = { month: "long" }
const YEAR = { year: "2-digit" }
const CHANNEL = "TYRO Self Servis"

export function defaultTitle(t, locale, date, name = "") {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date()
  const month = getDateTimeFormat(locale, MONTH).format(d)
  const when = t("selfService.form.head.titleMonth", {
    month: month.charAt(0).toLocaleUpperCase(locale) + month.slice(1),
    year: getDateTimeFormat(locale, YEAR).format(d),
  })
  return [when, CHANNEL, String(name ?? "").trim()].filter(Boolean).join(" | ")
}

export function titleName(head, owners, selfName = "") {
  const email = head?.owner
  if (!email || email === SELF) return selfName
  return (owners ?? []).find((o) => o.email === email)?.name || email
}

export const titleOf = (head, fallback) => String(head?.title ?? "").trim() || fallback

export const headChanged = (head, base = initialHead()) =>
  head.owner !== base.owner ||
  head.company !== base.company ||
  String(head.title ?? "").trim() !== ""

export function ownerPhrase(t, owner) {
  if (!owner || owner === SELF || !owner.email) return t("selfService.form.owner.self")
  return t("selfService.form.owner.other", { name: owner.name || owner.email, mail: owner.email })
}

export function headClauses(t, { company, title }) {
  const name = !company || company === OWN ? t("myspace.company.own") : company
  const out = t("myspace.clause.company", { value: name })
  return title ? out + t("selfService.form.clause.title", { value: title }) : out
}
