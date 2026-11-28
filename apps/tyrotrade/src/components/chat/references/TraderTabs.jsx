import { forwardRef, useMemo, useSyncExternalStore } from "react"
import { Link } from "react-router-dom"
import { useLocale } from "@/hooks/useLocale"
import { freightReferenceData } from "@/freight/lib/references/freightReferenceData"
import { PROJECT_CACHE_SETS } from "@/freight/hooks/useRealProjects"
import { extractAvailableOptions } from "@/freight/lib/filters/projectFilters"
import { CACHE_UPDATED_EVENT, cacheFingerprint, readCache } from "@/freight/lib/storage/entityCache"
import { ENTITY_SETS } from "@/freight/lib/dataverse/refreshAll"
import { EXPENSE_ACCOUNTS, EXPENSE_CATEGORIES } from "@/freight/data/expenseAccounts"
import { categoryLabel } from "@/freight/data/expenseCategoryLabels"
import { REPORT_COMPANIES } from "@/freight/lib/dataverse/fixedCosts"
import { ReferenceList } from "./ReferenceList"
import { filterRows, searchKey } from "./referenceSources"
import CargoShipIcon from "@hugeicons/core-free-icons/CargoShipIcon"
import ChartLineData01Icon from "@hugeicons/core-free-icons/ChartLineData01Icon"
import ClipboardIcon from "@hugeicons/core-free-icons/ClipboardIcon"
import Coins02Icon from "@hugeicons/core-free-icons/Coins02Icon"
import CompassIcon from "@hugeicons/core-free-icons/CompassIcon"
import UserGroupIcon from "@hugeicons/core-free-icons/UserGroupIcon"

/**
 * Ticaret sekmeleri — freight aynasından gelen referanslar.
 *
 * Altı sekme TEK bileşende: hepsi aynı `useRealProjects()` çıktısından
 * türüyor ve sekme değiştirmek yeniden türetme yaptırmamalı. `composeProjects`
 * bedava değil (liman koordinatları ~1400 satır, koridorlar, kurlar) ve
 * memo'su hook örneği başına; ayrı ayrı mount edilen altı bileşen aynı işi
 * altı kez yapardı.
 *
 * Bu dosya TEMBEL yüklenir (bkz. ReferencePicker): statik import edilseydi
 * `composeProjects` zinciri giriş paketine binerdi ve uygulamayı açan herkes
 * indirirdi — sohbete hiç girmese bile.
 *
 * Listeler üst filtre barının kullandığı `extractAvailableOptions`'ın ta
 * kendisinden geliyor. İkinci bir türetme yazmak, sayfada görünen listeyle
 * sohbetteki listenin sessizce ayrışması demekti.
 */

/**
 * Önbellek sürümü — `useSyncExternalStore` için dış kaynak aboneliği.
 *
 * Parmak izlerinin birleşimi bir "sürüm" gibi davranıyor: aynı kaldığı
 * sürece liste yeniden türetilmiyor, değiştiğinde React yeniden çiziyor.
 */
function cacheVersion() {
  return [PROJECT_CACHE_SETS.projects, PROJECT_CACHE_SETS.ship, PROJECT_CACHE_SETS.lines, PROJECT_CACHE_SETS.subProject]
    .map((set) => cacheFingerprint(set))
    .join("|")
}

function subscribeCache(fn) {
  window.addEventListener(CACHE_UPDATED_EVENT, fn)
  return () => window.removeEventListener(CACHE_UPDATED_EVENT, fn)
}

/**
 * Gemi adı → IMO.
 *
 * IMO yalnızca gemi master tablosunda var ve sefer planındaki ad kaskadı
 * türetilmiş adlar da üretebiliyor; eşleşme yoksa IMO HİÇ yazılmaz. Uydurma
 * bir IMO, referansı doğrulamak isteyen için en kötü hatadır.
 */
function imoByVessel() {
  const rows = readCache(ENTITY_SETS.vesselTable)?.value ?? []
  const map = new Map()
  for (const r of rows) {
    const name = String(r["mserp_vesselname"] ?? "").trim()
    const imo = String(r["mserp_imonumber"] ?? "").trim()
    if (!name || !imo) continue
    const key = name.toLocaleUpperCase("tr")
    const seen = map.get(key)
    // Aynı ad iki FARKLI IMO taşıyorsa hiçbiri yazılmaz. Denizcilikte ad
    // yeniden kullanılıyor; "son kazanan" bir eşleşme, referansı doğrulamak
    // isteyen kişiye yanlış gemiyi gösterirdi.
    if (seen === undefined) map.set(key, imo)
    else if (seen !== imo) map.set(key, null)
  }
  return map
}

/**
 * Seçenek listeleri MODÜL düzeyinde memolanır.
 *
 * `extractAvailableOptions` 850 projeyi baştan tarıyor ve panel her açılıp
 * kapandığında bileşen yeniden mount oluyor; parmak izi değişmediği sürece
 * aynı sonucu ikinci kez hesaplamanın anlamı yok. Anahtar önbelleğin kendi
 * parmak izi, yani Projeler sayfasından yenileme yapılır yapılmaz düşer.
 */
