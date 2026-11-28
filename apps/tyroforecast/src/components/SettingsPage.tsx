// ════════════════════════════════════════════════════════════════════════════
// SettingsPage — Uygulama künyesi + localStorage yönetimi + tercihler + hesap
// ────────────────────────────────────────────────────────────────────────────
// 4 bölüm:
//   1. Uygulama Künyesi — sürüm, ortam, URL, hesap, tarayıcı, locale
//   2. Yerel Depolama   — localStorage entry'leri tablo + boyut + sil/temizle
//   3. Tercihler        — default forecast horizon/metric, reset
//   4. Hesap            — MSAL kullanıcı bilgisi + logout
// ════════════════════════════════════════════════════════════════════════════

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ConfirmDialog } from './ConfirmDialog'
import { useConfirm } from '../lib/useConfirm'
import { RotateCw, Trash2, LogOut } from 'lucide-react'
import { Group, Row, Button, Badge, Segmented, Select, TH } from './ui'
import { useMsal } from '../lib/forecast/msalContext.jsx'
import { getFcstCacheStats, clearFcstCache } from '../lib/forecast/fcstCache.js'
import { readHistoryBaseline, writeHistoryBaseline } from '../lib/forecast/prefs.js'
import { useLogoTheme, writeLogoTheme } from '../lib/forecast/logoTheme'
import type { LogoThemeId } from './logoColors'
import { TyroLockup } from './TyroLogo'

const APP_VERSION = '1.0.0'

// Bilinen key prefix'leri için human-friendly metadata
type KeyMeta = {
  category: 'forecast' | 'snapshot' | 'filter' | 'directory' | 'other'
  label: string
  description: string
}

function classifyKey(key: string): KeyMeta {
  if (key.startsWith('tyroforecast_fcst_v')) {
    const sig = key.split('_').slice(4).join('_') || '?'
    return {
      category: 'forecast',
      label: 'Tahmin sonuç cache',
      description: sig.length > 50 ? `${sig.slice(0, 50)}…` : sig,
    }
  }
  if (key.startsWith('tyroforecast_home_snapshot')) {
    return { category: 'snapshot', label: 'Anasayfa snapshot', description: 'Son hesaplama özeti' }
  }
  if (key.startsWith('tyroforecast_filter_state')) {
    return { category: 'filter', label: 'Filtre tercihi', description: 'Son seçilen Trader / Horizon / Metrik' }
  }
  if (key.startsWith('tyroforecast_traders')) {
    return { category: 'directory', label: 'Trader dizini', description: 'Trader katalog cache' }
  }
  if (key.startsWith('tyroforecast_sso_')) {
    return { category: 'other', label: 'Sessiz SSO durumu', description: 'Çıkış işareti / oturum bulunamadı damgası' }
  }
  if (key.startsWith('msal.') || key.includes('msal')) {
    return { category: 'other', label: 'MSAL oturum', description: 'Microsoft kimlik doğrulama' }
  }
  return { category: 'other', label: key.slice(0, 40), description: 'Tanımlanmamış girdi' }
}

const CATEGORY_TONE: Record<KeyMeta['category'], 'blue' | 'orange' | 'violet' | 'green' | 'neutral'> = {
  forecast: 'blue',
  snapshot: 'orange',
  filter: 'violet',
  directory: 'green',
  other: 'neutral',
}

type Entry = {
  key: string
  bytes: number
  meta: KeyMeta
}

function listAllEntries(): Entry[] {
  const out: Entry[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (!key) continue
      const val = localStorage.getItem(key) || ''
      // UTF-16 yaklaşık 2 byte/char
      const bytes = (key.length + val.length) * 2
      out.push({ key, bytes, meta: classifyKey(key) })
    }
  } catch { /* SSR or disabled */ }
  out.sort((a, b) => b.bytes - a.bytes)
  return out
}

function fmtBytes(b: number): string {
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  return `${(b / 1024 / 1024).toFixed(2)} MB`
}

