import { useMemo, useState } from "react"
import Delete02Icon from "@hugeicons/core-free-icons/Delete02Icon"
import { HugeiconsIcon } from "@hugeicons/react"
import { toast } from "sonner"
import { ActionButton } from "@/components/common/ActionButton"
import { RefreshButton } from "@/components/common/RefreshButton"
import { SegmentedControl } from "@/components/common/SegmentedControl"
import { Checkbox } from "@/components/ui/checkbox"
import { DestructiveDialog } from "@/features/security/dialogs"
import { useLocale } from "@/hooks/useLocale"
import { InboxEmpty, InboxSkeleton } from "../requests/InboxParts"
import { SearchBox } from "../requests/SearchBox"
import { ErrorGroupRow } from "./ErrorGroupRow"
import { ErrorRow } from "./ErrorRow"
import { groupErrors } from "./errorGroups"
import { useErrorLabels } from "./useErrorLabels"
import { areasOf, filterRows, summaryOf } from "./errorsModel"
import { useClientErrorLog } from "./useClientErrorLog"

// Kısmi seçim: onay işareti yerine çizgi (Kullanıcılar listesindeki gibi).
const MIXED =
  "pointer-coarse:after:-inset-x-3.5 pointer-coarse:after:-inset-y-3.5 data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground data-[state=indeterminate]:[&_svg]:hidden data-[state=indeterminate]:before:h-0.5 data-[state=indeterminate]:before:w-2 data-[state=indeterminate]:before:rounded-full data-[state=indeterminate]:before:bg-current data-[state=indeterminate]:before:content-['']"
const LIST =
  "divide-y divide-border/60 overflow-hidden rounded-2xl bg-muted/40 dark:bg-white/[0.04]"

/**
 * Güvenlik › Hata kaydı — kullanıcıların gördüğü hatalar (`lib/clientErrors` yazar, görevli
 * saklar). Son 24 saat ön seçili, istenirse tümü; bölüm ve arama filtresi; aynı hata gruplu
 * (kaç kişide, kaç kez; çok kişiye dokunan üstte) ya da tek tek; seçip toplu silme (otomatik
 * silme yok, yönetici siler). Belge: `docs/features/hata-kaydi.md`.
 */
