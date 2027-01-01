/**
 * Tyro yüzünün aklı (saf): günün durumundan maskotun ruh hâli, balonun söyleyecekleri ve
 * maskotun çizim seçenekleri. Kadran ve katman (`TyroLayer`) aynı sonucu okur; zamanlayıcı ve
 * DOM yok, testlenebilir.
 */
import { hhmm, nextItem, workState } from "../lib/dayModel"
import type { DayItem, DayModel, TyroItem } from "../lib/dayModel"

type Translate = (key: string, vars?: Record<string, string | number>) => string

export type Mood =
  "curious" | "listen" | "remind" | "after" | "focus" | "sleepy" | "worried" | "happy" | "normal"

/** Balondaki tek dokunuşluk eylem. */
export type BubbleAct =
  | { type: "join"; item: DayItem }
  | { type: "addFocus" }
  | { type: "ask"; prompt: string }
  | { type: "open"; href: string }

export interface BubbleItem {
  key: string
  text: string
  icon?: "spark" | "clock" | "task" | "up"
  tone?: "tyro" | "accent" | "task"
  act?: BubbleAct
  label?: string
}

export interface MoodLine {
  mood: Mood
  text: string
  act?: BubbleAct
  label?: string
}

/** Kısa an (selam, sevinç, dinleme): ruh hâlinin üstüne biner. */
export interface Moment {
  state: string
  say?: string
  expression?: string
}

/** Ruh hâli → maskotun durumu ve ifadesi (`mascot.mjs` › agentStates). */
export const MOOD_STATE: Record<Mood, { state: string; expression?: string }> = {
  happy: { state: "idle", expression: "excited" },
  listen: { state: "listening" },
  focus: { state: "working" },
  worried: { state: "waiting", expression: "surprised" },
  // Mesai sonrası da gözler açık: yalnız hareketsizlikte uyur (`useTyroMoment`).
  sleepy: { state: "idle", expression: "neutral" },
  curious: { state: "searching" },
  remind: { state: "speaking" },
  after: { state: "speaking" },
  normal: { state: "idle", expression: "attentive" },
}

/** Boşken maskot yerinde saymasın: gözleri açık ifadeler arasında sırayla geçer (4. = göz kırpma). */
export const IDLE_CYCLE = ["attentive", "curious", "excited", "attentive", "wink", "neutral"]
export const idleDelay = (step: number) => (step % IDLE_CYCLE.length === 4 ? 1600 : 6500)

const titleOf = (x: { title: string }) => x.title.split(" · ")[0]

/** Sakin hâller: maskot ifade döngüsüyle canlı kalır. */
export const calmMood = (m: Mood) => m === "normal" || m === "happy" || m === "sleepy"

/** Türkçe bulunma eki ("14:30'da", "15:00'te"): son okunan sayıya göre. Öteki diller yok sayar. */
export function trLoc(m: number): string {
  const n = Math.round(m) % 60 || Math.floor(m / 60) % 24 || 12
  const ones = n % 10
  if (ones) return ["", "de", "de", "te", "te", "te", "da", "de", "de", "da"][ones]
  return ({ 1: "da", 2: "de", 3: "da", 4: "ta", 5: "de" } as Record<number, string>)[n / 10] ?? "de"
}

/** Süre: "40 dk", "2 sa", "1 sa 15 dk". */
export function dur(m: number, t: Translate): string {
  const r = Math.max(1, Math.round(m))
  if (r < 60) return t("kadran.tyro.durMin", { m: r })
  const h = Math.floor(r / 60)
  return r % 60 ? t("kadran.tyro.durHourMin", { h, m: r % 60 }) : t("kadran.tyro.durHour", { h })
}

const joinAct = (x: DayItem | null | undefined) =>
  x?.joinUrl ? { act: { type: "join" as const, item: x }, label: "kadran.tyro.join" } : {}

/** Gece biter (dakika): bundan önce gün kapanmış sayılır; selamın gece aralığıyla aynı. */
const NIGHT_END = 5 * 60

