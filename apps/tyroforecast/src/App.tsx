import { lazy, Suspense, useEffect, useRef, useState, type ReactElement } from 'react'
import { Login } from './components/Login'
import { TopNav } from './components/TopNav'
import { Sidebar } from './components/Sidebar'
import { ExecutiveKpiCards } from './components/dashboard/ExecutiveKpiCards'
import { ExecutiveSummaryHero } from './components/dashboard/ExecutiveSummaryHero'
import { ForecastMiniChart } from './components/dashboard/ForecastMiniChart'
import { TopBreakdownCard } from './components/dashboard/TopBreakdownCard'
import { TopDetailDrawer, type TopDetailData } from './components/dashboard/TopDetailDrawer'
import { SeasonalActivityStrip } from './components/dashboard/SeasonalActivityStrip'
import { EmptyDashboard } from './components/dashboard/EmptyDashboard'
import { CrownIcon, Crown02Icon, Crown03Icon } from '@hugeicons/core-free-icons'
import { Toaster } from './components/Toast'
import { ErrorBoundary } from './components/ErrorBoundary'
import { UpdatePrompt } from './components/UpdatePrompt'
import { notifyPageNavigation } from './lib/updateCheck'
import { SessionExpiredBanner } from './components/SessionExpiredBanner'
import { MobileNav } from './components/MobileNav'
import { sessionRestored, watchSession } from './lib/sessionHealth'
import { probeSession } from './lib/forecast/dataverseService.js'
import { useLogoTheme } from './lib/forecast/logoTheme'

// ── Sayfalar TEMBEL yükleniyor ────────────────────────────────────────────
// Hepsi statik import'ken tek bir paket oluşuyordu (~1 MB) ve Anasayfa'yı
// görmek için Satış Tahmini'nin tahmin motoru, Tahmin Listesi'nin plan/export
// katmanı ve Fiyat Yönetimi'nin Dataverse yazma katmanı da ayrıştırılıp
// çalıştırılıyordu. Üstelik sessiz SSO tam sayfa yönlendirme yaptığı için bu
// maliyet açılışta İKİ KEZ ödeniyor (git-gel). Artık her sayfa ilk açılışında
// kendi parçasını çekiyor; açılış paketi yalnızca kabuk + Anasayfa.
const SalesForecastPageRaw = lazy(() =>
  import('./components/SalesForecastPage.jsx').then((m) => ({ default: m.SalesForecastPage })))
const TahminListesiPage = lazy(() =>
  import('./components/TahminListesiPage').then((m) => ({ default: m.TahminListesiPage })))
const PricingPage = lazy(() =>
  import('./components/PricingPage').then((m) => ({ default: m.PricingPage })))
const ExchangeRatesPage = lazy(() =>
  import('./components/ExchangeRatesPage').then((m) => ({ default: m.ExchangeRatesPage })))
const BudgetPage = lazy(() =>
  import('./components/BudgetPage').then((m) => ({ default: m.BudgetPage })))
const SettingsPage = lazy(() =>
  import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage })))

// .jsx component — TS prop tipini çıkaramıyor; onNavigate için tiplenmiş alias
const SalesForecastPage = SalesForecastPageRaw as unknown as (props: { onNavigate?: (k: string) => void }) => ReactElement
import { useMsal } from './lib/forecast/msalContext.jsx'
import { useHomeSnapshot } from './lib/forecast/homeSnapshot.js'

type PageKey = 'home' | 'forecast' | 'plan' | 'pricing' | 'fx' | 'budget' | 'settings'
const PAGE_KEYS: PageKey[] = ['home', 'forecast', 'plan', 'pricing', 'fx', 'budget', 'settings']

// Aktif sayfa sekme oturumunda saklanır: "Yeni sürüm → Yenile" ve "Oturum
// doldu → Yeniden giriş" sonrası kullanıcı kaldığı sayfaya döner.
const PAGE_STORE_KEY = 'tyroforecast_active_page'
const SIDEBAR_KEY = 'tyroforecast_sidebar_open_v2'
function readStoredPage(): PageKey {
  try {
    const v = sessionStorage.getItem(PAGE_STORE_KEY) as PageKey | null
    return v && PAGE_KEYS.includes(v) ? v : 'home'
  } catch { return 'home' }
}

