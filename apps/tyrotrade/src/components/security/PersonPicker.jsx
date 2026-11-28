import { useId, useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon"
import { foldSearch } from "@/lib/foldSearch"
import { usePeopleSearch, useRecentPeople } from "@/hooks/useRecentPeople"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { Initials, RING } from "./primitives"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Kişi seçici (Güvenlik → Kişi ekle). Ad ya da adres yazılır, iki kaynaktan öneri gelir:
 * posta ve takvimden tanıdıklar (izni girişte) ve şirket dizini (People API; izin yoksa sessizce
 * yalnız tanıdıklar). Katlama `foldSearch`: "pinar", "PINAR" ve "pınar" aynı kişiyi bulur.
 * Tabloda satırı olan kişi "ekli" diye görünür, seçilemez. Listede olmayan kişi için tam adres
 * yazılır; o da tek satırlık bir seçenek olur. Öneriler oturumun alan adıyla sınırlı: posta
 * kutusundan dış yazışmalar da gelir, ama yetki tablosu şirket hesabı ister.
 *
 * Klavye: ↑/↓ satırda gezer, Enter seçer, Esc önce aramayı temizler.
 */
export function PersonPicker({ value, onChange, existing, disabled, invalid }) {
  const { t } = useLocale()
  const listId = useId()
  const [text, setText] = useState("")
  const [active, setActive] = useState(0)
  const { accounts } = useMsal()
  const domain = (accounts[0]?.username ?? "").split("@")[1]?.toLowerCase() ?? ""
  const local = useRecentPeople(true)
  const remote = usePeopleSearch(text, true)

  const options = useMemo(() => {
    const q = foldSearch(text)
    if (q.length < 2) return []
    const seen = new Set()
    const out = []
    // Yazıştığın kişi önce, dizindeki adaşı arkadan; adres küçük harfle tekilleşir.
    for (const p of [...local.filter((p) => foldSearch(p.name).includes(q) || foldSearch(p.address).includes(q)), ...remote]) {
      const address = p.address.toLowerCase()
      if (seen.has(address) || (domain && !address.endsWith(`@${domain}`))) continue
      seen.add(address)
      out.push({ name: p.name, address, added: existing.has(address) })
    }
    const typed = text.trim().toLowerCase()
    if (EMAIL_RE.test(typed) && !seen.has(typed)) out.push({ name: typed, address: typed, added: existing.has(typed), typed: true })
    return out.slice(0, 7)
  }, [text, local, remote, existing, domain])
  // Klavye vurgusu seçilebilir satırda durur: "ekli" satır atlanır.
  const free = (i) => options[i] && !options[i].added
  const current = free(active) ? active : options.findIndex((o) => !o.added)

  const pick = (o) => {
    if (!o || o.added) return
    onChange(o)
    setText("")
  }

  if (value) {
    return (
      <div className="flex min-h-12 items-center gap-3 rounded-xl bg-muted/50 px-3 py-2 dark:bg-white/[0.05]">
        <Initials text={initialsOf(value.name)} tone={value.address.split("@")[0]} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.8125rem] font-medium">{value.name}</span>
          <span className="block truncate text-[0.75rem] text-muted-foreground">{value.address}</span>
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          aria-label={t("security.add.change")}
          className={cn("grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground", RING)}
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
        </button>
      </div>
    )
  }

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      const step = e.key === "ArrowDown" ? 1 : -1
      for (let n = 1, i = current; n <= options.length; n++) {
        i = (i + step + options.length) % options.length
        if (free(i)) {
          setActive(i)
          break
        }
      }
    } else if (e.key === "Enter") {
      e.preventDefault()
      pick(options[current])
    } else if (e.key === "Escape" && text) {
      e.preventDefault()
      e.stopPropagation()
      setText("")
    }
  }

  return (
    <div className="space-y-2">
      <label className="relative block">
        <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={1.9} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={listId}
          aria-activedescendant={current >= 0 ? `${listId}-${current}` : undefined}
          aria-invalid={invalid ? true : undefined}
          autoFocus
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          placeholder={t("security.add.search")}
          className={cn("no-ios-zoom h-10 w-full rounded-xl border border-border bg-background ps-9 pe-3 text-[0.8125rem] outline-none focus-visible:border-brand/50", RING)}
        />
      </label>
      {foldSearch(text).length >= 2 && (
        <ul id={listId} role="listbox" className="max-h-[17rem] overflow-y-auto rounded-xl bg-muted/40 p-1 dark:bg-white/[0.04]">
          {options.length === 0 ? (
            <li className="px-3 py-3 text-[0.75rem] text-muted-foreground">{t("security.add.noMatch")}</li>
          ) : (
            options.map((o, i) => (
              <li
                key={o.address}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === current}
                aria-disabled={o.added || undefined}
                onMouseEnter={() => !o.added && setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o)}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5",
                  i === current && "bg-background shadow-sm dark:bg-white/[0.08]",
                  o.added && "cursor-default opacity-55",
                )}
              >
                <Initials text={initialsOf(o.name)} tone={o.address.split("@")[0]} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.8125rem] font-medium">{o.typed ? t("security.add.useTyped") : o.name}</span>
                  <span className="block truncate text-[0.75rem] text-muted-foreground">{o.address}</span>
                </span>
                {o.added && <span className="shrink-0 text-[0.6875rem] text-muted-foreground">{t("security.add.already")}</span>}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}

function initialsOf(name) {
  const words = String(name || "").replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean)
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "")).toLocaleUpperCase("tr")
}
