/**
 * Kenar çubuğunun sayfa grupları — tek kaynak: menü (`NavMain`) ve çentiğin varsayılan açık/kapalı
 * hâli (`edgeNotchState`). Sayfalar içeriğine göre gruplu: günün akışı · İK işleri · planlama.
 */
export interface NavGroup {
  key: string
  ids: readonly string[]
}

export const NAV_GROUPS: readonly NavGroup[] = [
  // Bul Keşfet'in altında (önce Keşfet'in sekmesiydi); İK ve talepler ikinci grup.
  { key: "nav.groupMain", ids: ["myspace", "feed", "find", "chat"] },
  { key: "nav.groupHr", ids: ["selfservice", "approvals", "tibot"] },
  { key: "nav.groupPlan", ids: ["plan", "todo"] },
]

/** "Genel" grubunun sayfaları (Anasayfa, Keşfet, Bul, Sohbet). */
export const GENERAL_PAGE_IDS: readonly string[] = NAV_GROUPS[0].ids

/** Kullanıcı menüsünün sayfaları: çentik hiç çizilmez (ürün sahibinin kararı) — ayarlar ve yardım. */
export const NO_NOTCH_PAGE_IDS: readonly string[] = [
  "profile",
  "security",
  "help",
  "whats-new",
  // Planlama: sağ kenarı TYRO paneli kullanır (posta ve takvim zaten sayfanın içinde).
  "plan",
]
