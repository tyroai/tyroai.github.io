import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Folder01Icon from "@hugeicons/core-free-icons/Folder01Icon"
import Mail01Icon from "@hugeicons/core-free-icons/Mail01Icon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"
import { promptKeyForAgent } from "@/data/prompts"
// Katlama tek kaynaktan: Sabit Giderler'in aramasıyla aynı kural olsun diye.
// `toLocaleLowerCase("tr")` + ı→i, 1:1 uzunluk korur.
import { foldTr } from "@/freight/components/fixed-costs/columns"
import { trSort } from "@/freight/lib/format"

/**
 * "/" ile açılan referans seçicinin sekmeleri.
 *
 * Sekme kümesi ASİSTANA göredir ve kümeyi `promptKeyForAgent` belirler —
 * hazır önerilerdeki eşleşmenin aynısı, yani ADLA (katalog GUID'i ortamlar
 * arasında değişiyor). TYRO Office'e gemi listesi, TYRO Trader'a gelen kutusu
 * göstermek ikisini de yabancı bir yüzeye çevirirdi.
 *
 * `group` alanı sekmenin verisini kimin sağladığını söyler: `office` Graph
 * hook'ları (zaten sıcak önbellekler), `trader` freight aynası (ağ yok ama
 * modül ağır, o yüzden tembel yüklenir).
 */
export const REFERENCE_TABS = [
  { id: "meetings", group: "office", icon: Calendar03Icon, labelKey: "ref.tab.meetings", scopeKey: "ref.scope.meetings" },
  { id: "people", group: "office", icon: UserGroupIcon, labelKey: "ref.tab.people", scopeKey: "ref.scope.people" },
  { id: "mail", group: "office", icon: Mail01Icon, labelKey: "ref.tab.mail", scopeKey: "ref.scope.mail" },
  { id: "onedrive", group: "office", icon: File01Icon, labelKey: "ref.tab.onedrive", scopeKey: "ref.scope.onedrive" },
  { id: "sharepoint", group: "office", icon: Folder01Icon, labelKey: "ref.tab.sharepoint", scopeKey: "ref.scope.sharepoint" },
  { id: "vessels", group: "trader", icon: CargoShipIcon, labelKey: "ref.tab.vessels", scopeKey: "ref.scope.freight" },
  { id: "projects", group: "trader", icon: ClipboardIcon, labelKey: "ref.tab.projects", scopeKey: "ref.scope.freight" },
  { id: "segments", group: "trader", icon: ChartLineData01Icon, labelKey: "ref.tab.segments", scopeKey: "ref.scope.freight" },
  { id: "ports", group: "trader", icon: CompassIcon, labelKey: "ref.tab.ports", scopeKey: "ref.scope.freight" },
  { id: "parties", group: "trader", icon: UserGroupIcon, labelKey: "ref.tab.parties", scopeKey: "ref.scope.freight" },
  { id: "accounts", group: "trader", icon: Coins02Icon, labelKey: "ref.tab.accounts", scopeKey: "ref.scope.accounts" },
]

const BY_GROUP = {
  office: REFERENCE_TABS.filter((x) => x.group === "office"),
  trader: REFERENCE_TABS.filter((x) => x.group === "trader"),
}

/**
 * Asistanın sekmeleri.
 *
 * Genel asistan İKİ kümeyi birden görür: ona hem "toplantımı özetle" hem
 * "şu geminin durumu ne" diye soruluyor ve birini saklamak, kullanıcının
 * elindeki veriyi göremediği anlamına gelirdi. Şerit yatay kaydırılabilir,
 * yani on sekme dar alanda da erişilebilir.
 */
export function tabsForAgent(agentName) {
  const key = promptKeyForAgent(agentName)
  if (key === "office") return BY_GROUP.office
  if (key === "trader") return BY_GROUP.trader
  return [...BY_GROUP.office, ...BY_GROUP.trader]
}

/** Render maliyeti sınırı: kullanıcı yazarak daraltır, 400 satır çizmeyiz. */
const MAX_ROWS = 50

/**
 * Sorguya göre süzme ve sıralama.
 *
 * Satırlar `search` alanını KATLANMIŞ olarak taşır (liste kurulurken bir kez),
 * çünkü katlamayı tuş başına yapmak 850 projelik listede yazmayı takılmalı
 * hâle getiriyordu. Sıralama: tam eşleşme → baştan eşleşme → içerik; eşitlikte
 * Türkçe harf sırası.
 */
export function filterRows(rows, query) {
  const q = foldTr(query.trim())
  if (!q) return { rows: rows.slice(0, MAX_ROWS), total: rows.length }
  const hits = []
  for (const row of rows) {
    const at = row.search.indexOf(q)
    if (at < 0) continue
    hits.push({ row, rank: row.search === q ? 0 : at === 0 ? 1 : 2, at })
  }
  hits.sort((a, b) => a.rank - b.rank || a.at - b.at || trSort(a.row.title, b.row.title))
  return { rows: hits.slice(0, MAX_ROWS).map((h) => h.row), total: hits.length }
}

export { foldTr }

/** Satırın aranabilir metni — parçalar katlanmış tek dizede birleşir. */
export function searchKey(...parts) {
  return foldTr(parts.filter(Boolean).join(" "))
}

/** Ad → baş harfler; kişi satırlarında fotoğraf yerine bu çizilir. */
export function initialsOf(name) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toLocaleUpperCase("tr")
}