/** Günün durumu → ruh hâli ve günün cümlesi (sırası önemli: ilk tutan söyler). */
export function insanMood(
  model: DayModel,
  now: number,
  scrubbing: boolean,
  t: Translate,
): MoodLine {
  if (scrubbing) return { mood: "curious", text: t("kadran.tyro.scrub") }
  const items = model.items
  const meets = items.filter((x) => x.kind === "meet" && !x.prop)
  const n = nextItem(model, now)
  const live = meets.find((x) => x.start <= now && now < x.end)
  if (live)
    return {
      mood: "listen",
      text: t("kadran.tyro.live", { title: titleOf(live), n: Math.ceil(live.end - now) }),
      ...joinAct(live),
    }
  if (n && n.kind === "meet" && n.start > now && n.start - now <= 10)
    return {
      mood: "remind",
      text: t("kadran.tyro.remind", { n: Math.ceil(n.start - now), title: titleOf(n) }),
      ...joinAct(n),
    }
  const ended = meets
    .filter((x) => x.end <= now && now - x.end < 10)
    .sort((a, b) => b.end - a.end)[0]
  if (ended)
    return {
      mood: "after",
      text: t("kadran.tyro.ended", { title: titleOf(ended) }),
      act: { type: "ask", prompt: t("kadran.tyro.askSummary", { title: titleOf(ended) }) },
      label: "kadran.tyro.summarize",
    }
  const fo = items.find((x) => x.kind === "focus" && !x.prop && x.start <= now && now < x.end)
  if (fo) return { mood: "focus", text: t("kadran.tyro.focusing", { left: dur(fo.end - now, t) }) }
  // Hafta sonu mesai yok: "Takvim boş" ya da "Günü kapattın" yerine hafta sonu selamı.
  if (model.weekend) return { mood: "happy", text: t("kadran.tyro.weekend") }
  // Gece yarısından sonra (05:00'e kadar) gün kapanmış sayılır: "Takvim boş, nefes alabilirsin"
  // gece söylenmez, alttaki "Bugünlük bu kadar" kapsülüyle aynı şeyi söyler.
  if (now >= model.work.end || now < NIGHT_END) {
    const more = items.find((x) => x.after && x.start > now)
    return more
      ? {
          mood: "sleepy",
          text: t("kadran.tyro.oneMore", { time: hhmm(more.start), sfx: trLoc(more.start) }),
        }
      : { mood: "sleepy", text: t("kadran.tyro.dayDone") }
  }
  const cs = items
    .filter((x) => x.conflict && x.end > now)
    .map((x) => x.start)
    .sort((a, b) => a - b)
  const clashAt = cs.length ? (cs[1] ?? cs[0]) : null
  if (clashAt !== null && clashAt - now < 150)
    return {
      mood: "worried",
      text: t("kadran.tyro.clash", { time: hhmm(clashAt), sfx: trLoc(clashAt) }),
    }
  const prop = items.find((x) => x.prop && x.kind === "focus" && x.end > now)
  const addFocus = prop ? { act: { type: "addFocus" as const }, label: "kadran.tyro.addFocus" } : {}
  if (!n) return { mood: "happy", text: t("kadran.tyro.free") }
  if (n.start - now > 60)
    return {
      mood: "happy",
      text: t("kadran.tyro.freeFor", { d: dur(n.start - now, t) }),
      ...addFocus,
    }
  // Teslimlerin saati yok (gün sonunda toplanır): "… sonra" değil "… içinde teslim".
  if (n.kind === "task")
    return {
      mood: "normal",
      text: t("kadran.tyro.taskDue", { d: dur(n.start - now, t), title: titleOf(n) }),
    }
  return {
    mood: "normal",
    text:
      n.start <= now
        ? t("kadran.tyro.nowItem", { title: titleOf(n) })
        : t("kadran.tyro.soon", { d: dur(Math.ceil(n.start - now), t), title: titleOf(n) }),
    ...(n.start - now <= 15 ? joinAct(n) : {}),
  }
}

function tyroAct(a: TyroItem): Pick<BubbleItem, "act" | "label"> {
  const label = a.actLabel
  if (!a.act) return {}
  if (a.act.type === "addFocus") return { act: { type: "addFocus" }, label }
  if (a.act.type === "ask") return { act: { type: "ask", prompt: a.act.prompt }, label }
  return { act: { type: "open", href: a.act.href }, label }
}

