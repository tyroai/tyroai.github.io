// Erişim talepleri: kurgusal bekleyenler + kapıdan gelen gerçek talep (defterdeki `requests`). Yanıtlanan kalkar, geçmişi `done`da durur.
import { REQUESTS } from "@/data/past.js"
import { levelOf } from "./access.js"
import { memo } from "./store.js"

/** Kapanmadan önceki düzeyi: kapıdan isteyen, yetkisini geri ister */
const before = (s, x) => s.log.find((l) => l.kind === "yetki" && l.who === x.who && l.app === x.app && l.to === "yok" && !l.undone && l.from)?.from ?? "gorur"
/** Bekleyenler; kapıdan gelen gerçek talep başta, sonra en eskisi: [{ id, who, app, at, why, want, real }] */
export const requests = memo((s) => [...REQUESTS, ...s.led.requests.map((x) => ({ want: before(s, x), why: "", ...x, real: true }))].filter((x) => !s.done[x.id] && (x.real || levelOf(x.who, x.app, s) === "yok")).sort((a, b) => !!b.real - !!a.real || a.at - b.at))
export const requestOf = (id) => requests().find((x) => x.id === id)
