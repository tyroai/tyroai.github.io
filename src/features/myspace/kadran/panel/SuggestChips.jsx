import { HugeiconsIcon } from "@hugeicons/react"
import BubbleChatSparkIcon from "@hugeicons/core-free-icons/BubbleChatSparkIcon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import PartyIcon from "@hugeicons/core-free-icons/PartyIcon"
import Target02Icon from "@hugeicons/core-free-icons/Target02Icon"
import TaskDaily01Icon from "@hugeicons/core-free-icons/TaskDaily01Icon"
import { useRef, useState } from "react"
import { LazyVoiceNote } from "@/components/voicenote/LazyVoiceNote"
import { useLocale } from "@/hooks/useLocale"
import { celebrateMessage, firstName, teamsChat } from "@/lib/celebrate"
import { useCircleCelebrations } from "../../hooks/useCircleCelebrations"
import { hhmm } from "../lib/dayModel"
import { ConfirmCard } from "./ConfirmCard"

/**
 * Hızlı eylem çipleri (TYRO'ya sor çubuğunun üstünde, cam kapsül): yalnız uygulamanın gerçekten
 * yaptığı işler — boş pencereye odak bloğu, sıradaki kalabalık toplantıya hazırlık, ekipten bugünkü
 * kutlama (Teams), günün özeti. İş yapan çip önce sorar (vizyon prototipinin varsayılanı "Önce
 * sor"): yerinde onay kartı açılır (`ConfirmCard`); sohbete giden çip doğrudan sohbete gider.
 */
export function SuggestChips({ model, actions, env }) {
  const { t } = useLocale()
  const colleagues = useCircleCelebrations()
  const [asking, setAsking] = useState(null)
  const [voice, setVoice] = useState(false)
  const row = useRef(null)
  const chips = []
  const win = model.items.find((x) => x.prop && x.kind === "focus")
  for (const x of model.tyro) {
    if (x.act?.type === "addFocus")
      chips.push({
        id: x.id,
        icon: Target02Icon,
        label: t("kadran.chip.focus", { time: hhmm(x.at) }),
        run: actions.addFocusNow,
        confirm: {
          title: t("kadran.confirm.focus.title"),
          desc: t("kadran.confirm.focus.desc", {
            range: win ? `${hhmm(win.start)}–${hhmm(win.end)}` : hhmm(x.at),
          }),
          ok: t("kadran.confirm.focus.ok"),
        },
      })
    else if (x.act?.type === "ask")
      chips.push({
        id: x.id,
        icon: BubbleChatSparkIcon,
        label: t("kadran.chip.prep"),
        run: () => actions.ask(x.act.prompt),
      })
  }
  // Ekipten bugün doğum günü ya da iş yılı olan: Teams'te hazır tebrik mesajıyla sohbet (kişi
  // kartının "Kutla"sıyla aynı mesaj).
  const p = colleagues[0]
  if (p?.mail) {
    const name = firstName(p.name)
    chips.push({
      id: `cel:${p.mail}`,
      icon: PartyIcon,
      label: t("kadran.chip.celebrate", { name }),
      confirm: {
        title: t("kadran.chip.celebrate", { name }),
        desc: t("kadran.confirm.cel.desc", { name }),
        ok: t("kadran.confirm.cel.ok"),
      },
      run: () =>
        window.open(
          teamsChat(p.mail, celebrateMessage(t, { kind: p.kind, name, years: p.years })),
          "_blank",
          "noopener,noreferrer",
        ),
    })
  }
  // Hazır günlük özet bir soru metni değil, özet kaydıdır: sohbete Anasayfa çipiyle aynı yoldan
  // (`onNewChat`) gider; düz soru gibi bırakılırsa sohbet boş açılır.
  if (env.briefCta?.ask && env.onNewChat)
    chips.push({
      id: "brief",
      icon: TaskDaily01Icon,
      label: t("kadran.chip.brief"),
      run: () => env.onNewChat(env.briefCta.ask),
    })
  // Sesli not: konuş ya da yaz, TYRO maddelere ayırıp To Do'ya eklesin (pano hazırsa).
  const board = env.ctx?.board
  if (board?.addTask)
    chips.push({
      id: "voice",
      icon: Mic01Icon,
      label: t("voiceNote.open"),
      run: () => setVoice(true),
    })
  const note = board?.addTask && (
    <LazyVoiceNote open={voice} board={board} onClose={() => setVoice(false)} />
  )
  if (!chips.length) return null
  const open = asking && chips.find((c) => c.id === asking)
  if (open)
    return (
      <ConfirmCard
        chip={open}
        onOk={() => {
          setAsking(null)
          open.run()
        }}
        onCancel={() => {
          setAsking(null)
          // Odak, vazgeçilen çipe döner.
          requestAnimationFrame(() =>
            row.current?.querySelector(`[data-chip="${CSS.escape(open.id)}"]`)?.focus(),
          )
        }}
      />
    )
  return (
    <>
      {note}
      <div ref={row} className="kd-chips" role="group" aria-label={t("kadran.chips")}>
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            className="kd-chip kd-press"
            data-chip={c.id}
            aria-haspopup={c.confirm ? "dialog" : undefined}
            onClick={() => (c.confirm ? setAsking(c.id) : c.run())}
          >
            <HugeiconsIcon icon={c.icon} strokeWidth={1.8} aria-hidden="true" />
            {c.label}
          </button>
        ))}
      </div>
    </>
  )
}
