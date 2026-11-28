import { HugeiconsIcon } from "@hugeicons/react"
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import { EXPLICIT_ONLY_PERMISSIONS, FULL_ADMIN_EXPLICIT, PERMISSION_LABEL_KEY } from "@/access/permissions"
import {
  COST_CENTER_OPTIONS,
  EM_CARD_OPTIONS,
  FLAG_KEYS,
  PNL_SEGMENT_OPTIONS,
  SCREEN_OPTIONS,
  SEGMENT_OPTIONS,
} from "@/access/securityTable"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Note } from "./DetailParts"
import { EditGroup, PickRow, SwitchRow } from "./EditRows"
import { RING } from "./primitives"

/**
 * Kişinin satırını düzenleyen sekme (Güvenlik → kişi → Düzenle). iOS Ayarlar gibi gruplar:
 * Rol (dört bayrak) · Ekranlar · Kapsam · E.M Bakış · Bildirim ve otomasyon · en altta kişiyi
 * kaldırma. Taslak `usePersonDraft`ta, Kaydet altta sabit (`PersonEditFooter`): uzun formun
 * ortasında kalan düğme aranmaz.
 *
 * Bayrak açıkken kapsadığı liste soluk ve kilitli görünür, ama SİLİNMEZ: bayrak kapanınca geri
 * döner. "Sorumlu olduğu merkezler" yetki değildir (bildirimdeki ad, haftalık postanın alıcısı);
 * bu yüzden tam yönetici seçiliyken de düzenlenebilir.
 */
export function PersonEditor({ d }) {
  const { t } = useLocale()
  const { draft, saved, busy, self, patch } = d
  const full = draft.isFullAdmin
  const screenAdmin = draft.isScreenAdmin
  const unseenOwned = (draft.ownedCostCenters ?? []).filter((c) => !draft.costCenters.includes(c))
  const otherAutomation = d.others.filter((r) => r.isAutomationAdmin && r.upn !== saved.upn).map((r) => r.upn)
  const toggleScreen = (p, on) =>
    patch({ screens: on ? [...draft.screens, p] : draft.screens.filter((x) => x !== p) })

  return (
    <div className="space-y-6">
      <EditGroup title={t("security.edit.role")}>
        {FLAG_KEYS.map((flag) => {
          const locked = self && flag === "isFullAdmin" && saved.isFullAdmin
          // Tam yönetici öteki bayrakları kapsar: açık ve kilitli görünür, kayıtta kapalıdır.
          const covered = flag !== "isFullAdmin" && full
          return (
            <SwitchRow
              key={flag}
              label={t(`security.flag.${flag}`)}
              hint={locked ? t("security.edit.selfAdmin") : covered ? t("security.edit.coveredByFull") : t(`security.flag.${flag}.hint`)}
              checked={covered || draft[flag]}
              disabled={locked || covered || busy}
              onChange={(v) =>
                patch(
                  flag === "isFullAdmin" && v
                    ? { isFullAdmin: true, isScreenAdmin: false, isCostCenterAdmin: false, isSegmentAdmin: false }
                    : { [flag]: v },
                )
              }
            />
          )
        })}
      </EditGroup>

      <EditGroup
        title={t("security.edit.screens")}
        note={full ? t("security.edit.fullCovers") : screenAdmin ? t("security.edit.screenAdminCovers") : null}
      >
        {SCREEN_OPTIONS.map((p) => {
          const covered = (full && FULL_ADMIN_EXPLICIT.has(p)) || ((full || screenAdmin) && !EXPLICIT_ONLY_PERMISSIONS.has(p))
          return (
            <SwitchRow
              key={p}
              label={t(PERMISSION_LABEL_KEY[p])}
              checked={covered || draft.screens.includes(p)}
              disabled={busy || covered}
              onChange={(v) => toggleScreen(p, v)}
            />
          )
        })}
      </EditGroup>

      <div className="space-y-2">
        <EditGroup title={t("security.edit.scope")} note={t("security.edit.scopeHint")}>
          <PickRow
            label={t("security.edit.segments")}
            options={SEGMENT_OPTIONS}
            value={draft.segments}
            disabled={busy || full || draft.isSegmentAdmin}
            onChange={(segments) => patch({ segments })}
          />
          <PickRow
            label={t("security.edit.centers")}
            options={COST_CENTER_OPTIONS}
            value={draft.costCenters}
            disabled={busy || full || draft.isCostCenterAdmin}
            onChange={(costCenters) => patch({ costCenters })}
          />
        </EditGroup>
        {(full || draft.isSegmentAdmin || draft.isCostCenterAdmin) && <Note text={t("security.edit.flagCovers")} />}
        {!full && !screenAdmin && draft.costCenters.length > 0 && !draft.screens.includes("fixed-costs.view") && (
          <Note tone="warn" text={t("security.edit.centersNeedScreen")} />
        )}
      </div>

      <EditGroup title={t("security.edit.emSection")} note={full ? t("security.edit.coveredByFull") : t("security.edit.emCardsHint")}>
        {EM_CARD_OPTIONS.map((id) => (
          <SwitchRow
            key={id}
            label={t(`dash.locked.${id}`)}
            checked={full || draft.emCards.includes(id)}
            disabled={busy || full}
            onChange={(v) =>
              patch({ emCards: v ? EM_CARD_OPTIONS.filter((x) => x === id || draft.emCards.includes(x)) : draft.emCards.filter((x) => x !== id) })
            }
          />
        ))}
        <PickRow
          label={t("security.edit.pnlSegments")}
          options={PNL_SEGMENT_OPTIONS}
          value={draft.pnlSegments}
          disabled={busy || full}
          onChange={(pnlSegments) => patch({ pnlSegments })}
        />
      </EditGroup>

      <div className="space-y-2">
        <EditGroup
          title={t("security.edit.notify")}
          info={{
            title: t("security.edit.owned"),
            lead: t("security.edit.ownedInfo.lead"),
            rows: ["where", "mail", "access"].map((k) => ({
              label: t(`security.edit.ownedInfo.${k}Label`),
              value: t(`security.edit.ownedInfo.${k}`),
            })),
          }}
          note={t("security.edit.ownedHint")}
        >
          <PickRow
            label={t("security.edit.owned")}
            options={COST_CENTER_OPTIONS}
            value={draft.ownedCostCenters ?? []}
            disabled={busy}
            onChange={(ownedCostCenters) => patch({ ownedCostCenters })}
          />
          <SwitchRow
            label={t("security.flag.isAutomationAdmin")}
            hint={t("security.flag.isAutomationAdmin.hint")}
            checked={!!draft.isAutomationAdmin}
            disabled={busy}
            onChange={(v) => patch({ isAutomationAdmin: v })}
          />
        </EditGroup>
        {!full && !draft.isCostCenterAdmin && unseenOwned.length > 0 && (
          <Note tone="warn" text={t("security.edit.ownedUnseen", { list: unseenOwned.join(", ") })} />
        )}
        {draft.isAutomationAdmin && otherAutomation.length > 0 && (
          <Note tone="warn" text={t("security.edit.automationOthers", { list: otherAutomation.join(", ") })} />
        )}
      </div>

      {/* Yıkıcı eylem en altta, kendi grubunda: Kaydet'in yanında durursa yanlışlıkla basılır. */}
      <EditGroup title={t("security.edit.danger")} note={self ? t("security.edit.selfDelete") : t("security.edit.deleteHint")}>
        <button
          type="button"
          disabled={self || busy}
          onClick={d.remove}
          className={cn("flex min-h-11 w-full items-center gap-2 px-3.5 text-start text-[0.8125rem] font-medium text-pl-neg transition-colors hover:bg-pl-neg/[0.06] disabled:opacity-45", RING)}
        >
          <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} />
          {t("security.edit.delete")}
        </button>
      </EditGroup>
    </div>
  )
}

