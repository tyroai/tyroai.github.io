import { useId, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon"
import { REPORT_COST_CENTER_LIST } from "@/freight/lib/dataverse/costCenters"
import { ALL_PERMISSIONS, PERMISSIONS, PERMISSION_LABEL_KEY, can } from "@/access"
import { Button } from "@/components/ui/button"
import { useAccess } from "@/hooks/useAccess"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Group, Row, StatusChip } from "./rows"

/**
 * Erişim — "Yetkilerim"in tyro diliyle hâli: önce cevap (üç sayı), sonra sayfalar, roller ve
 * maliyet merkezi kapsamı satır satır; en altta teşhis açılırı (ham UPN + kopyalanabilir döküm).
 *
 * Panelin var olma sebebi aynı: sistemin sessizce yanlış davranabileceği tek yer kimlik
 * eşleşmesi ve onu yalnız kişinin kendi oturumu doğrular. Kopyala DÜZ METİN üretir — ekran
 * görüntüsünde bir `l`/`I` karışıklığı ya da eksik harf (`cenk.sayi`) fark edilmez.
 *
 * Sahip olunMAYAN sayfalar da listelenir (soluk): yalnız açık olanlar "Sabit Giderler diye bir
 * sayfa var mı?" sorusunu cevapsız bırakırdı. Sefer Takibi'nin düzenleme izni ayrı satır değil,
 * o satırın SEVİYESİ.
 */
const PAGE_ROWS = [
  {
    id: "em-overview",
    labelKey: "nav.emOverview",
    icon: ChartLineData01Icon,
    view: PERMISSIONS.EM_OVERVIEW_VIEW,
  },
  {
    id: "vessels",
    labelKey: "nav.vessels",
    icon: CompassIcon,
    view: PERMISSIONS.VESSELS_VIEW,
    edit: PERMISSIONS.VESSELS_EDIT,
  },
  {
    id: "fixed-costs",
    labelKey: "nav.fixedCosts",
    icon: Coins02Icon,
    view: PERMISSIONS.FIXED_COSTS_VIEW,
  },
  { id: "data", labelKey: "nav.data", icon: ClipboardIcon, view: PERMISSIONS.DATA_VIEW },
]

// Sayfa satırlarının kapsamadığı izinler (bugün boş): sözlük büyürse kaybolmasın.
const COVERED = new Set(PAGE_ROWS.flatMap((r) => [r.view, r.edit]).filter(Boolean))
const EXTRA_PERMISSIONS = ALL_PERMISSIONS.filter((p) => !COVERED.has(p))

function levelOf(profile, row) {
  if (!can(profile, row.view)) return "none"
  return row.edit && can(profile, row.edit) ? "edit" : "view"
}

const LEVEL_KEY = {
  edit: "profile.pages.viewEdit",
  view: "profile.pages.view",
  none: "profile.pages.noAccess",
}

/** Ekrandakinin düz metni — Teams'e yapıştırılır, UPN harf harf okunur. */
function asPlainText(profile, t) {
  const pages = PAGE_ROWS.map((row) => {
    const level = levelOf(profile, row)
    return `${level === "none" ? "·" : "✓"} ${t(row.labelKey)} — ${t(LEVEL_KEY[level])}`
  })
  const extras = EXTRA_PERMISSIONS.map(
    (p) => `${can(profile, p) ? "✓" : "·"} ${t(PERMISSION_LABEL_KEY[p])}`,
  )
  const centers =
    profile.costCenters === "all"
      ? t("access.my.allCenters")
      : [...profile.costCenters].sort().join(", ") || t("access.my.none")
  return [
    `${t("access.my.session")}: ${profile.identity || "—"}`,
    `${t("access.my.matched")}: ${profile.personId ? profile.label : t("access.my.notMatched")}`,
    `${t("profile.roles")}: ${profile.roles.join(", ") || t("access.my.none")}`,
    `${t("access.my.permissions")}:`,
    ...pages.map((line) => `  ${line}`),
    ...extras.map((line) => `  ${line}`),
    `${t("access.my.costCenters")}: ${centers}`,
    profile.isAdmin ? t("access.my.admin") : null,
    profile.personId && !profile.verified ? t("access.my.unverified") : null,
  ]
    .filter(Boolean)
    .join("\n")
}

