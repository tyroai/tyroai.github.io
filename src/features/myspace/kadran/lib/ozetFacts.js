import { hhmm, nextItem } from "./dayModel"
import { itemAct } from "./meetPhase"

/**
 * Özet cümlesinin olguları (saf): sıradaki/süren iş, kalan toplantı · teslim · odak sayısı, mesai
 * sonrası toplantılar, ilk çakışma, gün bitti mi. Gezinirken (`scrubbing`) seçilen andan bakılır.
 */
export function ozetFacts(model, now, scrubbing) {
  const items = model.items
  const n = nextItem(model, now)
  const fut = items.filter((x) => !x.done && x.start > now && !x.prop && !x.after)
  const meets = fut.filter((x) => x.kind === "meet")
  const focus = fut.filter((x) => x.kind === "focus")
  const tasks = items.filter((x) => x.kind === "task" && !x.done)
  const night = items.filter((x) => x.after && x.start > now)
  // Hafta sonu gün "bitmiş" sayılır: Özet sıradaki iş gününü anlatır.
  const eod = (model.weekend || now >= model.work.end) && !scrubbing
  // Yanıtlanmamış davet "tamamladın"a sayılmaz.
  const doneMeets = items.filter((x) => x.kind === "meet" && !x.invite && x.end <= now)
  const arcs = items.filter((x) => x.kind !== "task" && !x.prop && x.end > now)
  let clashAt = null
  let clash = []
  for (const x of arcs)
    for (const y of arcs)
      if (x !== y && y.start < x.end && x.start < y.end) {
        const at = Math.max(x.start, y.start)
        if (clashAt === null || at < clashAt) {
          clashAt = at
          clash = [x.id, y.id]
        }
      }
  return { n, meets, focus, tasks, night, eod, doneMeets, clashAt, clash }
}

/**
 * TYRO'nun notları (panelde "N notu"): yanıt bekleyen davetler, geciken görevler, mesai sonrası
 * toplantılar — hepsi gerçek veriden, her biri tek eylemle. `now` GERÇEK saat (kadran çevrilse de):
 * bitmiş ya da başlamış (Katıl'lık) davet "yanıt bekliyor" sayılmaz, biten mesai sonrası toplantı da.
 * `forms`: imzalı formu bekleyen izinler (`lib/leaveForms`, en yakını önce); `formMeta(form)` satırın
 * alt yazısı. İmzala Self Servis'te o izni açar, Verdim formu gönderilmiş sayar. `skip`: çakışma
 * notunda ayrıca gösterilen davetler (genel davet notunda sayılmaz).
 */
export function noteItems(model, overdue, count, now, forms = [], formMeta, skip = null) {
  const out = []
  const invites = model.items
    .filter((x) => x.invite && itemAct(x, now) === "answer" && !skip?.has(x.id))
    .sort((a, b) => a.start - b.start)
  if (invites.length)
    out.push({
      id: "n:invite",
      kind: "meet",
      ids: invites.map((x) => x.id),
      title: count("noteInvite", invites.length),
      meta: `${invites[0].title.split(" · ")[0]} · ${hhmm(invites[0].start)}`,
      // En yakın davet: Kadran'dan yanıtlanır (Kabul et · Belki · Reddet).
      invite: invites[0],
      actLabel: "kadran.act.reply",
    })
  if (forms.length)
    out.push({
      id: "n:form",
      kind: "leave",
      ids: [],
      title: count("noteForm", forms.length),
      meta: formMeta ? formMeta(forms[0]) : "",
      to: `/self-service?tab=leave&ref=${encodeURIComponent(forms[0].id)}`,
      actLabel: "kadran.act.sign",
      handed: forms[0].id,
    })
  if (overdue.length)
    out.push({
      id: "n:overdue",
      kind: "task",
      ids: [],
      title: count("noteOverdue", overdue.length),
      meta: overdue
        .slice(0, 2)
        .map((x) => x.title)
        .join(" · "),
      to: "/todo",
      actLabel: "kadran.act.see",
    })
  const late = model.items.filter((x) => x.after && x.end > now)
  if (late.length)
    out.push({
      id: "n:after",
      kind: "meet",
      ids: late.map((x) => x.id),
      title: count("noteAfter", late.length),
      meta: `${late[0].title.split(" · ")[0]} · ${hhmm(late[0].start)}`,
      href: late[0].webLink ?? null,
      actLabel: "kadran.act.open",
    })
  return out
}