/**
 * Alt bilgi: solda durum, sağda Vazgeç + Kaydet (birincil en sağda). Yalnız değişiklik varken
 * etkin; kaydedince düğme kısa bir ✓ "Kaydedildi" gösterir, ayrı bildirim çıkmaz.
 */
export function PersonEditFooter({ d }) {
  const { t } = useLocale()
  const idle = !d.dirty || d.busy
  return (
    <div className="flex items-center gap-2 border-t border-border/60 bg-background/95 px-4 py-3 backdrop-blur @[30rem]/detail:px-5">
      <p className="min-w-0 flex-1 truncate text-[0.75rem] text-muted-foreground" aria-live="polite">
        {d.dirty ? t("security.edit.dirty") : d.justSaved ? t("security.edit.savedShort") : t("security.edit.clean")}
      </p>
      <button
        type="button"
        disabled={idle}
        onClick={d.reset}
        className={cn("inline-flex h-9 items-center rounded-full bg-foreground/[0.06] px-4 text-[0.8125rem] font-medium transition-colors hover:bg-foreground/[0.1] disabled:opacity-40 [@media(pointer:coarse)]:h-11", RING)}
      >
        {t("security.edit.cancel")}
      </button>
      <button
        type="button"
        disabled={!d.justSaved && idle}
        onClick={idle ? undefined : d.save}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[0.8125rem] font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40 [@media(pointer:coarse)]:h-11", RING)}
      >
        {d.justSaved && !d.dirty ? (
          <>
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} strokeWidth={2} />
            {t("security.edit.savedShort")}
          </>
        ) : d.busy ? (
          t("security.edit.saving")
        ) : (
          t("security.edit.save")
        )}
      </button>
    </div>
  )
}
