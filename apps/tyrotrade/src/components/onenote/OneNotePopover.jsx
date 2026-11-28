import { useMemo, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { HugeiconsIcon } from "@hugeicons/react"
import AddCircleIcon from "@hugeicons/core-free-icons/AddCircleIcon"
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon"
import Note01Icon from "@hugeicons/core-free-icons/Note01Icon"
import RotateClockwiseIcon from "@hugeicons/core-free-icons/RotateClockwiseIcon"
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { PopoverContent } from "@/components/ui/popover"
import { useOneNotePages } from "@/hooks/useOneNotePages"
import { useLocale } from "@/hooks/useLocale"
import { fold } from "@/lib/fold"
import { STATUS, requestGraphScopes } from "@/lib/graph"
import "@/lib/i18n/onenote"
import { NOTES_SCOPES } from "@/lib/onenote/onenoteSource"
import { crumbOf, filterPages, notebooksOf, titleFilter } from "@/lib/onenote/onenotePages"
import { OneNoteNewPage } from "./OneNoteNewPage"
import { PanelBody, SearchBar } from "./OneNoteParts"
import { OneNoteReader } from "./OneNoteReader"

/**
 * Çentiğin OneNote paneli (`layout/OneNoteSlot` açar; `Popover` kökü ve düğme orada, bu parça tembel iner): son düzenlenen sayfalar (defter süzgeci, arama), sayfaya basınca uygulama
 * içi okuyucu (düzenle · paylaş), "Yeni sayfa". Veri panel ilk açılınca iner (`useOneNotePages`);
 * izin verilmediyse "Bağlan" düğmesi izni açılır pencereyle ister (giriş duvarı çıkmaz).
 * Okuyucu ve yeni sayfa panelden bağımsız sağ bölmelerdir: açılınca panel kapanır.
 */
export function OneNotePanel({ side, align, open, onOpenChange }) {
  const { t, locale } = useLocale()
  const { instance, accounts } = useMsal()
  const res = useOneNotePages(open)
  const [notebook, setNotebook] = useState(null)
  // `query`: kutudaki metin (yüklü notlar anında süzülür); `submitted`: Enter/"Ara" ile bütün notlarda aranan.
  const [query, setQuery] = useState("")
  const [submitted, setSubmitted] = useState("")
  const [reading, setReading] = useState(null)
  const [creating, setCreating] = useState(false)

  const filter = useMemo(() => titleFilter(submitted), [submitted])
  const searching = filter !== ""
  const found = useOneNotePages(open && searching, filter)
  // Gösterilen liste: son notlar ya da arama sonuçları.
  const view = searching ? found : res
  const canSearch = titleFilter(query) !== ""

  const notebooks = useMemo(() => notebooksOf(view.pages), [view.pages])
  const shown = useMemo(() => {
    const scoped = filterPages(view.pages, notebook)
    if (searching) return scoped
    const q = fold(query)
    return q ? scoped.filter((p) => fold(`${p.title} ${crumbOf(p)}`).includes(q)) : scoped
  }, [view.pages, notebook, query, searching])
  const current = notebooks.find((n) => n.id === notebook)

  // Yazmak aramayı bırakır (yüklü notları süzer); Enter/"Ara" bütün notlarda arar.
  const edit = (value) => {
    setQuery(value)
    setSubmitted("")
  }
  const searchAll = () => {
    if (canSearch) setSubmitted(query.trim())
  }
  const clear = () => {
    setQuery("")
    setSubmitted("")
  }
  const showSearch =
    (res.status === STATUS.ready && res.pages.length > 0) || res.status === STATUS.error || res.hasMore

  const connect = async () => {
    const ok = await requestGraphScopes(instance, accounts[0] ?? null, NOTES_SCOPES)
    if (ok) {
      res.refresh()
      if (searching) found.refresh()
    }
  }
  const openPage = (page) => {
    onOpenChange(false)
    setReading(page)
  }
  const startNew = () => {
    onOpenChange(false)
    setCreating(true)
  }
  const created = (page) => {
    setCreating(false)
    res.refresh()
    setReading(page)
  }

  return (
    <>
      <PopoverContent
          side={side}
          align={align}
          /* Ölçü tarifi MailPopover.jsx'te yazılı — paneller aynı reçeteyi paylaşır. */
          size="lg"
          className="flex max-h-[min(26rem,calc(100dvh-8rem))] flex-col gap-0 overflow-hidden p-0 sm:max-h-[min(36rem,calc(100dvh-5rem))]"
        >
          <div className="flex items-center gap-1.5 px-3 py-2.5">
            <HugeiconsIcon icon={Note01Icon} className="size-4 text-brand" strokeWidth={1.8} />
            <span className="text-[0.8125rem] font-semibold">{t("onenote.panel.title")}</span>
            {notebooks.length > 1 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={t("onenote.filter")}
                    className="ms-1 inline-flex min-w-0 max-w-[11rem] items-center gap-1 rounded-md px-1.5 py-1 text-[0.75rem] text-muted-foreground outline-none transition hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span dir="auto" className="truncate">{current?.name ?? t("onenote.all")}</span>
                    <HugeiconsIcon icon={ArrowDown01Icon} className="size-3 shrink-0" strokeWidth={2} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="max-h-72 min-w-52 overflow-y-auto">
                  {[{ id: null, name: t("onenote.all"), count: view.pages.length }, ...notebooks].map((n) => (
                    <DropdownMenuItem key={n.id ?? "all"} onSelect={() => setNotebook(n.id)} className="gap-2">
                      <span dir="auto" className="flex-1 truncate">{n.name || t("onenote.untitledNotebook")}</span>
                      <span className="text-[0.6875rem] tabular-nums text-muted-foreground">{n.count}</span>
                      {n.id === notebook && <HugeiconsIcon icon={Tick02Icon} className="size-3.5" strokeWidth={2.4} />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <div className="ms-auto flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t("onenote.refresh")}
                title={t("onenote.refresh")}
                onClick={view.refresh}
                className="size-7 rounded-lg [&_svg]:!size-4"
              >
                <HugeiconsIcon icon={RotateClockwiseIcon} strokeWidth={1.8} />
              </Button>
              <button
                type="button"
                onClick={startNew}
                disabled={res.status !== STATUS.ready}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-primary px-2.5 text-[0.75rem] font-semibold text-primary-foreground outline-none transition hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
              >
                <HugeiconsIcon icon={AddCircleIcon} className="size-3.5" strokeWidth={2} />
                {t("onenote.new.button")}
              </button>
            </div>
          </div>
          {showSearch && (
            <SearchBar
              query={query}
              onQuery={edit}
              onSubmit={searchAll}
              canSubmit={canSearch && query.trim() !== submitted}
              submitted={searching ? submitted : ""}
              onClear={clear}
            />
          )}
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-border/60">
            <PanelBody
              view={view}
              shown={shown}
              searching={searching}
              submitted={submitted}
              canSearch={canSearch}
              locale={locale}
              onConnect={connect}
              onOpenPage={openPage}
              onSearchAll={searchAll}
            />
          </div>
      </PopoverContent>

      {reading && <OneNoteReader page={reading} onClose={() => setReading(null)} />}
      <OneNoteNewPage
        open={creating}
        pages={res.pages}
        focus={current ? { notebook: current.name, section: "" } : null}
        onClose={() => setCreating(false)}
        onCreated={created}
      />
    </>
  )
}
