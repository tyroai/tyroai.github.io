import * as React from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import DragDropVerticalIcon from "@hugeicons/core-free-icons/DragDropVerticalIcon"
import Office365Icon from "@hugeicons/core-free-icons/Office365Icon"
import Refresh01Icon from "@hugeicons/core-free-icons/Refresh01Icon"
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { IconOrLogo } from "@/components/common/IconOrLogo"
import { ProfileCard, CardHead } from "./primitives"
import { useConfig } from "@/hooks/useConfig"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"

// Admin tab visibility is gated on Entra ID group membership rather than a
// hardcoded UPN list. Membership check lives in useIsInGroup — see its
// docblock for the primary (idTokenClaims.groups) + Graph fallback strategy.

function IdChip({ label, value }) {
  const { t } = useLocale()
  async function handleCopy(e) {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t("settings.field.copied").replace("{name}", label))
    } catch {
      toast.error(t("settings.field.copyFailed"))
    }
  }
  const short = value.length > 10 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value
  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`${label}: ${value}`}
      className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[0.625rem] transition hover:border-brand/40 hover:bg-brand-soft/40 hover:text-brand-deep"
    >
      <span className="font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <code className="font-mono text-foreground/80">{short}</code>
      <HugeiconsIcon icon={Copy01Icon} className="size-3 text-muted-foreground" strokeWidth={1.8} />
    </button>
  )
}