let optionsMemo = { key: "", value: null }

function optionsFor(projects) {
  const key = cacheVersion()
  if (optionsMemo.key === key && optionsMemo.value) return optionsMemo.value
  const value = extractAvailableOptions(projects)
  optionsMemo = { key, value }
  return value
}

function buildRows(tabId, projects, t) {
  const opts = optionsFor(projects)
  switch (tabId) {
    case "vessels": {
      const imo = imoByVessel()
      const voyages = new Map()
      for (const p of projects) {
        const v = p.vesselPlan?.vesselName?.trim()
        if (v) voyages.set(v, (voyages.get(v) ?? 0) + 1)
      }
      return opts.vessels.map((name) => {
        const code = imo.get(name.toLocaleUpperCase("tr")) ?? null
        return {
          id: `vessel-${name}`,
          icon: CargoShipIcon,
          title: name,
          meta: t("ref.count.voyages", { n: voyages.get(name) ?? 0 }),
          search: searchKey(name, code),
          token: code
            ? `${t("ref.token.vessel")} ${name} (IMO ${code})`
            : `${t("ref.token.vessel")} ${name}`,
        }
      })
    }
    case "projects": {
      // Proje numarasına göre indeks: her seçenek için diziyi baştan taramak
      // 850 projede yarım milyon dize karşılaştırması demekti.
      const byNo = new Map(projects.map((p) => [p.projectNo, p]))
      // Hazır `label` kullanılır ama hazır `sub` KULLANILMAZ: içeriği sabit
      // Türkçe ("Gemi: …") ve İngilizce arayüzde Türkçe etiket basardı.
      return opts.projects.map((o) => {
        const p = byNo.get(o.value)
        const vessel = p?.vesselPlan?.vesselName?.trim()
        const name = p?.projectName?.trim() ?? ""
        return {
          id: `project-${o.value}`,
          icon: ClipboardIcon,
          title: o.label,
          subtitle: vessel ? `${t("ref.sub.vessel")}: ${vessel}` : "",
          search: searchKey(...o.keywords),
          token:
            name && name.length <= 40
              ? `${t("ref.token.project")} ${o.value} — ${name}`
              : `${t("ref.token.project")} ${o.value}`,
        }
      })
    }
    case "segments": {
      const count = new Map()
      for (const p of projects) if (p.segment) count.set(p.segment, (count.get(p.segment) ?? 0) + 1)
      return opts.segments.map((s) => ({
        id: `segment-${s}`,
        icon: ChartLineData01Icon,
        title: s,
        meta: t("ref.count.projects", { n: count.get(s) ?? 0 }),
        search: searchKey(s),
        token: `${t("ref.token.segment")} ${s}`,
      }))
    }
    case "ports": {
      // Aynı liman hem yükleme hem tahliye tarafında geçebiliyor; rozet
      // olmadan iki özdeş satır görünürdü. ÜLKE YAZILMAZ: `lookupPort` yan
      // etkili (teşhis listesini kirletir) ve kayıttaki ülke tam İngilizce ad.
      const load = opts.loadingPorts.map((n) => ({ n, key: "loading" }))
      const disc = opts.dischargePorts.map((n) => ({ n, key: "discharge" }))
      return [...load, ...disc].map(({ n, key }) => ({
        id: `port-${key}-${n}`,
        icon: CompassIcon,
        title: n,
        badge: t(key === "loading" ? "ref.badge.loading" : "ref.badge.discharge"),
        search: searchKey(n),
        token: `${t(key === "loading" ? "ref.token.loadingPort" : "ref.token.dischargePort")} ${n}`,
      }))
    }
    case "parties": {
      const sup = opts.suppliers.map((n) => ({ n, key: "supplier" }))
      const buy = opts.buyers.map((n) => ({ n, key: "buyer" }))
      return [...sup, ...buy].map(({ n, key }) => ({
        id: `party-${key}-${n}`,
        icon: UserGroupIcon,
        title: n,
        badge: t(key === "supplier" ? "ref.badge.supplier" : "ref.badge.buyer"),
        search: searchKey(n),
        token: `${t(key === "supplier" ? "ref.token.supplier" : "ref.token.buyer")} ${n}`,
      }))
    }
    default:
      return []
  }
}

/**
 * Gider hesapları — projelerden DEĞİL, donmuş katalogdan.
 *
 * Sabit Giderler raporunun kapsamı kullanıcıya bırakılmıyor (25 şirket, 4
 * kategori, tanımlı maliyet merkezleri); referans listesi de o kapsamın ta
 * kendisi. Fiş SATIRLARI burada aranmaz: onlar aynada değil, dönem başına
 * saniyeler süren bir ağ turunun sonucu.
 */
