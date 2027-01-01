import { useId } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import { ActionButton } from "@/components/common/ActionButton"
import { Checkbox } from "@/components/ui/checkbox"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { displayMessage } from "./errorGroups"
import { useErrorLabels } from "./useErrorLabels"

const CHECK = "mt-1 pointer-coarse:after:-inset-x-3.5 pointer-coarse:after:-inset-y-3.5"

/**
 * Gruplu görünümde tek hata: ileti · tür · nerede; sağda kaç kişide, kaç kez ve son görülme.
 * Açınca kimlerde görüldüğü (kişi başı sayı + "Yetkilerine bak"), sayfalar, sürümler ve son
 * kaydın ayrıntısı. Seçim kutusu grubun bütün kayıtlarını seçer. Kişisel veri: `data-private`.
 */
export function ErrorGroupRow({ group, picked, onSelect, open, onToggle, onShowPerson, timeFmt }) {
  const { t, locale } = useLocale()
  const label = useErrorLabels()
  const detailId = useId()
  const { latest: row, people, count } = group
  const n = (v) => v.toLocaleString(locale)
  const at = (v) => (v ? timeFmt.format(new Date(v)) : "")
  const title = displayMessage(row.message) || row.op || label.area(row.area)
  const where = [label.area(row.area), row.op].filter(Boolean).join(" · ")
  const who =
    people.length === 1
      ? people[0].name || people[0].email || t("security.errors.unknownPerson")
      : t("security.errors.group.people", { n: n(people.length) })
  const times = count > 1 ? t("security.errors.group.times", { n: n(count) }) : null
  const chosen = group.ids.filter((id) => picked.has(id)).length
  const checked = chosen === 0 ? false : chosen === group.ids.length ? true : "indeterminate"

  return (
    <li data-private className="flex items-start gap-3 px-4 py-3">
      <Checkbox
        checked={checked}
        onCheckedChange={(v) => onSelect(group.ids, v === true)}
        aria-label={t("security.errors.group.select", { title })}
        className={CHECK}
      />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggle(group.key)}
          aria-expanded={open}
          aria-controls={detailId}
          className="flex w-full min-w-0 items-start gap-3 rounded-tile text-start pointer-coarse:min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={cn(
                  "min-w-0 text-body font-medium [overflow-wrap:anywhere]",
                  !open && "line-clamp-2",
                )}
              >
                {title}
              </span>
              <span className="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-footnote text-foreground/80">
                {label.kind(row.kind)}
                {row.status ? ` · ${row.status}` : ""}
              </span>
            </span>
            <span className="mt-0.5 block text-footnote text-muted-foreground [overflow-wrap:anywhere]">
              {where}
            </span>
            <span className="mt-0.5 block text-footnote font-medium text-foreground/80 tabular-nums [overflow-wrap:anywhere]">
              {/* `bdi`: sağdan sola ad, ardındaki sayıyla yer değiştirmesin. */}
              <bdi>{who}</bdi>
              {times ? ` · ${times}` : ""}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-footnote tabular-nums text-muted-foreground">
            {at(group.last)}
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              aria-hidden="true"
              className={cn("size-4 transition-transform", !open && "-rotate-90 rtl:rotate-90")}
              strokeWidth={2}
            />
          </span>
        </button>
        {open ? (
          <div id={detailId} className="mt-2.5 space-y-3">
            <div>
              <p className="text-eyebrow font-semibold text-muted-foreground uppercase">
                {t("security.errors.group.who")}
              </p>
              <ul className="mt-1 max-h-64 divide-y divide-border/50 overflow-auto">
                {people.map((p) => (
                  <li
                    key={p.email || p.name || "?"}
                    className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 py-1.5"
                  >
                    <span className="min-w-0 flex-1">
                      <bdi className="block text-callout [overflow-wrap:anywhere]">
                        {p.name || p.email || t("security.errors.unknownPerson")}
                      </bdi>
                      <span className="block text-footnote text-muted-foreground tabular-nums">
                        {[
                          p.name && p.email ? p.email : null,
                          t("security.errors.group.times", { n: n(p.count) }),
                          at(p.last),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                    {p.email ? (
                      <ActionButton tone="soft" size="inline" onClick={() => onShowPerson(p.email)}>
                        {t("security.errors.showPerson")}
                      </ActionButton>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-footnote text-muted-foreground tabular-nums [overflow-wrap:anywhere]">
              {[
                group.pages.length
                  ? t("security.errors.group.pages", { v: group.pages.join(", ") })
                  : null,
                group.builds.length
                  ? t("security.errors.build", { v: group.builds.join(", ") })
                  : null,
                count > 1
                  ? t("security.errors.group.span", {
                      first: at(group.first),
                      last: at(group.last),
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {row.detail || (row.message && row.message !== title) ? (
              <div className="space-y-1.5">
                <p className="text-eyebrow font-semibold text-muted-foreground uppercase">
                  {t("security.errors.group.latest")}
                </p>
                {row.message && row.message !== title ? (
                  <p className="whitespace-pre-wrap break-words text-callout">{row.message}</p>
                ) : null}
                {row.detail ? (
                  <pre className="max-h-48 overflow-auto rounded-xl bg-muted/50 px-3 py-2 text-footnote whitespace-pre-wrap break-words dark:bg-white/[0.04]">
                    {row.detail}
                  </pre>
                ) : null}
                {row.browser ? (
                  <p className="text-footnote text-muted-foreground">{row.browser}</p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  )
}
