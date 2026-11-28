import * as React from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { HugeiconsIcon } from "@hugeicons/react";
import Add01Icon from "@hugeicons/core-free-icons/Add01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import Search01Icon from "@hugeicons/core-free-icons/Search01Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
// Bileşen alan-özel hiçbir şey okumuyor (yalnızca `c.field` ve
// `t(c.labelKey)`), bu yüzden tipi GENEL: üç sekme de kendi kolon
// kümesiyle aynı arama kutusunu kullanır ve çağıran taraf kendi dar
// tipine daraltır.

/**
 * Arama kutusu + kapsam seçici.
 *
 * Aynı kelime birden çok kolonda geçebiliyor ("MESOPOTAMIA" hem şirket
 * adında hem hareket metninde), ve tüm kolonlarda aramak o durumda işe
 * yaramıyor. Yazmaya başlayınca kutunun ALTINDA bir liste açılır: önce
 * "Tümü", sonra kolonlar EKRANDAKİ sırayla — kullanıcı kolonları
 * sürükleyerek dizdiyse liste de o düzeni izler, çünkü aradığı kolonu
 * tablodaki yerinden hatırlıyor.
 *
 * Üç UX kararı:
 *
 *  • KAPSAM GÖRÜNÜR. Seçili kolon kutunun İÇİNDE bir çip olarak durur.
 *    Görünmez bir kapsam, "neden bulamıyorum" sorusunun en sinsi
 *    kaynağıdır; çipin ×'i her an "Tümü"ne döndürür.
 *  • LİSTE SINIRLI. 13 kolon + "Tümü" sayfanın dibine kadar uzamaz:
 *    yükseklik tavanlıdır ve içinde kaydırılır.
 *  • KLAVYE TAM. ↓ ↑ gezer, Enter seçer, Esc önce listeyi kapatır —
 *    sorguyu değil. Fare kullanmayan biri de kapsamı değiştirebilmeli.
 */

export const SCOPE_ALL = "all" as const;
export type SearchScope = string;

/** Arama kutusunun kolon sözleşmesi — tam `FixedCostColumn` gerekmez. */
export interface SearchableColumn {
  field: string;
  labelKey: string;
}

/** Liste yüksekliği — yaklaşık 7 satır, gerisi kaydırılır. */
const MAX_LIST_HEIGHT = 268;

