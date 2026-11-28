import { HugeiconsIcon } from "@hugeicons/react"
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon"
import SortingAZ01Icon from "@hugeicons/core-free-icons/SortingAZ01Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"
import StarIcon from "@hugeicons/core-free-icons/StarIcon"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useLocale } from "@/hooks/useLocale"
import { SORTS } from "@/lib/todoInsights"

const ICON = {
  smart: SparklesIcon,
  due: Calendar03Icon,
  importance: StarIcon,
  created: Clock01Icon,
  alpha: SortingAZ01Icon,
}

/**
 * To-Do araç çubuğunun sıralama seçicisi: gri kapsül tetik (araç çubuğu standardı, `control`
 * boyu) ve uygulamanın menüsü — köşe, gölge, hareket `styles/floating.css`ten; seçili satırda ✓,
 * her sırada türünün simgesi. Tarayıcının kendi açılır listesi yerine (macOS/Windows'ta farklı ve
 * eski görünüyordu). Dokunmatikte öğeler 44 px (menü menü kalır).
 */
export function TodoSortSelect({ value, onChange }) {
  const { t } = useLocale()
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={t("todo.sort.label")}
        className="h-control max-w-[9.5rem] shrink-0 gap-1.5 rounded-full border-0 bg-muted px-3 text-callout font-medium text-foreground shadow-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-brand/40 data-[size=default]:h-control data-[state=open]:bg-accent dark:bg-muted dark:hover:bg-accent @[40rem]/board:max-w-none [&>[data-slot=select-value]]:truncate"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        position="popper"
        align="end"
        sideOffset={6}
        // Escape rıhtıma kaçmaz (sohbet rıhtımı pencerede Escape dinliyor).
        onEscapeKeyDown={(e) => e.stopPropagation()}
        className="min-w-[11rem]"
      >
        {SORTS.map((s) => (
          <SelectItem key={s} value={s} className="pr-8">
            <HugeiconsIcon
              icon={ICON[s]}
              strokeWidth={1.8}
              className="size-4 text-muted-foreground"
              aria-hidden="true"
            />
            {t(`todo.sort.${s}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
