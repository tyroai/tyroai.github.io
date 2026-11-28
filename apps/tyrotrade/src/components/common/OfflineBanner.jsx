import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { useOnline } from "@/hooks/useOnline"
import { useLocale } from "@/hooks/useLocale"
import { coreMirrorFetchedAt } from "@/freight/lib/mirrorRefresh"

/**
 * Çevrimdışı şeridi — kabuğun en üstünde, header'ın ÜSTÜNDE.
 *
 * ─── NEDEN ŞERİT, NEDEN ROZET DEĞİL ──────────────────────────────────────
 *
 * Bu uygulamada çevrimdışı olmak bir konfor meselesi değil DOĞRULUK
 * meselesi: freight aynası IndexedDB'de duruyor, yani ağ gitse bile Sefer
 * Takibi ve E.M Bakış ekranı DOLU açılıyor. Ekranda rakam var, ama o rakam
 * eski — ve hiçbir yerde yazmıyordu. Köşede küçük bir rozet, "bu sayılar
 * bayat" bilgisini görmezden gelinebilir kılardı; şerit yer kaplar ve
 * kaplaması gerekir.
 *
 * ⚠️ TAZELİK DAMGASI ŞERİDİN ASIL İŞİ. "Çevrimdışısın" tek başına yarım
 * cümle; kullanıcının bilmesi gereken şey ekrandaki verinin NE ZAMANA ait
 * olduğu. `coreMirrorFetchedAt()` aynanın çekirdek kümelerinin EN ESKİ
 * damgasını veriyor — en iyimser değil en kötü hâli, çünkü bir küme eskiyse
 * ekran o kadar eskidir.
 *
 * Ayna hiç doldurulmamışsa (ilk giriş, çevrimdışı açılış) damga `null`
 * gelir ve şerit tarihi HİÇ yazmaz — "bilmiyorum"u boş bir tarihle
 * göstermek, bir şey bildiğini ima etmek olurdu.
 *
 * `navigator.onLine === false` GÜVENİLİR (kesin çevrimdışı); `true`
 * yalnızca bir ipucu (bkz. useOnline). Bu yüzden şerit yalnızca
 * ÇEVRİMDIŞIYKEN çizilir — "bağlantın var" diye bir şey iddia etmez.
 */
export function OfflineBanner() {
  const online = useOnline()
  const { t, locale } = useLocale()

  if (online) return null

  const stamp = coreMirrorFetchedAt()
  const asOf = stamp
    ? new Date(stamp).toLocaleString(locale === "tr" ? "tr-TR" : "en-GB", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex shrink-0 items-center justify-center gap-2 bg-warning/15 px-3 py-1.5 text-[0.78125rem] font-medium text-foreground/80"
    >
      <HugeiconsIcon icon={Alert02Icon} className="size-3.5 shrink-0 text-warning" strokeWidth={2} />
      <span>
        {t("offline.banner")}
        {asOf ? ` — ${t("offline.asOf").replace("{when}", asOf)}` : ""}
      </span>
    </div>
  )
}