function EntityRow({
  item,
  kind,
  shown,
  onToggle,
  label,
  index,
  count,
  onMove,
  dragProps,
  isDragging,
  isDropTarget,
  locked,
  showIds,
  labels,
}) {
  const tone =
    kind === "agent"
      ? "bg-gradient-to-br from-brand-from via-brand-via to-brand-to"
      : kind === "businessApp"
        ? "bg-brand-deep"
        : ""
  const style =
    kind === "aiApp"
      ? { background: "color-mix(in oklab, var(--brand-via) 60%, var(--brand-deep) 40%)" }
      : undefined
  const isAgent = kind === "agent"
  // ⚠️ **KİMLİK ÇİPLERİ YÖNETİCİDE KALIR.** Liste 2026-09-10'da herkese
  // açıldı ve gerekçe YAZMA tarafıydı ("Dataverse'e dokunmuyor"); bu ise
  // OKUMA tarafı: Tenant / Client / Agent GUID'leri katalog yapılandırması
  // ve ~55 kişiye açılması istenmemişti. Seçim ve sıralama herkese, teşhis
  // çipleri yöneticiye.
  const hasAnyId = isAgent && showIds && (item.tenantId || item.clientId || item.agentId)
  return (
    <div
      {...dragProps}
      className={cn(
        "group flex items-start gap-2 rounded-xl border bg-card p-3 transition",
        "hover:border-brand/40 hover:shadow-sm",
        shown ? "border-border" : "border-dashed border-border/70 opacity-60",
        isDragging && "opacity-40",
        isDropTarget && "border-brand ring-2 ring-brand/30",
      )}
    >
      {/* Grip: the drag affordance. Reordering is also available without a
          pointer via the arrows below it, which is what keyboard and touch
          users get — HTML5 drag-and-drop serves neither. */}
      <div className="flex shrink-0 flex-col items-center gap-0.5 pt-0.5">
        <span
          className="cursor-grab text-muted-foreground/50 transition group-hover:text-muted-foreground active:cursor-grabbing"
          aria-hidden="true"
        >
          <HugeiconsIcon icon={DragDropVerticalIcon} className="size-4" strokeWidth={1.8} />
        </span>
        <div className="flex flex-col">
          <button
            type="button"
            onClick={() => onMove(index, index - 1)}
            disabled={index === 0}
            aria-label={labels.moveUp.replace("{name}", item.name)}
            className="grid size-5 place-items-center rounded text-muted-foreground/60 transition hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <HugeiconsIcon icon={ArrowUp01Icon} className="size-3.5" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => onMove(index, index + 1)}
            disabled={index === count - 1}
            aria-label={labels.moveDown.replace("{name}", item.name)}
            className="grid size-5 place-items-center rounded text-muted-foreground/60 transition hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5" strokeWidth={2} />
          </button>
        </div>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={() => onToggle(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onToggle(item)
          }
        }}
        className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-left"
      >
        <div
          className={cn(
            "grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl text-white shadow-sm",
            tone,
          )}
          style={style}
        >
          <IconOrLogo iconName={item.iconName} logo={item.logo} className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="truncate text-sm font-semibold">{item.name}</h4>
            {item.logo && (
              <Badge variant="outline" className="h-5 border-brand/40 px-1.5 text-[0.625rem] text-brand-deep">
                LOGO
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {item.description || (!isAgent ? item.url || "—" : "—")}
          </p>
          {hasAnyId && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {item.tenantId && <IdChip label="Tenant" value={item.tenantId} />}
              {item.clientId && <IdChip label="Client" value={item.clientId} />}
              {item.agentId && <IdChip label="Agent" value={item.agentId} />}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center pl-1">
        <Checkbox
          checked={shown}
          disabled={locked}
          onCheckedChange={() => onToggle(item)}
          aria-label={label}
          className="size-5"
        />
      </div>
    </div>
  )
}

/**
 * Pick-list over a catalog this app does not own.
 *
 * `tyro_launcherapp` rows are created, edited and deleted in the tyro
 * launcher — several apps read the same table, so a delete here would take the
 * entry away from all of them. tyroTrade only decides which of those entries
 * it surfaces, and that decision is a local preference (see lib/visibility.js).
 * Hence: no add, no edit, no delete, and "hidden" is a checkbox rather than a
 * destructive action.
 */
function SelectionSection({ kind, items, hiddenIds, onChange, onReorder, headerIcon, showIds, labels }) {
  const hidden = new Set((hiddenIds ?? []).map(String))
  const [dragIndex, setDragIndex] = React.useState(null)
  const [overIndex, setOverIndex] = React.useState(null)

  // Reordering rewrites the whole id list — including hidden entries, whose
  // position must survive being toggled off and back on.
  function move(from, to) {
    if (to < 0 || to >= items.length || from === to) return
    const ids = items.map((i) => String(i.id))
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    onReorder(ids)
  }

  function dragPropsFor(index) {
    return {
      draggable: true,
      onDragStart: (e) => {
        setDragIndex(index)
        e.dataTransfer.effectAllowed = "move"
        // Firefox refuses to start a drag without data on the transfer.
        e.dataTransfer.setData("text/plain", String(index))
      },
      onDragOver: (e) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = "move"
        if (overIndex !== index) setOverIndex(index)
      },
      onDrop: (e) => {
        e.preventDefault()
        if (dragIndex !== null) move(dragIndex, index)
        setDragIndex(null)
        setOverIndex(null)
      },
      onDragEnd: () => {
        setDragIndex(null)
        setOverIndex(null)
      },
    }
  }
  const shownCount = items.filter((i) => !hidden.has(String(i.id))).length

  /**
   * ⚠️ **SON GÖRÜNENİ GİZLEYEMEZSİN** (2026-09-10, denetimde yakalandı).
   * `visibility.js` düz bir süzgeç: taban yok. Hepsi gizlenince
   * `ChatScreen` `agents[0]` bulamıyor, asistan adı boş çiziliyor ve her
   * soru "cevap şeklinde bir cevapsızlık" alıyor (`ConfigProvider`ın
   * kendi yorumunda yazılı hata sınıfı). Liste yalnız yöneticideyken
   * ulaşılamazdı; herkese açılınca ulaşılabilir oldu.
   *
   * Kapı ONAY KUTUSUNDA: son satır devre dışı çizilir ve sebebi altında
   * yazar — sessizce yok saymak, tıklayan kullanıcıya bozuk bir arayüz
   * göstermek olurdu.
   */
  const lockLast = shownCount <= 1

  function toggle(item) {
    const id = String(item.id)
    const next = new Set(hidden)
    if (next.has(id)) next.delete(id)
    else {
      if (lockLast) return
      next.add(id)
    }
    onChange([...next])
  }

  return (
    /* ⚠️ **PROFİLİN KART DİLİ, ESKİ SAYFANIN DEĞİL.** İçerik `/settings`ten
       taşındı ama kabuğu taşınmadı: orada tam genişlikte bir sayfa
       bölümüydü, burada Profilim'in `ProfileCard` + `CardHead` kalıbına
       giriyor — dört sekme aynı imzayı taşısın. Sayaç ve "Hepsini göster"
       başlığın EYLEM yuvasında (`action`), gövdenin içinde değil. */
    <ProfileCard>
      <CardHead
        icon={headerIcon}
        title={labels.title}
        subtitle={labels.subtitle}
        action={
          <div className="flex items-center gap-2.5">
            <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
              {labels.count.replace("{shown}", shownCount).replace("{total}", items.length)}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1.5"
              onClick={() => onChange([])}
              disabled={hidden.size === 0}
            >
              <HugeiconsIcon icon={Refresh01Icon} className="size-3.5" />
              {labels.showAll}
            </Button>
          </div>
        }
      />
      <div className="p-5">
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
            {labels.empty}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-2">
              {items.map((item, index) => (
                <EntityRow
                  key={item.id}
                  item={item}
                  kind={kind}
                  shown={!hidden.has(String(item.id))}
                  onToggle={toggle}
                  label={labels.toggleAria.replace("{name}", item.name)}
                  index={index}
                  count={items.length}
                  onMove={move}
                  dragProps={dragPropsFor(index)}
                  isDragging={dragIndex === index}
                  isDropTarget={overIndex === index && dragIndex !== null && dragIndex !== index}
                  locked={lockLast && !hidden.has(String(item.id))}
                  showIds={showIds}
                  labels={labels}
                />
              ))}
            </div>
            {/* ⚠️ Sıralama ipucu LİSTENİN ALTINDA, başlıkta değil: başlıkta
                üç satır metin (ad · açıklama · ipucu) sayaç ve düğmeyi
                satırın ortasına itiyordu. Kural okunacaksa listeyi gördükten
                sonra okunur. */}
            <p className="mt-3 text-[0.6875rem] leading-relaxed text-muted-foreground/80">
              {labels.orderHint}
              {lockLast && ` · ${labels.lastOne}`}
            </p>
          </>
        )}
      </div>
    </ProfileCard>
  )
}

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  ASİSTAN VE UYGULAMA LİSTEM — Profilim'in bir sekmesi
 * ═══════════════════════════════════════════════════════════════════════
 *
 * 2026-09-10'a kadar `/settings` sayfasının iki sekmesiydi ve sayfa YALNIZ
 * YÖNETİCİYE açıktı. Gerekçe "katalog yönetimi" diye yazılmıştı; ölçüm onu
 * yanlışladı: aşağıdaki hiçbir eylem Dataverse'e DOKUNMUYOR, yalnızca
 * `tyrotrade-hidden-v1` ve `tyrotrade-order-v1` anahtarlarına yazıyor —
 * yani seçim, o kişinin O TARAYICISINDAKİ görünürlük ve sırası. Kimse
 * kimsenin listesini değiştiremiyor.
 *
 * Bu yüzden istek üzerine HERKESE açıldı ve Profilim'e taşındı: kullanmadığı
 * asistanı gizlemek ve sırasını değiştirmek bir yöneticilik işi değil,
 * kişinin kendi tercihi.
 *
 * ⚠️ **SIRA SICAK BAŞLANGICI DA BELİRLER.** `warmStartPolicy` bugün
 * `agents: "*"` + `maxAgents: 1` ile koşuyor, yani ISITILAN ŞEY bu listenin
 * İLK etkin asistanı. Sırayı değiştiren kullanıcı neyin ısıtıldığını da
 * değiştirmiş olur; hepsini gizlerse hiçbir şey ısınmaz (DEV'de konsola
 * yazılır). Bilinçli: liste kullanıcınınsa ısıtma da onun listesini izler.
 *
 * ⚠️ **KATALOG SALT OKUNUR.** `tyro_launcherapp` satırlarını tyro launcher
 * yönetiyor ve aynı tabloyu birden fazla uygulama okuyor. Burada ekleme,
 * düzenleme, silme YOKTUR ve geri eklenmemelidir — "gizle" yıkıcı bir eylem
 * değil, bir onay kutusudur.
 */
