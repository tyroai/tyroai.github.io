import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { categoryLabel } from "@/freight/data/expenseCategoryLabels"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Badge, InsetGroup, RING } from "@/components/security/primitives"
import { accountGroups, centerGroups, companyRows, ruleGroups } from "./definitionsModel"

/**
 * Dört tanım tablosunun listeleri — Apple'ın gruplu listesi (`InsetGroup`): satır en az 44 pt, solda
 * birincil metin ve altında ikincil satır, sağda yalnız anlamı olan rozet ve açılır işareti (›).
 * Satıra basınca düzenleme penceresi açılır (`onEdit`). Kodlar eş aralıklı yazıyla, sayılar tabular.
 * Satırlar tek tek canlandırılmaz: uzun listede hareket gürültüdür.
 */

const CODE = "font-mono text-[0.8125rem] font-medium tabular-nums tracking-[-0.01em]"

function Row({ title, detail, trailing, mono = false, onClick }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={cn(
          "flex min-h-11 w-full items-center gap-3 px-3.5 py-2.5 text-start transition-colors hover:bg-foreground/[0.035] active:bg-foreground/[0.06]",
          RING,
          "focus-visible:ring-inset",
        )}
      >
        <div className="min-w-0 flex-1">
          <div className={cn("truncate text-sm text-foreground", mono && CODE)}>{title}</div>
          {detail ? <div className="mt-0.5 truncate text-[0.75rem] text-muted-foreground">{detail}</div> : null}
        </div>
        {trailing ? <div className="flex shrink-0 items-center gap-1.5">{trailing}</div> : null}
        <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/50 rtl:rotate-180" strokeWidth={2} />
      </button>
    </li>
  )
}

function Empty() {
  const { t } = useLocale()
  return <p className="px-1 py-10 text-center text-sm text-muted-foreground">{t("defs.empty")}</p>
}

/** Şirketler bölümlerde: yalnız tyroEnergy'nin şirketleri, merkezi şirketten türetilen iştirakler
 *  (rozetle) ve satırın kendi merkezini kullananlar. Bölüm başlığı kuralı bir kez söyler. */
export function CompanyList({ defs, query, onEdit }) {
  const { t } = useLocale()
  const rows = companyRows(defs, query)
  if (!rows.length) return <Empty />
  const energy = rows.filter((c) => c.inReport && c.energy)
  const mapped = rows.filter((c) => c.inReport && !c.energy && c.defaultCostCenter)
  const own = rows.filter((c) => c.inReport && !c.energy && !c.defaultCostCenter)
  const out = rows.filter((c) => !c.inReport)
  return (
    <>
      {energy.length > 0 && (
        <InsetGroup title={t("defs.companies.energy")} count={energy.length}>
          {energy.map((c) => (
            <Row
              key={c.code}
              mono
              title={c.code.toUpperCase()}
              detail={c.defaultCostCenter || null}
              trailing={<Badge>{t("defs.centers.energy")}</Badge>}
              onClick={() => onEdit(c)}
            />
          ))}
        </InsetGroup>
      )}
      {mapped.length > 0 && (
        <InsetGroup title={t("defs.companies.subsidiary")} count={mapped.length}>
          {mapped.map((c) => (
            <Row
              key={c.code}
              mono
              title={c.code.toUpperCase()}
              trailing={<Badge tone="brand">{c.defaultCostCenter}</Badge>}
              onClick={() => onEdit(c)}
            />
          ))}
        </InsetGroup>
      )}
      {own.length > 0 && (
        <InsetGroup title={t("defs.companies.ownCenter")} count={own.length} plain>
          {/* Izgara sütunu satır içi: bu tek kullanımlık kural ortak stil dosyasını (giriş bütçesi) büyütmesin. */}
          <ul className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(6.5rem, 1fr))" }}>
            {own.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  onClick={() => onEdit(c)}
                  className={cn(
                    CODE,
                    "flex h-11 w-full items-center justify-center rounded-xl bg-muted/40 text-foreground/85 transition-colors hover:bg-foreground/[0.06] dark:bg-white/[0.04]",
                    RING,
                  )}
                >
                  {c.code.toUpperCase()}
                </button>
              </li>
            ))}
          </ul>
        </InsetGroup>
      )}
      {out.length > 0 && (
        <InsetGroup title={t("defs.companies.outOfReport")} count={out.length}>
          {out.map((c) => (
            <Row key={c.code} mono title={c.code.toUpperCase()} detail={c.defaultCostCenter || null} onClick={() => onEdit(c)} />
          ))}
        </InsetGroup>
      )}
    </>
  )
}

/** Merkezler üst gruba göre; satır = tablodaki satır (ERP adı), ekrandaki adı farklıysa altında. */
export function CenterList({ defs, query, onEdit }) {
  const { t } = useLocale()
  const groups = centerGroups(defs, query)
  if (!groups.length) return <Empty />
  return groups.map((g) => (
    <InsetGroup key={g.parent || "-"} title={g.parent || t("defs.centers.ungrouped")} count={g.items.length}>
      {g.items.map((c) => (
        <Row
          key={c.raw}
          title={c.raw}
          detail={c.canonical !== c.raw ? t("defs.centers.shownAs", { name: c.canonical }) : null}
          trailing={
            c.retiredFrom ? <Badge tone="warn">{t("defs.centers.retired", { date: c.retiredFrom })}</Badge>
            : c.energy ? <Badge>{t("defs.centers.energy")}</Badge>
            : null
          }
          onClick={() => onEdit(c)}
        />
      ))}
    </InsetGroup>
  ))
}

export function AccountList({ defs, query, category, onEdit }) {
  const { t } = useLocale()
  const groups = accountGroups(defs, query, category)
  if (!groups.length) return <Empty />
  return groups.map((g) => (
    <InsetGroup key={g.category} title={`${categoryLabel(g.category)} · ${g.category}`} count={g.items.length}>
      {g.items.map((a) => (
        <Row
          key={a.account}
          title={
            <span className="flex min-w-0 items-baseline gap-2.5">
              <span className={cn(CODE, "shrink-0 text-foreground/80")}>{a.account}</span>
              <span className="truncate">{a.name}</span>
            </span>
          }
          trailing={a.source === "subsidiary" ? <Badge>{t("defs.accounts.subsidiary")}</Badge> : null}
          onClick={() => onEdit(a)}
        />
      ))}
    </InsetGroup>
  ))
}

export function RuleList({ defs, query, onEdit }) {
  const { t } = useLocale()
  const groups = ruleGroups(defs, query)
  if (!groups.length) return <Empty />
  return groups.map((g) => (
    <InsetGroup
      key={g.type}
      title={t(`defs.rules.${g.type}`)}
      count={g.items.length}
      hint={<p className="text-[0.75rem] text-muted-foreground">{t(`defs.rules.${g.type}.hint`)}</p>}
    >
      {g.items.map((r) => (
        <Row
          key={`${r.type}|${r.company}|${r.voucher}|${r.category}`}
          mono
          title={r.voucher}
          detail={
            [r.company && r.company.toUpperCase(), r.category && `${categoryLabel(r.category)} · ${r.category}`]
              .filter(Boolean)
              .join(" · ") || null
          }
          trailing={r.costCenter ? <Badge tone="brand">{r.costCenter}</Badge> : null}
          onClick={() => onEdit(r)}
        />
      ))}
    </InsetGroup>
  ))
}