function App() {
  const { ready, account } = useMsal()
  const [activePage, setActivePage] = useState<PageKey>(readStoredPage)
  // Kenar çubuğu açık/ikon şeridi (tyroAI gibi varsayılan açık), tercih kalıcı.
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try { return localStorage.getItem(SIDEBAR_KEY) !== 'false' } catch { return true }
  })
  const toggleSidebar = () => setSidebarOpen((v) => {
    try { localStorage.setItem(SIDEBAR_KEY, String(!v)) } catch { /* gizli sekme */ }
    return !v
  })

  const [navOpen, setNavOpen] = useState(false)

  // %10 vurgu rengi logo temasını izler (index.css :root[data-accent])
  const logoTheme = useLogoTheme()
  useEffect(() => { document.documentElement.dataset.accent = logoTheme }, [logoTheme])

  useEffect(() => {
    try { sessionStorage.setItem(PAGE_STORE_KEY, activePage) } catch { /* gizli sekme */ }
  }, [activePage])

  // Sayfa değişince odak yeni sayfanın başlığına (TopNav h1, tabIndex -1):
  // ekran okuyucu sayfanın adını duyurur, Tab içerikten devam eder (WCAG 2.4.3).
  // İlk açılışta değil — kullanıcıyı açılışta bir yere çekmiyoruz.
  const firstPageRef = useRef(true)
  useEffect(() => {
    if (firstPageRef.current) { firstPageRef.current = false; return }
    document.getElementById('page-title')?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [activePage])

  // Oturum sağlığı: hesap varken uzun aradan dönüşte yoklanır (lib/sessionHealth).
  // Hesap yeniden geldiyse (yeniden giriş) şerit kalkar.
  useEffect(() => {
    if (!account) return
    sessionRestored()
    return watchSession(probeSession)
  }, [account])

  // Yeni sürüm istemi sayfa geçişinde soruluyor (lib/updateCheck.ts). Hangi
  // yoldan gelirse gelsin (kenar çubuğu, üst arama, sayfa içi bağlantı) tek
  // noktadan yakalamak için aktif sayfanın kendisini izliyoruz. Erken
  // return'lerden ÖNCE: hook sırası her render'da aynı kalmalı.
  useEffect(() => {
    notifyPageNavigation(activePage)
  }, [activePage])

  // MSAL still bootstrapping — show a thin loader to avoid auth flicker
  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center bg-page" role="status">
        <div className="text-sm text-muted-foreground">Yükleniyor…</div>
      </div>
    )
  }

  // Not logged in → show login page
  if (!account) {
    return <Login />
  }

  // ── Kabuk: tyroAI "inset" düzeni ─────────────────────────────────────────
  // Açık gri zemin (kenar çubuğu ile aynı), solda düz menü, sağda kenarlardan
  // 8px içeride yuvarlak beyaz panel. Sayfa belge düzeyinde kayar (tablolardaki
  // yapışkan başlıklar ve window.scrollTo bozulmasın); üst çubuk panelin içinde
  // yapışkan. Menü genişliği yalnız düğmeyle değişir (seyrek) — 200ms.
  const railW = sidebarOpen ? 'lg:w-[240px]' : 'lg:w-[64px]'
  const mainMl = sidebarOpen ? 'lg:ml-[240px]' : 'lg:ml-[64px]'

  return (
    <div className="min-h-dvh overflow-x-clip bg-sidebar">
      {/* Klavye kullanıcısı menüyü atlayıp doğrudan içeriğe geçebilsin (WCAG 2.4.1) */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[10000] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2.5 focus:text-[13px] focus:font-semibold focus:text-primary focus:shadow-pop"
      >
        İçeriğe geç
      </a>

      <aside className={`fixed inset-y-0 left-0 z-30 hidden px-2 pb-2 pt-2 transition-[width] duration-200 ease-linear lg:block ${railW}`}>
        <Sidebar
          activePage={activePage}
          onPageChange={(k) => setActivePage(k as PageKey)}
          collapsed={!sidebarOpen}
        />
      </aside>

      {/* Telefon/tablet menü çekmecesi */}
      <MobileNav
        open={navOpen}
        onClose={() => setNavOpen(false)}
        activePage={activePage}
        onPageChange={(k) => setActivePage(k as PageKey)}
      />

      <div className={`transition-[margin] duration-200 ease-linear lg:py-2 lg:pr-2 ${mainMl}`}>
        <div className="flex min-h-dvh flex-col bg-background lg:min-h-[calc(100dvh-16px)] lg:rounded-xl lg:shadow-[0_0_0_1px_rgba(15,23,42,0.06),0_1px_3px_rgba(15,23,42,0.06)]">
          <TopNav
            activePage={activePage}
            onNavigate={(k) => setActivePage(k as PageKey)}
            onOpenMenu={() => setNavOpen(true)}
            onToggleSidebar={toggleSidebar}
            sidebarOpen={sidebarOpen}
          />
          {/* Oturum doldu şeridi — her sayfada, üst çubuğun hemen altında */}
          <SessionExpiredBanner />

          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[96rem] flex-1 px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-4 outline-none sm:px-5 sm:pt-5 lg:px-6 lg:pt-6">
            {/* Hata sınırı yalnızca içerik alanını kapsıyor; Suspense içeride. */}
            <ErrorBoundary key={activePage} variant="page">
              {activePage === 'home' && (
                <DashboardHome onGoToForecast={() => setActivePage('forecast')} />
              )}
              {activePage !== 'home' && (
                <Suspense fallback={<PageSkeleton />}>
                  {activePage === 'forecast' && <SalesForecastPage onNavigate={(k: string) => setActivePage(k as PageKey)} />}
                  {activePage === 'plan' && <TahminListesiPage />}
                  {activePage === 'pricing' && <PricingPage />}
                  {activePage === 'fx' && <ExchangeRatesPage />}
                  {activePage === 'budget' && <BudgetPage />}
                  {activePage === 'settings' && <SettingsPage />}
                </Suspense>
              )}
            </ErrorBoundary>
          </main>
        </div>
      </div>

      {/* Tek toast konteyneri — sağ altta sabit. ERP'ye yazan işlemlerden sonra
          kullanıcı sonucu görmek için yukarı scroll etmek zorunda kalmasın. */}
      <Toaster />

      {/* "Yeni sürüm yayında" kutusu — ne zaman açılacağına updateCheck karar
          veriyor; Toaster ile çakışmasın diye konumu kendi içinde ayarlı. */}
      <UpdatePrompt />
    </div>
  )
}

