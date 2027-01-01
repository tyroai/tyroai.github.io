import Beach02Icon from "@hugeicons/core-free-icons/Beach02Icon"
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon"
import MoneyReceive01Icon from "@hugeicons/core-free-icons/MoneyReceive01Icon"
import UserShield01Icon from "@hugeicons/core-free-icons/UserShield01Icon"
import WorkflowSquare03Icon from "@hugeicons/core-free-icons/WorkflowSquare03Icon"

/**
 * Onay görevinin türü: simge Self Servis sekmeleriyle aynı (izin, masraf, avans), renk yalnız
 * kayıt tonlarından (`--tone-*`, `docs/design-tokens.md`). Onaylarım, çan ve Kadran ortak kullanır.
 */
export const KIND_ICON = {
  leave: Beach02Icon,
  expense: Invoice03Icon,
  advance: MoneyReceive01Icon,
  role: UserShield01Icon,
  other: WorkflowSquare03Icon,
}

export const KIND_TONE = {
  leave: "leave",
  expense: "meeting",
  advance: "trip",
  role: "focus",
  other: "ticket",
}