/** Üstüne gelinen işin tek satırı: "14:00–15:00 · Tedarikçi görüşmesi". */
export function hoverLine(x: DayItem | TyroItem): string {
  const s = "at" in x ? x.at : x.start
  const e = "at" in x ? x.at : x.end
  return `${hhmm(s)}${e !== s ? `–${hhmm(e)}` : ""} · ${x.title}`
}

/**
 * Balonun sırası: günün cümlesi · TYRO'nun bekleyen önerileri (en çok 2) · mesainin durumu ·
 * bugünün teslimleri. Kısa an ya da uyku varsa yalnız o.
 */
export function bubItems(model: DayModel, now: number, line: MoodLine, t: Translate): BubbleItem[] {
  const list: BubbleItem[] = [{ key: "mood", text: line.text, act: line.act, label: line.label }]
  // Penceresi geçmiş odak önerisi söylenmez ("Ekle" artık anlamsız).
  const stale = ({ act }: TyroItem) =>
    act?.type === "addFocus" && (model.items.find((x) => x.id === act.item)?.end ?? Infinity) <= now
  for (const a of model.tyro.filter((x) => x.status === "wait" && !stale(x)).slice(0, 2))
    list.push({
      key: a.id,
      text: a.title.replace(/"([^"]*)"/g, "“$1”"),
      icon: "spark",
      tone: "tyro",
      ...tyroAct(a),
    })
  // Hafta sonu mesai ve "bugün teslim" cümleleri söylenmez.
  if (model.weekend) return list
  const ws = workState(model, now)
  if (ws.before)
    list.push({
      key: "work",
      text: t("kadran.tyro.workStarts", {
        time: hhmm(model.work.start),
        sfx: trLoc(model.work.start),
      }),
      icon: "clock",
      tone: "accent",
    })
  else if (!ws.done)
    list.push({
      key: "work",
      text: t("kadran.tyro.workLeft", { d: dur(ws.left, t) }),
      icon: "clock",
      tone: "accent",
    })
  const due = model.items.filter((x) => x.kind === "task" && !x.done).length
  if (due && !ws.done)
    list.push({
      key: "tasks",
      text: t("kadran.tyro.tasksDue", { n: due }),
      icon: "task",
      tone: "task",
    })
  return list
}

/** Önümüzdeki iki saatin toplantı yükü (0–1): maskotun ışıltısı ve hızı. */
export function dayLoad(model: DayModel, now: number): number {
  const busy = model.items
    .filter((x) => x.kind === "meet" && !x.prop && x.end > now && x.start < now + 120)
    .reduce((s, x) => s + Math.min(x.end, now + 120) - Math.max(x.start, now), 0)
  return Math.min(1, busy / 120)
}

export interface FaceInput {
  mood: Mood
  moment: Moment | null
  asleep: boolean
  scrubbing: boolean
  idleStep: number
  special: "birthday" | "anniversary" | null
  load: number
  reduce: boolean
}

/** Maskotun çizim seçenekleri (`renderMascot`; kimlik, renk ve kostüm `TyroFace`te). */
export function faceOptions(f: FaceInput) {
  const idle = calmMood(f.mood) && !f.moment && !f.asleep
  let st: { state: string; expression?: string } = { ...MOOD_STATE[f.mood] }
  if (idle && f.idleStep) st.expression = IDLE_CYCLE[f.idleStep % IDLE_CYCLE.length]
  if (f.asleep && !f.scrubbing) st = { state: "sleeping" }
  if (f.moment)
    st = {
      state: f.moment.state,
      ...(f.moment.expression ? { expression: f.moment.expression } : {}),
    }
  const lv = Math.round(f.load * 3)
  return {
    ...st,
    glasses: f.mood === "focus" && !f.moment,
    special: f.special,
    glow: 0.4 + lv * 0.15,
    speed: 0.85 + lv * 0.15,
    motion: !f.reduce,
    idle,
  }
}

/** Selam: günün saatine göre; gece başlıktaki selamla (`lib/greeting`) aynı saatlerde. */
export const greetKey = (now: number) =>
  now < NIGHT_END || now >= 22 * 60
    ? "kadran.tyro.helloNight"
    : now < 11 * 60
      ? "kadran.tyro.helloMorning"
      : now < 18 * 60
        ? "kadran.tyro.helloDay"
        : "kadran.tyro.helloEvening"
