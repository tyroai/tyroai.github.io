import { itemAct, meetAction } from "../lib/meetPhase"
import { DoneMark } from "./DoneMark"
import { InviteAnswer } from "./InviteAnswer"
import { SkipFocus } from "../SkipFocus"

/**
 * Satırın tek eylemi: öneriyi ekle, görevi tamamla, daveti yanıtla, TYRO'ya sor; toplantıda evreye
 * göre (uygulamanın toplantı penceresi gibi) Hazırlan · Katıl · Özet. Geçmiş satırda yalnız bitmiş
 * toplantının Özet'i ve açık görevin Tamamla'sı.
 */
export function rowAction(x, now, actions, t, past = false) {
  if (past && ("at" in x || x.prop)) return null
  if ("at" in x) {
    if (!x.act) return null
    const run = () =>
      x.act.type === "addFocus"
        ? actions.addFocus()
        : x.act.type === "ask"
          ? actions.ask(x.act.prompt)
          : null
    return (
      <>
        {x.act.type === "addFocus" && <SkipFocus actions={actions} t={t} row />}
        <button type="button" className="kd-soft kd-press" onClick={run}>
          {t(x.actLabel ?? "kadran.act.open")}
        </button>
      </>
    )
  }
  // Odak önerisi: × (istemiyorum, önce sorar) · Ekle.
  if (x.prop)
    return (
      <>
        <SkipFocus actions={actions} t={t} row />
        <button type="button" className="kd-soft kd-press" onClick={actions.addFocus}>
          {t("kadran.act.add")}
        </button>
      </>
    )
  // Tamamlanan görev: düğme yeşil "Tamamlandı" işaretine döner (geri bildirim; satır yerinde kalır).
  if (x.kind === "task" && x.done) return <DoneMark t={t} />
  if (x.kind === "task" && !x.done)
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.complete(x)}>
        {t("kadran.act.done")}
      </button>
    )
  // Davet gerçek saate göre: başlamadan Yanıtla, başladıysa Katıl, bittiyse Özet ya da hiç.
  if (x.invite && itemAct(x, now) === "answer")
    return <InviteAnswer item={x} onAnswer={actions.answer} />
  if (x.kind !== "meet") return null
  const act = meetAction(x, now)
  // Satırda Katıl da öteki eylemler gibi beyaz cam (ürün sahibi); siyah yalnız Sıradaki kapsülünde.
  if (act === "join")
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.join(x)}>
        {t("kadran.act.join")}
      </button>
    )
  if (act === "prepare" && !past)
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.prepare(x)}>
        {t("kadran.act.prepare")}
      </button>
    )
  if (act === "summary")
    return (
      <button type="button" className="kd-soft kd-press" onClick={() => actions.summary(x)}>
        {t("calendar.summary")}
      </button>
    )
  return null
}
