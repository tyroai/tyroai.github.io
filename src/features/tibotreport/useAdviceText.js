import { useReport } from "./ReportContext"

/** Adımın yazısı: cümlelerin yer tutucuları (her tür yalnız kendi kanıtını taşır), başlığı ve türü. */
export function useAdviceText() {
  const { t, doc, words } = useReport()
  const name = (kind, item) => (item ? words.fullName(doc, { kind, id: item.id }) : "")
  const facts = ({ key, fact, perMonth }) => {
    if (key === "guide")
      return {
        n: words.num(fact.count),
        p: words.pct(fact.share),
        a: words.pct(fact.passed),
        b: words.pct(fact.others),
        dept: name("dept", fact.dept),
        k: words.num(fact.dept?.count ?? 0),
      }
    if (key === "train")
      return {
        // Yeri adımın türünün yanında yazıyor: başlıkta yinelenmez.
        dept: words.nameOf(doc, { kind: "dept", id: fact.dept }),
        topic: name("topic", fact.topics[0]),
        k: words.num(fact.people),
        n: words.num(fact.count),
        b: words.num(fact.blank),
        form: name("form", fact.form),
        f: words.num(fact.form?.count ?? 0),
        top: words.pct(fact.top),
      }
    return {
      n: words.num(perMonth),
      h: words.hours(fact.hours),
      p: words.pct(key === "fix" ? fact.repeat : fact.passed),
      form: name("form", fact),
      team: name("team", fact.team),
      dept: name("dept", fact.dept),
    }
  }
  const titleOf = (a) =>
    a.key === "guide" || a.key === "train"
      ? t(`tibotReport.advice.${a.key}.title`, facts(a))
      : facts(a).form
  const kindOf = (a) =>
    [
      t(`tibotReport.advice.${a.key}.kind`),
      a.key === "train" && words.underOf(doc, { kind: "dept", id: a.fact.dept }),
    ]
      .filter(Boolean)
      .join(" · ")
  return { facts, titleOf, kindOf }
}