export function ScopedSearch({
  query,
  onQueryChange,
  scope,
  onScopeChange,
  columns,
  inputRef,
}: {
  query: string;
  onQueryChange: (next: string) => void;
  scope: SearchScope;
  onScopeChange: (next: SearchScope) => void;
  columns: readonly SearchableColumn[];
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const { t } = useLocale();
  const phone = useMediaQuery("(max-width: 639.98px)");
  const accent = useBrandAccent();
  const [open, setOpen] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(0);
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  const options = React.useMemo(
    () => [
      { key: SCOPE_ALL as SearchScope, label: t("fc.search.scopeAll") },
      ...columns.map((c) => ({ key: c.field as SearchScope, label: t(c.labelKey) })),
    ],
    [columns, t],
  );

  const activeOption = options.find((o) => o.key === scope);
  const scopeLabel = scope === SCOPE_ALL ? null : (activeOption?.label ?? null);

  // Dışarı tıklama listeyi kapatır — sorguya dokunmaz.
  React.useEffect(() => {
    if (!open) return;
    function onDown(e: PointerEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Klavyeyle gezerken aktif satır görüş alanında kalsın.
  React.useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-idx="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  function choose(next: SearchScope) {
    onScopeChange(next);
    setOpen(false);
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (open) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % options.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => (i - 1 + options.length) % options.length);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        choose(options[activeIndex].key);
        return;
      }
      if (e.key === "Escape") {
        // Liste açıkken Esc ÖNCE listeyi kapatır: kullanıcı yazdığını
        // kaybetmeden kapsam seçiminden vazgeçebilmeli.
        e.preventDefault();
        setOpen(false);
        return;
      }
    }
    if (e.key === "Escape") {
      if (query) onQueryChange("");
      else e.currentTarget.blur();
    }
  }

  return (
    <div
      ref={wrapRef}
      // `max-sm:basis-full` KALKTI: arama telefonda kendi satırını
      // zorluyordu ve filtre paneli üç satıra çıkıyordu. Tarih hapı
      // mobilde ikona indiği için (bkz. DateRangePicker) satırda yer var.
      className="relative min-w-[11.25rem] max-w-[26.25rem] flex-1"
    >
      <HugeiconsIcon
        icon={Search01Icon}
        size={15}
        strokeWidth={2}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
      />

      {/* Kapsam çipi kutunun İÇİNDE: aramanın daraltılmış olduğu, sonuca
          bakarken de görünür kalmalı. */}
      {scopeLabel && (
        <span
          className="absolute left-8 top-1/2 z-[1] flex max-w-[45%] -translate-y-1/2 items-center gap-1 rounded-md py-0.5 pl-1.5 pr-1 text-[0.6875rem] font-medium"
          style={{ color: accent.solid, background: accent.tint }}
        >
          {/* Çipin ADI listeyi geri açar. Liste yalnızca yazarken açıldığı
              için, kapsamı seçtikten sonra fikrini değiştiren kullanıcının
              elinde başka yol kalmıyordu: React aynı metni yeniden yazınca
              onChange'i tetiklemez, yani "bir harf daha yaz" bile işlemez. */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setOpen(true);
              setActiveIndex(Math.max(0, options.findIndex((o) => o.key === scope)));
              inputRef.current?.focus();
            }}
            aria-label={t("fc.search.scopeChange")}
            className="min-w-0 truncate"
          >
            {scopeLabel}
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(SCOPE_ALL)}
            aria-label={t("fc.search.scopeClear")}
            className="grid size-3.5 shrink-0 place-items-center rounded-sm transition hover:bg-foreground/[0.12]"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={10} strokeWidth={2.4} />
          </button>
        </span>
      )}

      <input
        ref={inputRef}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls="fc-search-scope"
        aria-autocomplete="list"
        value={query}
        onChange={(e) => {
          onQueryChange(e.target.value);
          // Liste yazmaya BAŞLAYINCA açılır — odaklanınca değil; boş bir
          // kutuya tıklamak kapsam sormaz.
          if (e.target.value) {
            setOpen(true);
            setActiveIndex(Math.max(0, options.findIndex((o) => o.key === scope)));
          } else {
            setOpen(false);
          }
        }}
        onKeyDown={onKeyDown}
        placeholder={scopeLabel ? t("fc.search.placeholderScoped") : t(phone ? "fc.search.placeholderShort" : "fc.search.placeholder")}
        aria-label={t("fc.search.aria")}
        className={cn(
          // `no-ios-zoom`: iOS 16px'ten küçük bir alana odaklanınca sayfayı
          // yakınlaştırıyor — arama kutusuna dokunan kullanıcı büyümüş ve
          // kaymış bir ekranla karşılaşıyordu.
          "no-ios-zoom h-9 w-full rounded-xl border border-foreground/[0.08] bg-background/40 text-[0.8125rem]",
          query ? "pr-16" : "pr-9",
          "outline-none placeholder:text-muted-foreground/60",
          "transition-[box-shadow,border-color] focus-visible:border-foreground/[0.16] focus-visible:ring-2 focus-visible:ring-brand/30",
        )}
        // Çip genişliği değişken olduğu için sol boşluk ölçülemez bir
        // sınıfla verilemez; çip varken metin onun sağından başlar.
        style={{ paddingLeft: scopeLabel ? "calc(45% + 2.75rem)" : "2.25rem" }}
      />

      {/* VEYA ekle (2026-10-07, istek üzerine): yazılan terimden sonra
          beliren "+", sorguya `|` ekler — kutu `legal | hukuk` olur ve
          ikisinden BİRİNİ içeren satır eşleşir. Yazım hatası/eşanlam
          (legal ↔ hukuk) yüzünden kaçan kaydı yakalamak için. */}
      {query.trim() && !query.trimEnd().endsWith("|") && (
        <button
          type="button"
          onClick={() => {
            onQueryChange(`${query.trimEnd()} | `);
            inputRef.current?.focus();
          }}
          aria-label={t("fc.search.addOr")}
          title={t("fc.search.addOr")}
          className="absolute right-9 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-brand transition hover:bg-brand/10"
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} />
        </button>
      )}
      {query ? (
        <button
          type="button"
          onClick={() => {
            onQueryChange("");
            setOpen(false);
            inputRef.current?.focus();
          }}
          aria-label={t("fc.search.clear")}
          className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.08] hover:text-foreground"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} />
        </button>
      ) : (
        <kbd
          aria-hidden
          className="absolute right-2.5 top-1/2 hidden h-5 min-w-5 -translate-y-1/2 place-items-center rounded border border-foreground/[0.12] px-1 text-[0.625rem] font-medium text-muted-foreground/60 [@media(hover:hover)]:md:grid"
        >
          /
        </kbd>
      )}

      {open && (
        <div
          id="fc-search-scope"
          role="listbox"
          ref={listRef}
          // Fare basışı input'un odağını almasın; aksi halde blur→kapan
          // yarışı tıklamayı yutar.
          onMouseDown={(e) => e.preventDefault()}
          style={{ maxHeight: MAX_LIST_HEIGHT }}
          className={cn(
            "absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-y-auto overscroll-contain",
            "rounded-xl border border-border bg-popover p-1 shadow-lg",
            "animate-in fade-in-0 zoom-in-95 duration-100",
          )}
        >
          <p className="px-2.5 pb-1 pt-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-muted-foreground/60">
            {t("fc.search.scopeTitle")}
          </p>
          {options.map((o, i) => {
            const selected = o.key === scope;
            return (
              <button
                key={o.key}
                type="button"
                role="option"
                aria-selected={selected}
                data-idx={i}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => choose(o.key)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[0.78125rem] transition-colors",
                  i === activeIndex ? "bg-accent text-foreground" : "text-muted-foreground",
                  selected && "font-semibold text-foreground",
                )}
              >
                <span className="truncate">{o.label}</span>
                {selected && (
                  <HugeiconsIcon
                    icon={Tick02Icon}
                    size={12}
                    strokeWidth={3}
                    style={{ color: accent.solid }}
                    className="shrink-0"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
