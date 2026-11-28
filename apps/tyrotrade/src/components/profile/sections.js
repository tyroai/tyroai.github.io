import UserCircleIcon from "@hugeicons/core-free-icons/UserCircleIcon"
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon"
import PaintBoardIcon from "@hugeicons/core-free-icons/PaintBoardIcon"
import Notification01Icon from "@hugeicons/core-free-icons/Notification01Icon"
import HardDriveIcon from "@hugeicons/core-free-icons/HardDriveIcon"
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon"
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon"

/**
 * Profilin bölümleri — tyro'nun Profilim'iyle aynı iki grup: önce kişinin kendisi (hesap,
 * erişim, görünüm, bildirimler, bu tarayıcı), sonra uygulamanın içeriği (katalog, orb). Kimlik
 * `?tab=` değerinin kendisi: eski bağlantılar (access, preferences, orb, catalog, notifications)
 * çeviri tablosu olmadan çalışır.
 */
export const SECTIONS = [
  { id: "account", group: "mine", icon: UserCircleIcon, labelKey: "profile.section.account", descKey: "profile.section.account.desc" },
  { id: "access", group: "mine", icon: SquareLock02Icon, labelKey: "profile.section.access", descKey: "profile.section.access.desc" },
  { id: "preferences", group: "mine", icon: PaintBoardIcon, labelKey: "profile.section.preferences", descKey: "profile.prefs.subtitle" },
  { id: "notifications", group: "mine", icon: Notification01Icon, labelKey: "settings.notify.sectionTitle", descKey: "profile.section.notifications.desc" },
  { id: "storage", group: "mine", icon: HardDriveIcon, labelKey: "profile.section.storage", descKey: "profile.section.storage.desc" },
  { id: "catalog", group: "app", icon: Robot01Icon, labelKey: "profile.section.catalog", descKey: "profile.section.catalog.desc" },
  { id: "orb", group: "app", icon: SparklesIcon, labelKey: "profile.section.orb", descKey: "profile.section.orb.desc" },
]

export const GROUPS = [
  { id: "mine", labelKey: "profile.hub.groupMine" },
  { id: "app", labelKey: "profile.hub.groupApp" },
]

export const DEFAULT_SECTION = "account"

const KNOWN = new Set(SECTIONS.map((s) => s.id))

export const sectionById = (id) => SECTIONS.find((s) => s.id === id) ?? null

/** Adresteki `tab` → açılacak bölüm; bilinmeyen ya da boş → `fallback` (telefonda kök liste). */
export function resolveSection(requested, fallback = DEFAULT_SECTION) {
  return requested && KNOWN.has(requested) ? requested : fallback
}

/** Bölümü değiştiren adres: öteki parametreler korunur. */
export function searchWithTab(search, id) {
  const next = new URLSearchParams(search)
  if (id) next.set("tab", id)
  else next.delete("tab")
  const text = next.toString()
  return text ? `?${text}` : ""
}
