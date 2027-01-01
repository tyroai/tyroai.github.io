type T = (key: string, vars?: Record<string, unknown>) => string

interface CelebrationRow {
  title?: string
  person?: {
    source?: {
      person?: { name?: string }
      occasion?: { kind?: string; years?: number }
      self?: boolean
    }
  }
}

export interface CelebrationText {
  title: string
  what: string
  full: string
}

export function celebrationText(row: CelebrationRow, t: T): CelebrationText {
  const src = row.person?.source
  const occasion = src?.occasion
  const fallback = row.title ?? ""
  if (!occasion) return { title: fallback, what: "", full: fallback }
  const birthday = occasion.kind === "birthday"
  const years = !birthday && occasion.years ? t("plan.cele.years", { n: occasion.years }) : ""
  if (src?.self) {
    const title = t(birthday ? "plan.cele.myBirthday" : "plan.cele.myAnniversary")
    const what = years || t("person.selfDay")
    return { title, what, full: years ? `${title} · ${years}` : title }
  }
  const title = src?.person?.name || fallback
  const kind = t(birthday ? "plan.cele.birthday" : "plan.cele.anniversary")
  const what = years ? `${kind} · ${years}` : kind
  return { title, what, full: `${title} · ${what}` }
}
