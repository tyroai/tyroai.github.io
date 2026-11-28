// ════════════════════════════════════════════════════════════════════════════
// ErrorBoundary — render hatasında beyaz ekran yerine anlaşılır bir kart
// ────────────────────────────────────────────────────────────────────────────
// React'te yakalanmayan bir render hatası TÜM ağacı söküyor: kullanıcı bomboş
// bir sayfayla kalıyor ve ne olduğunu, ne yapacağını bilmiyor. İki katmanda
// kullanılıyor:
//   • main.tsx  → variant="root": son savunma hattı, tam ekran kart
//   • App.tsx   → variant="page", key={activePage}: yalnızca içerik alanı
//     düşüyor, kenar çubuğu ve üst çubuk ayakta kalıyor; başka sayfaya geçmek
//     sınırı sıfırlıyor (key değişince yeniden kuruluyor).
//
// İki durum ayrı ele alınıyor:
//   1) Parça yükleme hatası — yeni yayın eski hash'li parçaları sildi, bu
//      sekme hâlâ eski index'i çalıştırıyor. Bu bir "hata" değil, sürüm
//      farkı; tek çözüm yenilemek. "Tekrar dene" sunmuyoruz: React lazy()
//      reddedilmiş import'u önbellekliyor, yeniden denemek aynı hatayı verir.
//   2) Diğer her şey — "Tekrar dene" (sınırı sıfırla) + "Sayfayı yenile" ve
//      destek için katlanır "Teknik ayrıntı".
//
// Sınıf bileşeni zorunlu: hata sınırının hook karşılığı yok.
// ════════════════════════════════════════════════════════════════════════════

import { Component, type ErrorInfo, type ReactNode } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import {
  Alert02Icon, ArrowDown01Icon, RefreshIcon, Rocket01Icon, SecurityCheckIcon,
} from '@hugeicons/core-free-icons'

const BRAND_STRIP = 'linear-gradient(90deg, #1e467a 0%, #3b82f6 100%)'
const BRAND_FILL = 'linear-gradient(135deg, #1e467a, #1d4ed8)'

// Chrome / Safari / Firefox / webpack-tarzı ifadeler — tarayıcıya göre değişiyor
const CHUNK_ERROR_RE =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError|Loading chunk .* failed/i

type Props = {
  children: ReactNode
  /** root → tam ekran (uygulama kabuğu da düştü); page → içerik alanında kart */
  variant?: 'root' | 'page'
}

type State = {
  error: Error | null
}

function toError(value: unknown): Error {
  if (value instanceof Error) return value
  return new Error(typeof value === 'string' ? value : 'Bilinmeyen hata')
}

