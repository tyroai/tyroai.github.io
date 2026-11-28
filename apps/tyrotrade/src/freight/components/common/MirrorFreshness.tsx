import * as React from "react";
import { useIsAuthenticated } from "@azure/msal-react";
import { RefreshCw } from "@/freight/icons";
import { useLocale } from "@/hooks/useLocale";
import { isMsalConfigured } from "@/lib/msal";
import { CACHE_UPDATED_EVENT } from "@/freight/lib/storage/entityCache";
import {
  autoRefreshIfStale,
  coreMirrorFetchedAt,
  isMirrorRefreshRunning,
  MIRROR_FRESH_MS,
  runMirrorRefresh,
} from "@/freight/lib/mirrorRefresh";
import { cn } from "@/lib/utils";

/**
 * "Veri: 09:14 · Yenile" — aynadan okuyan sayfaların tazelik satırı.
 *
 * Sefer Takibi ve E.M Bakış aynadan okur ve ayna sessizce bayatlar: VPN
 * hıçkırığında otomatik yenileme düşer, kullanıcı yarım saat önceki ETA'ya
 * bakıp güncel sanırdı. Bu satır iki şeyi birden çözer: veri ne zaman
 * çekildi HER ZAMAN görünür, ve yenilemenin yolu okunan sayfanın üstünde
 * durur — kullanıcıyı Projeler sayfasındaki düğmeye yürütmeden.
 *
 * Eşik FreightAutoRefresh'in "taze" tanımıyla AYNI sabit (MIRROR_FRESH_MS): iki tanım
 * ayrışsaydı şerit "bayat" derken otomatik yenileme "taze, atla" diyebilirdi.
 * Eşik aşılınca satır kehribar renge döner ve yaş yazılır — renk tek başına
 * yetmez, "3 sa önce" okunmalı.
 *
 * Damga çekirdek kümelerin EN ESKİSİ (mirrorRefresh.coreMirrorFetchedAt):
 * en yenisine bakmak, tek kümesi taze bayat bir aynayı taze gösterirdi.
 */
function useMirrorStamp(): string | null {
  const subscribe = React.useCallback((fn: () => void) => {
    window.addEventListener(CACHE_UPDATED_EVENT, fn);
    return () => window.removeEventListener(CACHE_UPDATED_EVENT, fn);
  }, []);
  return React.useSyncExternalStore(subscribe, coreMirrorFetchedAt, () => null);
}

