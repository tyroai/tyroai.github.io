import { Card } from "../../Section"
import { useReport } from "../../ReportContext"
import { SignalList } from "../../SignalList"
import { GAP_KEYS } from "../../lib/signals"

/** Dört liste, dört adımın kanıtı: tekrar, sorun, otomatikleşebilecek iş, boş alan. */
export function Evidence({ roots, gaps }) {
  const { t, doc, words, open } = useReport()
  const name = (kind, id) => words.nameOf(doc, { kind, id })
  const blank = (key) => doc.names[key].flatMap((n, id) => (n ? [] : [id]))
  const gap = (key, more) => () =>
    open({
      kind: "set",
      id: `gap-${key}`,
      label: t(`tibotReport.gaps.${key}`),
      where: { [key]: blank(key), ...more },
    })
  const gapPress = {
    form: () => open({ kind: "form", id: 0 }),
    service: gap("service"),
    country: gap("country"),
    agent: gap("agent", { status: "open" }),
  }
  const forms = (list, key, share) =>
    list.map((f) => ({
      key: f.id,
      pick: { kind: "form", id: f.id },
      name: name("form", f.id),
      sub: t(`tibotReport.${key}.sub`, { h: words.hours(f.hours), p: words.pct(f[share]) }),
      value: words.num(f.perMonth),
      tone: "calm",
    }))
  const card = (key, head, items) => (
    <Card
      title={t(`tibotReport.${key}.title`)}
      tip={t(`tibotReport.${key}.tip`)}
      lead={t(`tibotReport.${key}.lead`)}
    >
      <SignalList head={head.map((k) => t(`tibotReport.${k}`))} items={items} />
    </Card>
  )
  return (
    <div className="trp-pair">
      {card(
        "repeats",
        ["evidence.dept", "repeats.head"],
        roots.habits.map((h) => ({
          key: h.dept,
          pick: {
            kind: "dept",
            id: h.dept,
            where: { topic: h.topics.map((x) => x.id), mark: "repeat" },
          },
          name: name("dept", h.dept),
          under: words.underOf(doc, { kind: "dept", id: h.dept }),
          sub: t("tibotReport.repeats.sub", {
            k: words.num(h.people),
            n: words.num(h.count),
            topics: h.topics.map((x) => name("topic", x.id)).join(", "),
          }),
          value: words.pct(h.share),
          tone: "calm",
        })),
      )}
      {card("issues", ["evidence.form", "evidence.month"], forms(roots.issues, "issues", "repeat"))}
      {card(
        "automatic",
        ["evidence.form", "evidence.month"],
        forms(roots.requests, "automatic", "passed"),
      )}
      {card(
        "gaps",
        ["gaps.field", "gaps.head"],
        GAP_KEYS.map((key) => ({
          key,
          name: t(`tibotReport.gaps.${key}`),
          sub: t(`tibotReport.gaps.${key}.sub`),
          value: words.pct(gaps[key]),
          tone: "calm",
          onClick: gaps[key] ? gapPress[key] : undefined,
        })),
      )}
    </div>
  )
}
