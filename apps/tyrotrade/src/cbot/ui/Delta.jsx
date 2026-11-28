import { HugeiconsIcon } from "@hugeicons/react"
import ArrowDownRight01Icon from "@hugeicons/core-free-icons/ArrowDownRight01Icon"
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon"
import MinusSignIcon from "@hugeicons/core-free-icons/MinusSignIcon"
import { inferDir } from "./dir"

const ICON = { up: ArrowUpRight01Icon, down: ArrowDownRight01Icon, flat: MinusSignIcon }

/** Değişim hapı: ok + metin. Renk yönü gösterir, iyi/kötü hükmü vermez. `size="lg"`: karşılaştırma şeridi. */
export function Delta({ children, dir, size }) {
  if (children == null || children === "") return null
  const d = dir ?? inferDir(children)
  return (
    <span className="cbot-delta" data-dir={d} data-size={size}>
      <HugeiconsIcon icon={ICON[d]} size={size === "lg" ? 16 : 12} strokeWidth={2.25} />
      {children}
    </span>
  )
}