// ────────────────────────────────────────────────────────────────────────────
// Top-level component
// ────────────────────────────────────────────────────────────────────────────

export function SettingsPage() {
  const [refreshTick, setRefreshTick] = useState(0)
  const refresh = useCallback(() => setRefreshTick((n) => n + 1), [])

  return (
    // macOS Sistem Ayarları gibi: ortalanmış tek sütun, gruplu listeler
    <div className="mx-auto max-w-3xl space-y-7">
      <AppInfoCard />
      <ThemeCard onRefresh={refresh} />
      <LocalStorageCard refreshTick={refreshTick} onRefresh={refresh} />
      <PreferencesCard onRefresh={refresh} />
      <AccountCard />
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// 1. Uygulama Künyesi
// ────────────────────────────────────────────────────────────────────────────

function AppInfoCard() {
  const { account } = useMsal()

  const info = useMemo(() => {
    const ua = navigator.userAgent
    // Tarayıcı + OS hafif parse
    let browser = 'Bilinmiyor'
    if (/Edg\//.test(ua)) browser = 'Edge'
    else if (/Chrome\//.test(ua)) browser = 'Chrome'
    else if (/Firefox\//.test(ua)) browser = 'Firefox'
    else if (/Safari\//.test(ua)) browser = 'Safari'
    const verMatch = ua.match(/(?:Edg|Chrome|Firefox|Safari)\/(\d+)/)
    if (verMatch) browser += ' ' + verMatch[1]
    let os = 'Bilinmiyor'
    if (/Windows/.test(ua)) os = 'Windows'
    else if (/Mac OS/.test(ua)) os = 'macOS'
    else if (/Linux/.test(ua)) os = 'Linux'
    else if (/Android/.test(ua)) os = 'Android'
    else if (/iPhone|iPad/.test(ua)) os = 'iOS'

    return {
      browser,
      os,
      url: window.location.origin + window.location.pathname,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || '—',
      locale: navigator.language || '—',
    }
  }, [])

  const rows: Array<[string, string]> = [
    ['Uygulama', 'tyro Forecast'],
    ['Sürüm', `v${APP_VERSION}`],
    ['Yapım ortamı', import.meta.env.PROD ? 'production' : 'development'],
    ['Yayın URL', info.url],
    ['Tarayıcı', `${info.browser} · ${info.os}`],
    ['Saat dilimi', info.timezone],
    ['Bölge', info.locale],
    ['Oturum', account?.username || '—'],
    ['Tenant ID', account?.tenantId || '—'],
  ]

  return (
    <Group title="Uygulama" description="Sürüm, ortam ve oturum bilgileri">
      {rows.map(([label, value]) => (
        <Row key={label} label={label}>
          <span className="tabular-nums" title={value}>{value}</span>
        </Row>
      ))}
    </Group>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// 2. Yerel Depolama
// ────────────────────────────────────────────────────────────────────────────

function LocalStorageCard({ refreshTick, onRefresh }: { refreshTick: number; onRefresh: () => void }) {
  const entries = useMemo(() => listAllEntries(), [refreshTick])
  const totalBytes = entries.reduce((s, e) => s + e.bytes, 0)
  const fcstStats = getFcstCacheStats()

  // Browser typical quota: 5 MB local. Gerçek quota tarayıcı/cihaza göre değişir.
  const QUOTA_BYTES = 5 * 1024 * 1024
  const usagePct = Math.min(100, (totalBytes / QUOTA_BYTES) * 100)

  const { ask, confirmProps } = useConfirm()
  // Onay penceresinde "ne kadar veri gidiyor" göstermek için türetilenler
  const sizeOfKey = (key: string) => entries.find((e) => e.key === key)?.bytes ?? 0
  const appEntries = entries.filter((e) => e.key.startsWith('tyroforecast_'))
  const appBytes = appEntries.reduce((s, e) => s + e.bytes, 0)


  const handleDelete = (key: string) => ask({
    title: 'Bu girdi silinsin mi?',
    message: 'Tarayıcının yerel deposundaki bu kayıt kalıcı olarak silinecek. Uygulama o veriyi yeniden üretebiliyorsa bir sonraki hesaplamada geri gelir.',
    rows: [['Anahtar', key], ['Boyut', fmtBytes(sizeOfKey(key))]],
    confirmLabel: 'Girdiyi sil',
    onConfirm: () => {
      try { localStorage.removeItem(key) } catch { /* yoksay */ }
      onRefresh()
    },
  })

  const handleClearForecastCache = () => ask({
    title: 'Tahmin cache’i temizlensin mi?',
    message: 'Kayıtlı hesaplama sonuçları silinir. Veri kaybı değil — Satış Tahmini’nde yeniden Hesapla dediğinizde Dataverse’ten tazesi çekilir, yalnızca ilk açılış biraz yavaşlar.',
    rows: [
      ['Silinecek kayıt', `${fcstStats.count} adet`],
      ['Kazanılacak alan', fmtBytes(fcstStats.bytes)],
    ],
    confirmLabel: 'Cache’i temizle',
    onConfirm: () => { clearFcstCache(); onRefresh() },
  })

  const handleClearAllApp = () => ask({
    title: 'Tüm yerel veri silinsin mi?',
    message: 'tyro Forecast’in tarayıcıda tuttuğu her şey silinir: hesaplama cache’i, anasayfa özeti ve tercihleriniz. Tahmin Listesi’ne elle eklediğiniz kayıtlar da gider. Microsoft oturumunuz korunur, yeniden giriş yapmanız gerekmez.',
    rows: [
      ['Silinecek girdi', `${appEntries.length} adet`],
      ['Kazanılacak alan', fmtBytes(appBytes)],
      ['Korunan', 'Microsoft oturumu (MSAL)'],
    ],
    confirmLabel: 'Hepsini sil',
    onConfirm: () => { doClearAllApp() },
  })

  const doClearAllApp = () => {
    try {
      const toRemove: string[] = []
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && k.startsWith('tyroforecast_')) toRemove.push(k)
      }
      for (const k of toRemove) localStorage.removeItem(k)
      window.dispatchEvent(new CustomEvent('tyroforecast:snapshot-changed'))
    } catch { /* yoksay */ }
    onRefresh()
  }

  return (
    <>
      <Group
        title="Yerel depolama"
        description="Tarayıcıda saklanan veri (localStorage)"
        accessory={
          <Button size="sm" variant="ghost" iconOnly aria-label="Listeyi yenile" title="Yenile" onClick={onRefresh} icon={<RotateCw className="h-3.5 w-3.5" strokeWidth={2} />} />
        }
      >
        {/* Toplam kullanım */}
        <div className="px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[13px] text-foreground">
              <span className="font-semibold tabular-nums">{fmtBytes(totalBytes)}</span>
              <span className="text-muted-foreground"> / ~5 MB tarayıcı sınırı</span>
            </span>
            <span className="text-[12px] tabular-nums text-muted-foreground">{entries.length} girdi</span>
          </div>
          <div
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/[0.06]"
            role="meter"
            aria-label="Yerel depolama kullanımı"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(usagePct)}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-200 ease-out ${usagePct > 75 ? 'bg-rose-500' : usagePct > 40 ? 'bg-amber-500' : 'bg-primary'}`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
        </div>

        {/* Girdi tablosu */}
        {entries.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13px] text-muted-foreground">Yerel depolama boş.</p>
        ) : (
          <div className="scroll-x">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-black/[0.06]">
                  <th scope="col" className={`${TH} pl-4 text-left`}>Kategori</th>
                  <th scope="col" className={`${TH} text-left`}>Açıklama / anahtar</th>
                  <th scope="col" className={`${TH} text-right`}>Boyut</th>
                  <th scope="col" className={`${TH} w-12 pr-4`}><span className="sr-only">Sil</span></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.key} className="border-b border-black/[0.04] last:border-b-0">
                    <td className="py-2 pl-4 pr-3 align-top">
                      <Badge tone={CATEGORY_TONE[e.meta.category]}>{e.meta.label}</Badge>
                    </td>
                    <td className="max-w-0 px-3 py-2">
                      <div className="truncate text-foreground">{e.meta.description}</div>
                      <div className="mt-0.5 truncate text-[12px] text-subtle-foreground" title={e.key}>{e.key}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums text-foreground">{fmtBytes(e.bytes)}</td>
                    <td className="py-2 pl-1 pr-3 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        iconOnly
                        aria-label={`${e.meta.label} girdisini sil`}
                        title="Bu girdiyi sil"
                        onClick={() => handleDelete(e.key)}
                        disabled={e.meta.category === 'other' && e.key.includes('msal')}
                        className="text-muted-foreground hover:!bg-rose-50 hover:!text-rose-600"
                        icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={2} />}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Temizleme eylemleri — tek satır, sağda */}
        <div className="flex items-center gap-3 px-4 py-3">
          <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-muted-foreground">
            Temizlenince tahmin sonuçları ve Anasayfa özeti silinir; bir sonraki Hesapla'da yeniden yazılır.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {fcstStats.count > 0 && (
              <Button variant="secondary" onClick={handleClearForecastCache}>
                Tahmin cache ({fcstStats.count})
              </Button>
            )}
            <Button variant="danger" onClick={handleClearAllApp}>Tümünü temizle</Button>
          </div>
        </div>
      </Group>
      <ConfirmDialog {...confirmProps} />
    </>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// 3. Tercihler
// ────────────────────────────────────────────────────────────────────────────

const PREF_KEY = 'tyroforecast_filter_state_v1'

type HbMode = 'all' | 'months' | 'custom'

function PreferencesCard({ onRefresh }: { onRefresh: () => void }) {
  const [horizon, setHorizon] = useState(12)
  // Geçmiş baz alma
  const [hbMode, setHbMode] = useState<HbMode>('all')
  const [hbMonths, setHbMonths] = useState(12)
  const [hbFrom, setHbFrom] = useState('')
  const [hbTo, setHbTo] = useState('')

  // localStorage'tan oku
  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREF_KEY)
      if (raw) {
        const p = JSON.parse(raw)
        if ([3, 6, 12].includes(p?.fcstHorizon)) setHorizon(p.fcstHorizon)
      }
    } catch { /* yoksay */ }
    // Geçmiş baz alma (ayrı key)
    const hb = readHistoryBaseline()
    if (hb?.mode === 'months') { setHbMode('months'); if (hb.months) setHbMonths(hb.months) }
    else if (hb?.mode === 'custom') { setHbMode('custom'); setHbFrom(hb.from || ''); setHbTo(hb.to || '') }
    else setHbMode('all')
  }, [])

  const savePref = (h: number) => {
    try {
      const raw = localStorage.getItem(PREF_KEY)
      const existing = raw ? JSON.parse(raw) : {}
      const next = { ...existing, fcstHorizon: h, savedAt: Date.now() }
      localStorage.setItem(PREF_KEY, JSON.stringify(next))
    } catch { /* yoksay */ }
    onRefresh()
  }

  // Geçmiş baz alma kaydet
  const saveHb = (next: { mode: HbMode; months?: number; from?: string; to?: string }) => {
    if (next.mode === 'all') writeHistoryBaseline({ mode: 'all' })
    else if (next.mode === 'months') writeHistoryBaseline({ mode: 'months', months: next.months || hbMonths })
    else writeHistoryBaseline({ mode: 'custom', from: next.from ?? hbFrom, to: next.to ?? hbTo })
    onRefresh()
  }

  // Segment seçimi → 'all' | '3'..'36' | 'custom'
  const hbSegValue = hbMode === 'all' ? 'all' : hbMode === 'custom' ? 'custom' : String(hbMonths)
  const onHbSegChange = (v: string) => {
    if (v === 'all') { setHbMode('all'); saveHb({ mode: 'all' }) }
    else if (v === 'custom') { setHbMode('custom'); saveHb({ mode: 'custom' }) }
    else { const n = Number(v); setHbMode('months'); setHbMonths(n); saveHb({ mode: 'months', months: n }) }
  }

  const { ask, confirmProps } = useConfirm()
  const reset = () => ask({
    tone: 'default',   // yıkıcı değil: veri silinmiyor, ayarlar varsayılana dönüyor
    title: 'Tercihler sıfırlansın mı?',
    message: 'Tahmin ufku ve geçmiş veri penceresi ayarları varsayılana döner. Hesaplama sonuçlarınız ve kayıtlarınız etkilenmez — yalnızca bu iki tercih.',
    rows: [
      ['Tahmin ufku', '12 ay (varsayılan)'],
      ['Geçmiş veri', 'Tüm geçmiş (varsayılan)'],
    ],
    confirmLabel: 'Sıfırla',
    onConfirm: () => {
      setHorizon(12)
      setHbMode('all'); setHbMonths(12); setHbFrom(''); setHbTo('')
      try { localStorage.removeItem(PREF_KEY) } catch { /* yoksay */ }
      writeHistoryBaseline({ mode: 'all' })
      onRefresh()
    },
  })

  return (
    <>
      <Group
        title="Genel tercihler"
        description="Satış Tahmini varsayılan değerleri"
        accessory={<Button size="sm" variant="ghost" onClick={reset} icon={<RotateCw className="h-3.5 w-3.5" strokeWidth={2} />}>Sıfırla</Button>}
      >
        <Row label="Varsayılan tahmin ufku" hint="Satış Tahmini sayfası bu değerle açılır">
          <Segmented
            label="Varsayılan tahmin ufku"
            value={String(horizon)}
            options={[{ value: '3', label: '3 ay' }, { value: '6', label: '6 ay' }, { value: '12', label: '12 ay' }]}
            onChange={(v) => { const n = Number(v); setHorizon(n); savePref(n) }}
          />
        </Row>

        {/* Geçmiş baz alma — 7 seçenek sığmadığı için kontrol satırın altında */}
        <div className="px-4 py-3">
          <div className="text-[13px] text-foreground">Geçmiş veriyi baz alma</div>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
            Tahmin hesaplanırken geçmiş satış verisinin ne kadarı kullanılsın. Tanımsızsa tüm geçmiş baz alınır; tahmin ufkunu etkilemez.
          </p>
          <div className="scroll-x mt-3">
            <Segmented
              label="Geçmiş veri penceresi"
              value={hbSegValue}
              options={[
                { value: 'all', label: 'Tümü' },
                { value: '3', label: '3 ay' },
                { value: '6', label: '6 ay' },
                { value: '12', label: '12 ay' },
                { value: '24', label: '24 ay' },
                { value: '36', label: '36 ay' },
                { value: 'custom', label: 'Özel' },
              ]}
              onChange={onHbSegChange}
            />
          </div>

          {/* Özel aralık — yıl+ay seçici, tek satır */}
          {hbMode === 'custom' && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="text-[12px] text-muted-foreground">Başlangıç</span>
              <MonthPicker
                value={hbFrom}
                onChange={(v) => { setHbFrom(v); saveHb({ mode: 'custom', from: v, to: hbTo }) }}
              />
              <span aria-hidden="true" className="text-subtle-foreground">→</span>
              <span className="text-[12px] text-muted-foreground">Bitiş</span>
              <MonthPicker
                value={hbTo}
                onChange={(v) => { setHbTo(v); saveHb({ mode: 'custom', from: hbFrom, to: v }) }}
              />
              {(!hbFrom || !hbTo) && (
                <span className="text-[12px] text-amber-700">İki tarihi de seç — biri boşsa o uç açık kalır.</span>
              )}
            </div>
          )}
        </div>
      </Group>
      <ConfirmDialog {...confirmProps} />
    </>
  )
}

// Cross-browser ay seçici (yıl + ay select) → 'YYYY-MM' emit eder
const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
function MonthPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const nowYear = new Date().getFullYear()
  const years: number[] = []
  for (let y = nowYear; y >= 2015; y--) years.push(y)
  const [yStr, mStr] = (value || '').split('-')
  const selYear = yStr || ''
  const selMonth = mStr || ''

  const emit = (y: string, m: string) => {
    if (y && m) onChange(`${y}-${m}`)
  }

  return (
    <div className="flex items-center gap-1.5">
      <Select
        value={selYear}
        onChange={(e) => emit(e.target.value, selMonth)}
        aria-label="Yıl"
      >
        <option value="">Yıl</option>
        {years.map((y) => <option key={y} value={String(y)}>{y}</option>)}
      </Select>
      <Select
        value={selMonth}
        onChange={(e) => emit(selYear, e.target.value)}
        aria-label="Ay"
      >
        <option value="">Ay</option>
        {MONTHS_TR.map((nm, i) => (
          <option key={i} value={String(i + 1).padStart(2, '0')}>{nm}</option>
        ))}
      </Select>
    </div>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// Tema — logonun rengi. Varsayılan turuncu; yeşil kurumsal logonun kendisi.
// ────────────────────────────────────────────────────────────────────────────

const THEME_OPTIONS: Array<{ value: LogoThemeId; label: string }> = [
  { value: 'orange', label: 'Turuncu' },
  { value: 'green', label: 'Yeşil' },
]

function ThemeCard({ onRefresh }: { onRefresh: () => void }) {
  const theme = useLogoTheme()
  return (
    <Group title="Görünüm">
      <Row label="Logo rengi" hint="Varsayılan turuncu; yeşil kurumsal tyroForecast logosu">
        <Segmented
          label="Logo rengi"
          value={theme}
          options={THEME_OPTIONS}
          onChange={(v) => { writeLogoTheme(v); onRefresh() }}
        />
      </Row>
      <div className="flex items-center justify-center py-5">
        <TyroLockup height={28} />
      </div>
    </Group>
  )
}

// ────────────────────────────────────────────────────────────────────────────
// 4. Hesap
// ────────────────────────────────────────────────────────────────────────────

function AccountCard() {
  const { account, logout } = useMsal()
  const [busy, setBusy] = useState(false)
  // TÜM hook'lar erken dönüşten ÖNCE — aksi halde account yokken hook sırası
  // değişir (react-hooks/rules-of-hooks).
  const { ask, confirmProps } = useConfirm()

  if (!account) return null

  const initials = (account.name || account.username || '?')
    .split(' ')
    .map((s) => s[0])
    .slice(0, 2)
    .join('')
    .toLocaleUpperCase('tr-TR')

  const handleLogout = () => ask({
    tone: 'default',   // yıkıcı değil: veri silinmiyor
    title: 'Oturumdan çıkılsın mı?',
    message: 'Microsoft oturumunuz kapatılır ve giriş ekranına dönersiniz. Kaydedilmiş hesaplamalarınız ve tahmin listeniz silinmez — tekrar giriş yaptığınızda yerinde bulursunuz.',
    rows: [['Hesap', account?.username || '—']],
    confirmLabel: 'Çıkış yap',
    onConfirm: async () => {
      setBusy(true)
      try { await logout() } finally { setBusy(false) }
    },
  })

  return (
    <>
      <Group title="Hesap">
        <div className="flex items-center gap-3 px-4 py-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/[0.06] text-[14px] font-semibold text-foreground/75"
          >
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-foreground">{account.name || account.username}</div>
            <div className="mt-0.5 truncate text-[12px] text-muted-foreground">{account.username}</div>
          </div>
          <Badge tone="green" className="hidden sm:inline-flex">Aktif oturum</Badge>
          <Button
            variant="danger"
            onClick={handleLogout}
            loading={busy}
            icon={<LogOut className="h-3.5 w-3.5" strokeWidth={2} />}
          >
            {busy ? 'Çıkış…' : 'Çıkış yap'}
          </Button>
        </div>
      </Group>
      <ConfirmDialog {...confirmProps} />
    </>
  )
}
