import { useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import DragDropIcon from "@hugeicons/core-free-icons/DragDropIcon"
import { useLocale } from "@/hooks/useLocale"
import "@/lib/i18n/homeLayout"

const OFF_MAX = 2
const SIZE = { "tyro-welcome": "hero" }

function Toggle({ on, name, note, onClick }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="scp-row" onClick={onClick}>
      <span className="scp-name">
        {name}
        {note && <small>{note}</small>}
      </span>
      <span aria-hidden="true" className="scp-sw" />
    </button>
  )
}

export function ScenePanel({
  scene,
  board,
  rules,
  rule,
  ruleLabel,
  sceneName,
  onRule,
  onArrange,
  onDelete,
  onClose,
  kadran = false,
}) {
  const { t } = useLocale()
  const [recent, setRecent] = useState([])
  const hidden = new Set(board.hidden)
  const off = recent.filter((id) => hidden.has(id)).map((id) => ({ id, scene: null }))
  for (const id of board.hidden) {
    if (off.length >= OFF_MAX) break
    if (off.some((x) => x.id === id)) continue
    const home = board.others.find((o) => o.ids.includes(id))
    if (home) off.push({ id, scene: home.id })
  }
  const actions = (
    <>
      <button type="button" className="scp-row" onClick={board.openCatalog}>
        <span aria-hidden="true" className="scp-tile">
          <HugeiconsIcon icon={Add01Icon} strokeWidth={2.2} />
        </span>
        <span className="scp-name">
          {t("homeLayout.scenes.addFromCatalog")}
          <small>{t("homeLayout.scenes.catalogCount", { n: board.hidden.length })}</small>
        </span>
      </button>
      <button type="button" className="scp-row" onClick={onArrange}>
        <span aria-hidden="true" className="scp-tile">
          <HugeiconsIcon icon={DragDropIcon} strokeWidth={2} />
        </span>
        <span className="scp-name">
          {t("homeLayout.scenes.arrange")}
          <small>{t("homeLayout.scenes.arrangeHint")}</small>
        </span>
      </button>
    </>
  )
  return (
    <>
      <div className="scp-head">
        <p className="scp-eyebrow">{t("homeLayout.scenes.panelTitle", { scene: scene.name })}</p>
        {onClose && (
          <button
            type="button"
            className="scp-x"
            aria-label={t("homeLayout.scenes.close")}
            title={t("homeLayout.scenes.close")}
            onClick={onClose}
          >
            <HugeiconsIcon icon={Cancel01Icon} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
      {kadran ? (
        <div className="scp-acts">{actions}</div>
      ) : (
        <div aria-hidden="true" className="scp-mini">
          {board.shape.map((x) => (
            <i key={x.id} data-size={SIZE[x.id] ?? (x.wide ? "wide" : undefined)} />
          ))}
        </div>
      )}
      <ul aria-label={t("homeLayout.scenes.cards")} className="scp-list">
        {board.cards.map((c) => (
          <li key={c.id}>
            <Toggle
              on
              name={board.nameOf(c.id)}
              onClick={() => {
                setRecent((list) => [c.id, ...list.filter((id) => id !== c.id)])
                board.remove(c.slot, c.id)
              }}
            />
          </li>
        ))}
        {off.map((c) => (
          <li key={c.id}>
            <Toggle
              on={false}
              name={board.nameOf(c.id)}
              note={c.scene && t("homeLayout.scenes.openIn", { scene: sceneName(c.scene) })}
              onClick={() => board.add(c.id)}
            />
          </li>
        ))}
      </ul>
      {!kadran && actions}
      <p className="scp-eyebrow scp-eyebrow--gap">{t("homeLayout.scenes.when")}</p>
      <div role="group" aria-label={t("homeLayout.scenes.when")} className="scp-chips">
        {rules.map((r) => (
          <button key={r} type="button" aria-pressed={r === rule} onClick={() => onRule(r)}>
            {ruleLabel(r)}
          </button>
        ))}
      </div>
      {onDelete && (
        <button type="button" className="scp-del" onClick={onDelete}>
          {t("homeLayout.scenes.delete")}
        </button>
      )}
    </>
  )
}