export function MirrorFreshness({
  className,
  onAlsoRefresh,
  alsoBusy = false,
  compact = false,
  buttonOnly = false,
}: {
  className?: string;
  /**
   * Yalnız "Yenile" düğmesi (telefonda E.M Bakış): damga ipucunda ve düğmenin adında, ekran okuyucu
   * için yazısı görünmez kalır. Bayatlık ikonun köşesinde kehribar noktayla söylenir. Yazı
   * (`.eo-fresh-label`) dar ekranda düşer, yalnız ikon kalır (overview.css).
   */
  buttonOnly?: boolean;
  /**
   * Dar başlık (Projeler listesi): bayatsa yalnız yaş ("3 sa önce"), tazeyse yalnız saat; tam damga
   * ipucunda. Uzun damga ("05.11 17:13 · 3 sa önce") yanındaki proje sayısının üstüne biniyordu.
   */
  compact?: boolean;
  /**
   * Sayfanın KENDİ canlı verisini de yeniler (E.M Bakış'ta gider
   * toplaması + fatura tarihli küme).
   *
   * ⚠️ Neden burada: bu satır zaten "okunan sayfanın üstündeki yenileme
   * yolu" olarak var. Ayna tazeyken bile sayfanın sentetik rollup'ları
   * bayat kalabiliyordu ve onları yenileyen tek düğme, BI aktarımı olan
   * bir mali yılda çizilmeyen tablo düğmesiydi — yani yol kapalıydı
   * (2026-09-18, sahada: "yeni çektim gelmedi"). İkinci bir düğme
   * açmak yerine var olan tek yenileme yüzeyi ikisini birden yapıyor:
   * kullanıcı için "Yenile" tek bir şey demeli.
   */
  onAlsoRefresh?: () => void;
  /** Çağıranın kendi çekimi sürüyor mu — çarkı döndürmeye devam eder. */
  alsoBusy?: boolean;
}) {
  const { t, locale } = useLocale();
  const stamp = useMirrorStamp();
  // "Şimdi" DURUMDA tutulur ve dakikada bir ilerler: render sırasında saat
  // okumak saf değil (lint de yakalıyor) ve sayfada yarım saat oturan
  // kullanıcı, ekrana dokunmadan satırın kehribara döndüğünü görmeli.
  const [nowMs, setNowMs] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  const [busy, setBusy] = React.useState(isMirrorRefreshRunning);
  // Ayna çekimi VEYA çağıranın kendi çekimi — çark ikisinde de döner.
  const isBusy = busy || alsoBusy;

  // ⚠️ 1 SAAT KURALI (istek üzerine): ayna 1 saatten (`MIRROR_FRESH_MS`) gençse sayfa yerelden
  // okur; eskiyse sayfaya girişte ve sekmeye dönüşte kendiliğinden yenilenir. Yenile düğmesi
  // kuralın dışında. Kontrol bir zamanlayıcıda: efekt gövdesinde durum yazılmaz.
  const isAuthenticated = useIsAuthenticated();
  React.useEffect(() => {
    if (!isMsalConfigured || !isAuthenticated) return;
    const check = () => {
      const run = autoRefreshIfStale(t);
      if (!run) return;
      setBusy(true);
      void run.finally(() => setBusy(false));
    };
    const id = window.setTimeout(check, 0);
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [isAuthenticated, t]);

  if (!stamp) return null;

  const at = new Date(stamp);
  if (Number.isNaN(at.getTime())) return null;
  const ageMs = nowMs - at.getTime();
  const stale = ageMs > MIRROR_FRESH_MS;

  const now = new Date(nowMs);
  const sameDay =
    at.getFullYear() === now.getFullYear() &&
    at.getMonth() === now.getMonth() &&
    at.getDate() === now.getDate();
  const pad = (n: number) => String(n).padStart(2, "0");
  const label = sameDay
    ? `${pad(at.getHours())}:${pad(at.getMinutes())}`
    : `${pad(at.getDate())}.${pad(at.getMonth() + 1)} ${pad(at.getHours())}:${pad(at.getMinutes())}`;

  const ageMin = Math.floor(ageMs / 60_000);
  const ageLabel =
    ageMin >= 60
      ? t("freight.freshness.hoursAgo", { n: Math.floor(ageMin / 60) })
      : t("freight.freshness.minutesAgo", { n: Math.max(ageMin, 1) });

  // Ayna + (varsa) sayfanın canlı verisi BİRLİKTE. `onAlsoRefresh`
  // fire-and-forget: kendi `isFetching`ini `alsoBusy` ile bildiriyor,
  // o yüzden beklenmiyor — beklemek çarkı erken durdurmazdı ama
  // çağıranın durumunu buraya taşımak da gerekmezdi.
  async function refresh() {
    setBusy(true);
    try {
      onAlsoRefresh?.();
      await runMirrorRefresh(t);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-1.5 text-[0.71875rem] tabular-nums",
        stale ? "text-warning" : "text-muted-foreground/80",
        className,
      )}
      // Bayatlama ekran okuyucuya da gitsin: renk değişimini görmeyen
      // kullanıcı yaş etiketini duymalı.
      role="status"
      aria-live="polite"
      lang={locale}
      data-button-only={buttonOnly ? "" : undefined}
    >
      {/* `min-w-0 truncate`: en dar kapta da satır komşusunun üstüne taşmaz, kırpılır. */}
      <span
        className={buttonOnly ? "sr-only" : "min-w-0 truncate whitespace-nowrap"}
        title={`${t("freight.freshness.data")} ${label}${stale ? ` · ${ageLabel}` : ""}`}
      >
        {t("freight.freshness.data")} {compact && stale ? ageLabel : label}
        {!compact && stale && <> · {ageLabel}</>}
      </span>
      <button
        type="button"
        onClick={refresh}
        disabled={isBusy}
        aria-label={buttonOnly ? `${t("freight.freshness.refresh")} · ${t("freight.freshness.data")} ${label}` : t("freight.freshness.refresh")}
        title={buttonOnly ? `${t("freight.freshness.data")} ${label}${stale ? ` · ${ageLabel}` : ""}` : t("freight.freshness.refresh")}
        className={cn(
          "relative grid size-6 shrink-0 place-items-center rounded-md transition-colors hover:bg-accent/60 hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
          isBusy && "cursor-default opacity-60",
        )}
      >
        <RefreshCw className={cn(buttonOnly ? "size-4 shrink-0" : "size-3.5", isBusy && "animate-spin")} strokeWidth={2} />
        {buttonOnly && <span className="eo-fresh-label">{t("freight.freshness.refreshShort")}</span>}
        {buttonOnly && stale && (
          <span aria-hidden="true" className="absolute left-6 top-2.5 size-2 rounded-full bg-warning ring-2 ring-card" />
        )}
      </button>
    </div>
  );
}