// Sayfa parçası indirilirken gösterilen iskelet — boş ekran yerine yapıyı
// önden çizip algılanan bekleme süresini kısaltıyor.
function PageSkeleton() {
  return (
    <div className="space-y-4 md:space-y-5" aria-busy="true" aria-live="polite">
      <div className="h-[104px] animate-pulse rounded-xl bg-black/[0.035]" />
      <div className="space-y-2.5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-11 animate-pulse rounded-lg bg-black/[0.03]"
            style={{ animationDelay: `${i * 70}ms` }}
          />
        ))}
      </div>
      <span className="sr-only">Sayfa yükleniyor…</span>
    </div>
  )
}

function DashboardHome({ onGoToForecast }: { onGoToForecast: () => void }) {
  const snapshot = useHomeSnapshot()
  const [detailDrawer, setDetailDrawer] = useState<TopDetailData | null>(null)

  // Snapshot yok → boş durum + Satış Tahmini CTA
  if (!snapshot) {
    return <EmptyDashboard onGoToForecast={onGoToForecast} />
  }

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Row 1 — 4 üst KPI */}
      <ExecutiveKpiCards snapshot={snapshot} />

      {/* Row 2 — Executive Summary hero (2/3) + Forecast Mini Chart (1/3) */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-3 lg:gap-5">
        <div className="lg:col-span-2">
          <ExecutiveSummaryHero snapshot={snapshot} />
        </div>
        <ForecastMiniChart snapshot={snapshot} />
      </div>

      {/* Row 3 — 3 top breakdown kartı (taç ikonları, 3 farklı varyant + renk) */}
      {(() => {
        const topCustomers = snapshot.topCustomers.slice(0, 3)
        const topProducts = snapshot.topProducts.slice(0, 3)
        const topCompanies = snapshot.topCompanies.slice(0, 3)
        // Tam listeler — yoksa top listeye düş (eski snapshot)
        const allCustomers = (snapshot.allCustomers && snapshot.allCustomers.length ? snapshot.allCustomers : topCustomers) as TopDetailData['items']
        const allProducts = (snapshot.allProducts && snapshot.allProducts.length ? snapshot.allProducts : topProducts) as TopDetailData['items']
        const allCompanies = (snapshot.allCompanies && snapshot.allCompanies.length ? snapshot.allCompanies : topCompanies) as TopDetailData['items']
        return (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            <TopBreakdownCard
              icon={CrownIcon}
              accent="#8b5cf6"
              title="Top Müşteriler"
              subtitle={`${topCustomers.length} müşteri · hacim sırasına göre`}
              items={topCustomers}
              entityLabel="müşteri"
              fullCount={allCustomers.length}
              onOpen={() => setDetailDrawer({
                title: 'Tüm Müşteriler', subtitle: 'Hacim sırasına göre',
                icon: CrownIcon, accent: '#8b5cf6', entityLabel: 'müşteri', items: allCustomers,
              })}
            />
            <TopBreakdownCard
              icon={Crown02Icon}
              accent="#f07a23"
              title="Top Ürünler"
              subtitle={`${topProducts.length} ürün · toplam paydan`}
              items={topProducts}
              entityLabel="ürün"
              fullCount={allProducts.length}
              onOpen={() => setDetailDrawer({
                title: 'Tüm Ürünler', subtitle: 'Toplam paydan · hacim sırasına göre',
                icon: Crown02Icon, accent: '#f07a23', entityLabel: 'ürün', items: allProducts,
              })}
            />
            <TopBreakdownCard
              icon={Crown03Icon}
              accent="#1e467a"
              title="Top Şirketler"
              subtitle={`${topCompanies.length} grup · origin payı`}
              items={topCompanies}
              entityLabel="şirket"
              fullCount={allCompanies.length}
              onOpen={() => setDetailDrawer({
                title: 'Tüm Şirketler', subtitle: 'Origin payı · hacim sırasına göre',
                icon: Crown03Icon, accent: '#1e467a', entityLabel: 'şirket', items: allCompanies,
              })}
            />
          </div>
        )
      })()}

      {/* Row 4 — Mevsim Profili + Aktivite Gauge */}
      <SeasonalActivityStrip snapshot={snapshot} />

      {/* Top kart detay drawer */}
      {detailDrawer && (
        <TopDetailDrawer data={detailDrawer} onClose={() => setDetailDrawer(null)} />
      )}
    </div>
  )
}

export default App