export function AccessSection() {
  const { t } = useLocale()
  const profile = useAccess()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const panelId = useId()

  const matched = profile.personId !== null
  const total = REPORT_COST_CENTER_LIST.length
  const allCenters = profile.costCenters === "all"
  const centers = allCenters ? [] : [...profile.costCenters].sort()
  const scopeCount = allCenters ? total : centers.length
  const levels = PAGE_ROWS.map((row) => levelOf(profile, row))
  const openPages = levels.filter((l) => l !== "none").length

  async function copy() {
    try {
      await navigator.clipboard?.writeText(asPlainText(profile, t))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Pano izni yoksa sessiz: döküm ekranda okunur durumda.
    }
  }

  const summary = [
    { key: "pages", label: t("profile.pages"), value: `${openPages} / ${PAGE_ROWS.length}` },
    { key: "roles", label: t("profile.roles"), value: String(profile.roles.length) },
    { key: "centers", label: t("access.my.costCenters"), value: `${scopeCount} / ${total}` },
  ]

  return (
    <div className="space-y-8">
      {/* Önce cevap (Google Hesabım'ın durum özeti): üç sayı, tek bakış. */}
      <div className="space-y-2">
        <div className="grid grid-cols-3 divide-x divide-border/60 rounded-2xl bg-muted/40 py-3 rtl:divide-x-reverse dark:bg-white/[0.04]">
          {summary.map((s) => (
            <div key={s.key} className="min-w-0 px-4">
              <p className="truncate text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-xl font-semibold tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>
        {/* Rolü olmayan yöneticide not Roller grubunda yazıyor; ikinci kez yazılmaz. */}
        {profile.isAdmin && profile.roles.length > 0 ? (
          <p className="px-1 text-xs leading-relaxed text-muted-foreground">
            {t("access.my.admin")}
          </p>
        ) : null}
      </div>

      <Group label={t("profile.pages")}>
        {PAGE_ROWS.map((row, i) => {
          const level = levels[i]
          return (
            <Row
              key={row.id}
              icon={row.icon}
              label={t(row.labelKey)}
              labelClassName={cn(level === "none" && "opacity-55")}
            >
              <StatusChip tone={level === "none" ? "muted" : "success"}>
                {t(LEVEL_KEY[level])}
              </StatusChip>
            </Row>
          )
        })}
        {EXTRA_PERMISSIONS.map((permission) => {
          const granted = can(profile, permission)
          return (
            <Row key={permission} label={t(PERMISSION_LABEL_KEY[permission])}>
              <StatusChip tone={granted ? "success" : "muted"}>
                {t(granted ? LEVEL_KEY.view : LEVEL_KEY.none)}
              </StatusChip>
            </Row>
          )
        })}
      </Group>

      {/* Roller politikadaki ham kimlikleriyle: çevrilmiş bir ad, politikayı düzenleyen kişinin
          aradığı satırla eşleşmezdi. Ne yaptıklarını yukarıdaki sayfa listesi söylüyor. */}
      <Group label={t("profile.roles")} footer={t("profile.roles.hint")}>
        {profile.roles.length === 0 ? (
          <Row label={profile.isAdmin ? t("access.my.admin") : t("profile.roles.empty")} />
        ) : (
          profile.roles.map((roleId) => (
            <Row key={roleId} label={<span className="font-mono text-[0.8125rem]">{roleId}</span>} />
          ))
        )}
      </Group>

      {/* Maliyet merkezi kapsamı YALNIZ Sabit Giderler'in satır süzgeci. Payda burada dürüst:
          "1 / 36" kullanıcıya raporun tamamını görmediğini söyler. */}
      <Group label={t("access.my.costCenters")}>
        <Row label={`${scopeCount} / ${total} ${t("profile.scope.unit")}`}>
          {allCenters ? <StatusChip tone="success">{t("access.my.allCenters")}</StatusChip> : null}
        </Row>
        {!allCenters && centers.length === 0 ? <Row label={t("access.my.none")} /> : null}
        {centers.map((center) => (
          <Row key={center} label={<span className="font-mono text-[0.8125rem]">{center}</span>} />
        ))}
      </Group>

      <section className="space-y-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
          className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground outline-none transition hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            className={cn("size-4 transition-transform", !open && "-rotate-90 rtl:rotate-90")}
            strokeWidth={2}
          />
          {t("profile.access.diag")}
        </button>
        {open ? (
          <div id={panelId} className="space-y-3">
            <Group>
              <Row label={t("access.my.session")}>
                <StatusChip tone={matched ? "success" : "warning"}>
                  {matched ? profile.label : t("access.my.notMatched")}
                </StatusChip>
              </Row>
              <div className="-mt-1 px-4 pb-3">
                <code className="block break-all rounded-md bg-background/70 px-2 py-1.5 font-mono text-xs">
                  {profile.identity || "—"}
                </code>
              </div>
            </Group>
            <Button type="button" variant="outline" size="sm" onClick={copy}>
              <HugeiconsIcon icon={Copy01Icon} className="size-4" strokeWidth={1.8} />
              <span aria-live="polite">
                {copied ? t("profile.access.copied") : t("profile.access.copyReport")}
              </span>
            </Button>
          </div>
        ) : null}
      </section>
    </div>
  )
}