export function CatalogCard() {
  const { t } = useLocale()
  const config = useConfig()
  const { isAdmin } = useAccess()

  return (
    <div className="flex flex-col gap-8">
      <SelectionSection
        kind="agent"
        headerIcon={Robot01Icon}
        showIds={isAdmin}
        // allAgents: ham katalog. Gizlenmiş olanların da listede (işaretsiz)
        // görünmesi gerekiyor, yoksa geri açılamazlardı.
        items={config.allAgents}
        hiddenIds={config.hidden.agents}
        onChange={(ids) => config.setHiddenFor("agents", ids)}
        onReorder={(ids) => config.setOrderFor("agents", ids)}
        labels={{
          title: t("settings.tabs.agents"),
          subtitle: t("settings.select.agentSubtitle"),
          count: t("settings.select.count"),
          showAll: t("settings.select.showAll"),
          moveUp: t("settings.select.moveUp"),
          moveDown: t("settings.select.moveDown"),
          orderHint: t("settings.select.orderHint"),
          toggleAria: t("settings.select.toggleAria"),
          empty: t("settings.agent.empty"),
          lastOne: t("settings.select.lastOne"),
        }}
      />
      <SelectionSection
        kind="businessApp"
        headerIcon={Office365Icon}
        items={config.allBusinessApps}
        hiddenIds={config.hidden.businessApps}
        onChange={(ids) => config.setHiddenFor("businessApps", ids)}
        onReorder={(ids) => config.setOrderFor("businessApps", ids)}
        labels={{
          title: t("settings.tabs.businessApps"),
          subtitle: t("settings.select.businessSubtitle"),
          count: t("settings.select.count"),
          showAll: t("settings.select.showAll"),
          moveUp: t("settings.select.moveUp"),
          moveDown: t("settings.select.moveDown"),
          orderHint: t("settings.select.orderHint"),
          toggleAria: t("settings.select.toggleAria"),
          empty: t("settings.businessApp.empty"),
          lastOne: t("settings.select.lastOne"),
        }}
      />
    </div>
  )
}
