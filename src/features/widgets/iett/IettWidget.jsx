import "@/lib/i18n/tools"
import { useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import Bus01Icon from "@hugeicons/core-free-icons/Bus01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { RefreshButton } from "@/components/common/RefreshButton"
import { useIett } from "@/hooks/useIett"
import { useLocale } from "@/hooks/useLocale"
import { useMinuteNow } from "@/hooks/useMinuteNow"
import { MAX_STOPS, refreshAll } from "@/lib/iett/iettStore"
import { useSlotSize } from "../slotSize"
import { WidgetEmpty } from "../WidgetEmpty"
import { WidgetFrame } from "../WidgetFrame"
import { IettPanel } from "./IettPanel"
import { IettStopDialog } from "./IettStopDialog"
import "./ie.css"
import "./ieDialog.css"
import { PAID_COOLDOWN_MS, useCardRefresh } from "@/components/common/cardRefresh/cardRefresh"

/**
 * İETT — kayıtlı 1–3 durağa sıradaki otobüs: büyük geri sayım, durak şeridi, duyuru; başlık ve
 * Denetim Merkezi penceresinde ayrıca canlı konumlu mini harita ve sıradaki seferler. VERİ YALNIZ
 * KİŞİNİN TIKLAMASIYLA GELİR (ürün sahibinin kuralı): Yenile; başlıkta ya da Denetim Merkezi'nde
 * öğeye basınca açılan pencere (`ctx.surface === "panel"`) bir kez yeniler. Açılışta, zamanla ya da
 * sekme öne gelince istek YOK (bekçi testleri `tests/unit/iettNoAutoFetch.test.jsx`).
 */
export default function IettWidget({ className, ctx }) {
  const { t } = useLocale()
  const s = useIett()
  const now = useMinuteNow()
  const panel = ctx?.surface === "panel"
  // Panodaki boy: mini · big; tek sütunda (telefon) ve pano dışında null — hepsi görünür.
  const slot = useSlotSize()
  const [active, setActive] = useState(null)
  const [dialog, setDialog] = useState({ open: false, editing: null, session: 0 })
  const opened = useRef(false)
  const busy = s.stops.some((x) => s.pending[x.code])
  // ••• › Yenile duraklara bir kez sorar; art arda basış İETT servisini (yönetilen fonksiyon) yakmasın.
  useCardRefresh(refreshAll, { cooldownMs: PAID_COOLDOWN_MS })

  // Başlık ve Denetim Merkezi penceresi yalnız öğeye basınca çizilir: o tıklamanın devamında bir kez.
  useEffect(() => {
    if (panel && !opened.current) {
      opened.current = true
      refreshAll()
    }
  })

  const openDialog = (editing = null) =>
    setDialog((d) => ({ open: true, editing, session: d.session + 1 }))
  const refresh = (
    <RefreshButton iconOnly onRefresh={refreshAll} busy={busy} className="ie-refresh" />
  )
  const add =
    s.stops.length < MAX_STOPS ? (
      <button
        type="button"
        className="ie-icon"
        aria-label={t("tools.iett.add")}
        title={t("tools.iett.add")}
        onClick={() => openDialog()}
      >
        <HugeiconsIcon icon={Add01Icon} strokeWidth={2} aria-hidden="true" />
      </button>
    ) : null
  const body = !s.stops.length ? (
    <WidgetEmpty
      icon={Bus01Icon}
      hint={t("tools.iett.emptyHint")}
      action={
        <ActionButton tone="soft" size="toolbar" onClick={() => openDialog()}>
          <HugeiconsIcon icon={Add01Icon} strokeWidth={2} aria-hidden="true" />
          {t("tools.iett.add")}
        </ActionButton>
      }
    >
      {t("tools.iett.emptyTitle")}
    </WidgetEmpty>
  ) : (
    <IettPanel
      s={s}
      now={now}
      map={panel}
      density={panel ? null : slot}
      active={active}
      onActive={setActive}
      onEdit={(stop) => openDialog(stop)}
      toolbar={
        <span className="ie-tools">
          {add}
          {panel && refresh}
        </span>
      }
    />
  )
  const dlg = (
    <IettStopDialog
      open={dialog.open}
      session={dialog.session}
      editing={dialog.editing}
      onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
    />
  )

  // Pencerede başlık satırı yok: sekmeler en üstte, Yenile yanlarında (taslaktaki gibi).
  if (panel)
    return (
      <section
        data-widget="tyro-iett"
        data-private=""
        aria-label={t("widgets.iett.title")}
        aria-busy={busy || undefined}
        className={`ms-surface ie-shell ${className ?? ""}`}
      >
        {body}
        {dlg}
      </section>
    )
  return (
    <WidgetFrame
      id="tyro-iett"
      title={t("widgets.iett.title")}
      icon={Bus01Icon}
      busy={busy}
      personal
      className={className}
      action={s.stops.length > 0 ? refresh : null}
    >
      {body}
      {dlg}
    </WidgetFrame>
  )
}
