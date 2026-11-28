import { HugeiconsIcon } from "@hugeicons/react"
import CloudIcon from "@hugeicons/core-free-icons/CloudIcon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Folder01Icon from "@hugeicons/core-free-icons/Folder01Icon"
import Globe02Icon from "@hugeicons/core-free-icons/Globe02Icon"
import { FILE_TONE, NEUTRAL_TONE } from "@/lib/fileMeta"
import { cn } from "@/lib/utils"

/** `size` yalnızca ÖLÇEK değiştirir; renk ve harf kuralı üç yerde de aynı. */
const SIZES = {
  sm: { box: "size-8 rounded-[0.5625rem]", text: "text-[0.53125rem]", glyph: "size-[1.0625rem]" },
  md: { box: "size-11 rounded-xl", text: "text-[0.6875rem]", glyph: "size-6" },
  lg: { box: "size-16 rounded-2xl", text: "text-[0.9375rem]", glyph: "size-8" },
}

/**
 * Liste rozeti. Dosyalarda UZANTI yazılır — kırk ayrı ikon taşımaktansa
 * uzantının kendisi hem daha kesin hem bakımsız çalışır; renk türü, harfler
 * dosyayı söyler. Klasör/site/kitaplık marka rengiyle ayrılır: gezilecek
 * şeyler ile açılacak şeyler bir bakışta ayrışsın.
 *
 * Panelde, hover önizlemesinde ve büyük önizlemede AYNI bileşen çiziliyor:
 * kullanıcı satırda gördüğü rozeti büyütülmüş halde yeniden görünce hangi
 * dosyaya baktığını sorgulamıyor.
 */
export function FileBadge({ item, size = "sm" }) {
  const s = SIZES[size] ?? SIZES.sm
  if (item.kind !== "file") {
    const glyph = item.kind === "site" ? Globe02Icon : item.kind === "drive" ? CloudIcon : Folder01Icon
    return (
      <span className={cn("grid shrink-0 place-items-center bg-brand/12 text-brand-deep", s.box)}>
        <HugeiconsIcon icon={glyph} className={s.glyph} strokeWidth={1.9} />
      </span>
    )
  }
  const tone = FILE_TONE[item.ext] ?? NEUTRAL_TONE
  return (
    <span
      className={cn("grid shrink-0 place-items-center text-white shadow-sm", s.box)}
      style={{ background: tone }}
    >
      {item.ext ? (
        <span className={cn("font-bold uppercase leading-none tracking-tight", s.text)}>
          {item.ext.slice(0, 4)}
        </span>
      ) : (
        <HugeiconsIcon icon={File01Icon} className={s.glyph} strokeWidth={1.9} />
      )}
    </span>
  )
}