function accountRows(t) {
  const accounts = EXPENSE_ACCOUNTS.map((a) => ({
    id: `acc-${a.account}`,
    icon: Coins02Icon,
    title: `${a.account} — ${a.name}`,
    badge: categoryLabel(a.category),
    // Arama HAM adı da bulur: ERP terimini bilen kullanıcı onu yazabilsin.
    search: searchKey(a.account, a.name, a.category, categoryLabel(a.category)),
    token: `${t("ref.token.account")} ${a.account} — ${a.name}`,
  }))
  const categories = EXPENSE_CATEGORIES.map((c) => ({
    id: `cat-${c}`,
    icon: Coins02Icon,
    title: categoryLabel(c),
    badge: t("ref.badge.category"),
    search: searchKey(c, categoryLabel(c)),
    // ⚠️ TOKEN HAM KALIR: bestecide yazan metin asistana gidiyor ve asistan
    // ERP'yi bu kategori adıyla sorguluyor. Görünen ad kullanıcı için,
    // token makine için.
    token: `${t("ref.token.category")} ${c}`,
  }))
  // Şirket satırı SADECE kodu yazar: adlar statik olarak elimizde yok,
  // çalışma zamanında Dataverse'ten çekiliyor ve burada bir istek yapmıyoruz.
  const companies = REPORT_COMPANIES.map((c) => ({
    id: `co-${c}`,
    icon: Coins02Icon,
    title: c.toLocaleUpperCase("tr"),
    badge: t("ref.badge.company"),
    search: searchKey(c),
    token: `${t("ref.token.company")} ${c.toLocaleUpperCase("tr")}`,
  }))
  return [...categories, ...companies, ...accounts]
}

export const TraderTab = forwardRef(function TraderTab({ tabId, query, onPick, compact, index, onIndexChange }, ref) {
  const { t } = useLocale()
  // Veri modül düzeyinde memolanmış: panel her kapanışta unmount olduğu için
  // kanca kullanmak "/" başına bir `composeProjects` turu demekti. Önbellek
  // güncellenince (Projeler sayfasındaki Yenile ya da FreightAutoRefresh)
  // parmak izi değişiyor ve panel açıkken bile liste kendiliğinden doluyor.
  const bump = useSyncExternalStore(subscribeCache, cacheVersion, cacheVersion)
  const { projects, isEmpty, fetchedAt } = useMemo(
    () => freightReferenceData(),
    // `bump` yalnızca önbellek olayında değişir; memo onun için var.
    [bump],
  )

  const rows = useMemo(
    () => (tabId === "accounts" ? accountRows(t) : buildRows(tabId, projects, t)),
    [tabId, projects, t],
  )
  const hits = useMemo(() => filterRows(rows, query), [rows, query])

  // Gemi planı olmadan gemi/liman/taraf listeleri boş kalır. "Gemi yok"
  // demek YANLIŞ olurdu: kayıt var, o entity henüz çekilmemiş.
  const needsShip = tabId === "vessels" || tabId === "ports" || tabId === "parties"
  const shipMissing = needsShip && !fetchedAt.ship
  // Damga satırların GERÇEK kaynağını gösterir: gemi/liman/taraf listeleri
  // gemi planı önbelleğinden geliyor ve proje tarihini basmak, üç gün eski
  // bir gemi listesini bugünkü gibi gösterirdi.
  const source = needsShip ? fetchedAt.ship : fetchedAt.projects
  const stamp = source ? new Date(source) : null

  if (tabId !== "accounts" && (isEmpty || shipMissing)) {
    return (
      <div className="px-4 py-6 text-center">
        <p className="text-[0.75rem] leading-snug text-muted-foreground">
          {isEmpty ? t("ref.freightEmpty") : t("ref.shipMissing")}
        </p>
        {/* Yenileme düğmesi BURADA YOK: elle yenileme Projeler sayfasının
            işidir (tek yerden, tam kontrolle). Sohbetten tetiklenen sessiz
            bir tam çekim, kullanıcının beklemediği bir maliyet olurdu. */}
        <Link
          to="/data"
          onMouseDown={(e) => e.preventDefault()}
          className="mt-2 inline-block text-[0.71875rem] font-medium text-brand-ink underline underline-offset-2"
        >
          {t("ref.freightEmptyLink")}
        </Link>
      </div>
    )
  }

  return (
    <ReferenceList
      ref={ref}
      status="ready"
      rows={hits.rows}
      total={hits.total}
      query={query}
      onPick={onPick}
      emptyKey="ref.empty.freight"
      listId="ref-list"
      compact={compact}
      index={index}
      onIndexChange={onIndexChange}
      footer={
        tabId === "accounts" ? null : (
          <p className="border-t border-border/60 px-3 py-1.5 text-[0.65625rem] text-muted-foreground">
            {stamp
              ? t("ref.mirrorStamp", {
                  date: `${String(stamp.getDate()).padStart(2, "0")}.${String(stamp.getMonth() + 1).padStart(2, "0")}.${stamp.getFullYear()}`,
                })
              : ""}
          </p>
        )
      }
    />
  )
})

export default TraderTab