export function ErrorsPanel({ onShowPerson }) {
  const { t, locale } = useLocale()
  const label = useErrorLabels()
  const [range, setRange] = useState("day")
  const [view, setView] = useState("grouped")
  const [area, setArea] = useState("all")
  const [query, setQuery] = useState("")
  const [openId, setOpenId] = useState(null)
  const [picked, setPicked] = useState(() => new Set())
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const log = useClientErrorLog(range)

  const timeFmt = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }),
    [locale],
  )
  const areas = useMemo(() => areasOf(log.rows), [log.rows])
  const rows = useMemo(() => filterRows(log.rows, { area, query }), [log.rows, area, query])
  const groups = useMemo(() => (view === "grouped" ? groupErrors(rows) : []), [rows, view])
  const sum = summaryOf(rows)
  const visibleIds = rows.map((r) => r.id)
  const chosen = visibleIds.filter((id) => picked.has(id))
  const all = chosen.length > 0 && chosen.length === visibleIds.length

  const select = (id, on) =>
    setPicked((prev) => {
      const next = new Set(prev)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  const selectMany = (ids, on) =>
    setPicked((prev) => {
      const next = new Set(prev)
      for (const id of ids) {
        if (on) next.add(id)
        else next.delete(id)
      }
      return next
    })
  const toggle = (key) => setOpenId((cur) => (cur === key ? null : key))
  const selectAll = (on) => setPicked(on ? new Set(visibleIds) : new Set())

  const remove = async () => {
    setBusy(true)
    try {
      const out = await log.remove(chosen)
      setPicked(new Set())
      setConfirm(false)
      if (out.failed) toast.error(t("security.errors.deletePartial", { n: out.failed }))
      else toast.success(t("security.errors.deleted", { n: out.deleted }))
    } catch {
      toast.error(t("security.errors.deleteFailed"))
    } finally {
      setBusy(false)
    }
  }

  const firstLoad = log.status === "loading" && log.rows.length === 0
  const n = (v) => v.toLocaleString(locale)

  return (
    <section aria-labelledby="security-errors-h" className="flex max-w-6xl flex-col gap-4">
      <h2 id="security-errors-h" className="sr-only">
        {t("security.tab.errors")}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          label={t("security.errors.range")}
          value={range}
          onChange={(v) => {
            setRange(v)
            setPicked(new Set())
          }}
          options={[
            { value: "day", label: t("security.errors.range.day") },
            { value: "all", label: t("security.errors.range.all") },
          ]}
        />
        <SegmentedControl
          label={t("security.errors.view")}
          value={view}
          onChange={(v) => {
            setView(v)
            setOpenId(null)
          }}
          options={[
            { value: "grouped", label: t("security.errors.view.grouped") },
            { value: "list", label: t("security.errors.view.list") },
          ]}
        />
        {/* Arama + Yenile birlikte: dar ekranda Yenile tek başına bir satıra düşmesin. */}
        <div className="flex min-w-60 flex-1 items-center gap-2">
          <SearchBox
            value={query}
            onChange={setQuery}
            placeholder={t("security.errors.search")}
            className="min-w-0 flex-1"
          />
          <RefreshButton onRefresh={log.reload} busy={log.status === "loading"} iconOnly />
        </div>
      </div>

      {areas.length > 1 ? (
        // Kapsayıcı: denetim içeriği kadar geniş kalsın, sığmazsa kendi içinde kaysın.
        <div className="flex min-w-0">
          <SegmentedControl
            label={t("security.errors.areaFilter")}
            value={area}
            onChange={setArea}
            options={[
              { value: "all", label: t("security.errors.area.all") },
              ...areas.map((a) => ({ value: a, label: label.area(a) })),
            ]}
          />
        </div>
      ) : null}

      {log.status === "error" ? (
        <p role="alert" className="rounded-2xl bg-warning/12 px-4 py-3 text-callout">
          {t("security.errors.loadFailed")}
        </p>
      ) : null}

      {firstLoad ? (
        <InboxSkeleton />
      ) : rows.length === 0 && log.status !== "error" ? (
        <InboxEmpty
          success={!query && area === "all"}
          title={
            query || area !== "all"
              ? t("security.errors.noMatch")
              : t(range === "day" ? "security.errors.emptyDay" : "security.errors.emptyAll")
          }
          action={
            range === "day" && !query && area === "all"
              ? { label: t("security.errors.range.all"), onClick: () => setRange("all") }
              : null
          }
        />
      ) : rows.length > 0 ? (
        <>
          <div className="flex min-h-9 flex-wrap items-center gap-3 px-4">
            <Checkbox
              checked={all ? true : chosen.length ? "indeterminate" : false}
              onCheckedChange={(v) => selectAll(v === true)}
              aria-label={t("security.errors.selectAll")}
              className={MIXED}
            />
            <p className="flex-1 text-footnote text-muted-foreground tabular-nums">
              {chosen.length
                ? t("security.errors.selected", { n: n(chosen.length) })
                : view === "grouped"
                  ? t("security.errors.groupSummary", {
                      groups: n(groups.length),
                      n: n(sum.count),
                      people: n(sum.people),
                    })
                  : t("security.errors.summary", { n: n(sum.count), people: n(sum.people) })}
              {log.more ? ` · ${t("security.errors.more")}` : ""}
            </p>
            {chosen.length ? (
              <ActionButton
                tone="soft"
                size="inline"
                className="text-danger-ink"
                onClick={() => setConfirm(true)}
              >
                <HugeiconsIcon icon={Delete02Icon} strokeWidth={1.8} />
                {t("security.errors.delete", { n: n(chosen.length) })}
              </ActionButton>
            ) : null}
          </div>
          <ul className={LIST}>
            {view === "grouped"
              ? groups.map((group) => (
                  <ErrorGroupRow
                    key={group.key}
                    group={group}
                    picked={picked}
                    onSelect={selectMany}
                    open={openId === group.key}
                    onToggle={toggle}
                    onShowPerson={onShowPerson}
                    timeFmt={timeFmt}
                  />
                ))
              : rows.map((row) => (
                  <ErrorRow
                    key={row.id}
                    row={row}
                    selected={picked.has(row.id)}
                    onSelect={select}
                    open={openId === row.id}
                    onToggle={toggle}
                    onShowPerson={onShowPerson}
                    timeFmt={timeFmt}
                  />
                ))}
          </ul>
        </>
      ) : null}

      <DestructiveDialog
        open={confirm}
        onOpenChange={(o) => !o && !busy && setConfirm(false)}
        icon={Delete02Icon}
        title={t("security.errors.delete.title", { n: n(chosen.length) })}
        description={t("security.errors.delete.body")}
        consequences={[{ kind: "lose", text: t("security.errors.delete.lose") }]}
        confirmLabel={t("security.errors.delete", { n: n(chosen.length) })}
        cancelLabel={t("authz.cancel")}
        onConfirm={remove}
        busy={busy}
      />
    </section>
  )
}