function isChunkLoadError(error: Error): boolean {
  return CHUNK_ERROR_RE.test(`${error.name}: ${error.message}`)
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: unknown): State {
    return { error: toError(error) }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('[ErrorBoundary] Yakalanan render hatası:', error, info.componentStack)
  }

  private reset = () => {
    this.setState({ error: null })
  }

  private reload = () => {
    window.location.reload()
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const chunk = isChunkLoadError(error)
    const root = this.props.variant === 'root'

    return (
      <div
        className={root
          ? 'grid min-h-dvh place-items-center bg-page px-4 py-10'
          : 'grid place-items-center py-8 sm:py-12'}
      >
        <section
          role="alert"
          aria-labelledby="error-boundary-title"
          aria-describedby="error-boundary-desc"
          className="relative w-full max-w-[28rem] overflow-hidden rounded-2xl border border-border bg-card shadow-[0_2px_6px_-2px_rgba(15,23,42,0.08),0_24px_60px_-15px_rgba(15,23,42,0.35)]"
        >
          <div aria-hidden="true" className="h-[3px]" style={{ background: BRAND_STRIP }} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-24 h-52 w-52 rounded-full opacity-[0.09]"
            style={{ background: `radial-gradient(circle, ${chunk ? '#3b82f6' : '#f43f5e'} 0%, transparent 70%)` }}
          />

          <div className="relative flex flex-col items-center px-6 pb-5 pt-7 text-center">
            {chunk ? (
              <span
                className="grid h-12 w-12 place-items-center rounded-2xl text-white shadow-[0_8px_20px_-8px_rgba(30,70,122,0.7)] ring-1 ring-white/20"
                style={{ background: BRAND_FILL }}
              >
                <HugeiconsIcon icon={Rocket01Icon} size={22} strokeWidth={1.9} />
              </span>
            ) : (
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
                <HugeiconsIcon icon={Alert02Icon} size={22} strokeWidth={1.9} />
              </span>
            )}

            <h2 id="error-boundary-title" className="mt-4 text-[16px] font-bold leading-tight text-foreground">
              {chunk ? 'Uygulamanın yeni sürümü yayınlandı' : 'Beklenmeyen bir hata oluştu'}
            </h2>
            <p id="error-boundary-desc" className="mt-1.5 max-w-[22rem] text-[12.5px] leading-relaxed text-muted-foreground">
              {chunk
                ? 'Bu bölüm yeni sürümle değişti. Devam etmek için sayfayı yenileyin.'
                : root
                  ? 'Uygulama bu ekranı gösterirken bir sorunla karşılaştı. Tekrar deneyebilir ya da sayfayı yenileyebilirsiniz.'
                  : 'Bu sayfa gösterilirken bir sorun oluştu. Tekrar deneyebilir, sayfayı yenileyebilir ya da menüden başka bir sayfaya geçebilirsiniz.'}
            </p>
            {/* Sola hizalı: dar ekranda satır kırılınca ikon metnin yanında kalsın */}
            <p className="mt-3 inline-flex max-w-[22rem] items-start gap-1.5 text-left text-[11px] font-medium leading-snug text-foreground/70">
              <HugeiconsIcon icon={SecurityCheckIcon} size={14} strokeWidth={1.9} className="mt-px shrink-0 text-emerald-600" />
              <span>Tahmin Listesi&apos;ndeki çalışmalarınız tarayıcıda saklı, kaybolmaz.</span>
            </p>
          </div>

          {!chunk && (
            // Destek ekibine iletilecek bilgi — varsayılan kapalı, kullanıcıyı
            // yığın izi ile korkutmuyoruz
            <details className="group relative mx-6 mb-5 overflow-hidden rounded-xl border border-border/60 bg-muted/20 text-left">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
                Teknik ayrıntı
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={14}
                  strokeWidth={2}
                  className="shrink-0 transition-transform duration-200 group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-border/60 px-3 py-2.5">
                <p className="break-words text-[12px] font-semibold text-foreground">
                  {error.name}: {error.message}
                </p>
                {error.stack && (
                  <pre className="mt-2 max-h-40 overflow-auto whitespace-pre rounded-lg bg-card p-2 font-mono text-[11px] leading-relaxed text-foreground/70 ring-1 ring-border/60">
                    {error.stack}
                  </pre>
                )}
              </div>
            </details>
          )}

          <div className="relative flex items-center gap-2 border-t border-border/60 bg-muted/20 px-6 py-3 sm:justify-end">
            {!chunk && (
              <button
                type="button"
                onClick={this.reset}
                className="flex-1 rounded-lg border border-border bg-card px-3.5 py-2 text-[12px] font-semibold text-foreground/80 transition-colors hover:bg-muted/40 hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/35 sm:flex-none"
              >
                Tekrar dene
              </button>
            )}
            <button
              type="button"
              onClick={this.reload}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-[12px] font-bold text-white shadow-[0_6px_16px_-6px_rgba(30,70,122,0.6)] transition-[filter,box-shadow] hover:brightness-110 hover:shadow-[0_8px_20px_-6px_rgba(30,70,122,0.7)] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:flex-none"
              style={{ background: BRAND_FILL }}
            >
              <HugeiconsIcon icon={RefreshIcon} size={14} strokeWidth={2.2} />
              Sayfayı yenile
            </button>
          </div>
        </section>
      </div>
    )
  }
}
