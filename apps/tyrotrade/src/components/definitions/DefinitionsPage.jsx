import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useSearchParams } from "react-router-dom"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { HugeiconsIcon } from "@hugeicons/react"
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon"
import { TextTabs } from "@/components/common/TextTabs"
import { Eyebrow, RING, SearchInput, Segmented } from "@/components/security/primitives"
import { categoryLabel } from "@/freight/data/expenseCategoryLabels"
import { currentDefinitions, subscribeDefinitions } from "@/freight/lib/definitions/definitionsState"
import { useLocale } from "@/hooks/useLocale"
import { cn } from "@/lib/utils"
import { AccountList, CenterList, CompanyList, RuleList } from "./DefinitionLists"
import { DefinitionEditor } from "./DefinitionEditor"
import { blankItem, KIND_OF_TAB } from "./definitionForms"
import { accountCategories, TABS, tabCount } from "./definitionsModel"

const EDITABLE = "input, textarea, select, [contenteditable=''], [contenteditable='true']"
// Emil Kowalski'nin önerdiği eğri: hızlı başlar, yumuşak oturur; geçiş kısa, kullanıcıyı bekletmez.
const EASE_OUT = [0.23, 1, 0.32, 1]

/** `/` arama kutusuna götürür (yazı alanındayken değil) — Güvenlik sayfasıyla aynı kısayol. */
function useSlashFocus(boxRef) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest(EDITABLE)) return
      const input = boxRef.current?.querySelector("input")
      if (!input) return
      e.preventDefault()
      input.focus()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [boxRef])
}

/**
 * Tanımlar (yalnız tam yönetici) — Sabit Giderler'in kapsamını oluşturan dört TYRO tablosu: liste,
 * arama, ekle / düzenle / sil (`DefinitionEditor`, yazma `definitionsWrite.ts`). Gösterilen, uygulamanın girişte yükleyip O AN hesapladığı liste (ikinci bir okuma
 * yok, iki kaynak ayrışmasın). Seçili sekme URL'de (`?tab=`): bağlantı aynı görünümü açar.
 */
export function DefinitionsPage() {
  const { t } = useLocale()
  const reduce = useReducedMotion()
  const defs = useSyncExternalStore(subscribeDefinitions, currentDefinitions)
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "companies"
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  // Düzenlenen satır (yeni satırda `id` yok); null = pencere kapalı.
  const [editing, setEditing] = useState(null)
  const boxRef = useRef(null)
  useSlashFocus(boxRef)

  if (!defs) return null

  const onTab = (next) => {
    setQuery("")
    setParams(next === "companies" ? {} : { tab: next }, { replace: true })
  }
  const kind = KIND_OF_TAB[tab]
  const onEdit = (item) => setEditing({ kind, item: { ...item }, at: Date.now() })
  const actions = (
    <button
      type="button"
      onClick={() => setEditing({ kind, item: blankItem(kind), at: Date.now() })}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-foreground px-3 text-[0.8125rem] font-semibold text-background transition hover:opacity-90 active:scale-[0.98] [@media(pointer:coarse)]:h-11",
        RING,
      )}
    >
      <HugeiconsIcon icon={Add01Icon} className="size-4" strokeWidth={2} aria-hidden="true" />
      {t("defs.new")}
    </button>
  )
  const List = { companies: CompanyList, centers: CenterList, accounts: AccountList, rules: RuleList }[tab]

  return (
    <div className="flex h-full w-full flex-1 flex-col gap-5 overflow-y-auto overflow-x-hidden px-3 pt-4 pb-12 sm:px-5 sm:pt-5">
      <header className="flex shrink-0 flex-col gap-2">
        <Eyebrow>{t("defs.eyebrow")}</Eyebrow>
        <h1 className="text-[1.75rem] font-semibold leading-tight tracking-[-0.02em] sm:text-[2rem]">
          {t("defs.title")}
        </h1>
        <p className="max-w-[62ch] text-[0.9375rem] leading-relaxed text-muted-foreground">{t("defs.lead")}</p>
      </header>

      {/* Sekmeler solda, arama ve "Yeni" sağda; çizgi ikisinin altında boydan boya. Dar ekranda
          arama alt satıra iner. */}
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-x-6 gap-y-3 shadow-[inset_0_-1px_0_var(--border)]">
        <TextTabs
          kind="tabs"
          size="lg"
          label={t("defs.tabs.aria")}
          idPrefix="defs-tab"
          controls="defs-panel"
          // Dikey flex kapta yatay kayan şerit büzülüp sıfır boy alırdı.
          className="min-w-0 shrink [@media(pointer:coarse)]:[&>button]:min-w-11"
          options={TABS.map((x) => ({ value: x.id, label: t(x.labelKey), count: tabCount(defs, x.id) }))}
          value={tab}
          onChange={onTab}
        />
        <div ref={boxRef} className="flex w-full items-center gap-2 pb-2.5 sm:w-auto">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={t(`defs.search.${tab}`)}
            className="min-w-[12rem] sm:w-64 sm:flex-none"
          />
          {actions}
        </div>
      </div>

      {tab === "accounts" && (
        <Segmented
          className="self-start"
          label={t("defs.accounts.filter")}
          value={category}
          onChange={setCategory}
          options={[
            { value: "all", label: t("defs.accounts.all") },
            ...accountCategories(defs).map((c) => ({ value: c, label: categoryLabel(c) })),
          ]}
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          id="defs-panel"
          role="tabpanel"
          aria-labelledby={`defs-tab-${tab}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="flex shrink-0 flex-col gap-6"
        >
          <List defs={defs} query={query} category={category} onEdit={onEdit} />
        </motion.div>
      </AnimatePresence>

      <p className="mt-auto shrink-0 px-1 text-[0.75rem] leading-relaxed text-muted-foreground/80">{t("defs.footnote")}</p>

      <DefinitionEditor
        key={editing?.at ?? "closed"}
        kind={editing?.kind}
        initial={editing?.item ?? null}
        defs={defs}
        onClose={() => setEditing(null)}
      />
    </div>
  )
}
