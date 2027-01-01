import { HugeiconsIcon } from "@hugeicons/react"
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon"
import { categoryLabel } from "@/freight/data/expenseCategoryLabels"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Badge, InsetGroup, RING, Segmented } from "@/components/security/primitives"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { accountCategories, accountGroups, centerGroups, companyRows, ruleGroups } from "./definitionsModel"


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
          { }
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

function categoryOptions(defs, all, t) {
  const count = (label) =>
    all.filter((g) => label === "all" || categoryLabel(g.category) === label).reduce((n, g) => n + g.items.length, 0)
  return [
    { value: "all", label: t("defs.accounts.all"), count: count("all") },
    ...accountCategories(defs).map((c) => ({ value: c.label, label: c.label, count: count(c.label), hint: c.raws.join(" · ") })),
  ]
}

function CategoryNav({ options, value, onChange, label }) {
  return (
    <nav aria-label={label} className="sticky top-0 hidden max-h-[85vh] overflow-y-auto rounded-2xl bg-foreground/[0.03] p-1.5 md:block">
      <ul className="flex flex-col gap-0.5">
        {options.map((o) => {
          const on = o.value === value
          const button = (
            <button
              type="button"
              aria-current={on ? "true" : undefined}
              onClick={() => onChange(o.value)}
              className={cn(
                "flex h-9 w-full items-center justify-between gap-2 rounded-lg px-3 text-start text-[0.8125rem] transition-colors [@media(pointer:coarse)]:h-11",
                RING,
                on ? "bg-card font-semibold text-foreground shadow-sm" : "text-foreground/75 hover:bg-foreground/[0.04] hover:text-foreground",
                o.count === 0 && !on && "opacity-50",
              )}
            >
              <span className="truncate">{o.label}</span>
              <span className="shrink-0 text-[0.75rem] tabular-nums text-muted-foreground">{o.count}</span>
            </button>
          )
          return (
            <li key={o.value}>
              {o.hint ? (
                <Tooltip>
                  <TooltipTrigger asChild>{button}</TooltipTrigger>
                  <TooltipContent side="right">{o.hint}</TooltipContent>
                </Tooltip>
              ) : (
                button
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function AccountList({ defs, query, category, onCategory, onEdit }) {
  const { t } = useLocale()
  const all = accountGroups(defs, query, "all")
  const groups = category === "all" ? all : all.filter((g) => categoryLabel(g.category) === category)
  const options = categoryOptions(defs, all, t)
  return (
    <div className="grid gap-4 md:grid-cols-[15rem_minmax(0,1fr)] md:items-start md:gap-6">
      <Segmented
        className="self-start md:hidden"
        label={t("defs.accounts.filter")}
        value={category}
        onChange={onCategory}
        options={options}
      />
      <CategoryNav options={options} value={category} onChange={onCategory} label={t("defs.accounts.filter")} />
      <div className="flex min-w-0 flex-col gap-6">{groups.length ? <AccountGroups groups={groups} onEdit={onEdit} /> : <Empty />}</div>
    </div>
  )
}

function AccountGroups({ groups, onEdit }) {
  const { t } = useLocale()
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
          key={`${r.type}|${r.company}|${r.voucher}|${r.category}|${r.account ?? ""}`}
          mono
          title={r.voucher}
          detail={
            [r.company && r.company.toUpperCase(), r.category && `${categoryLabel(r.category)} · ${r.category}`, r.account]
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
