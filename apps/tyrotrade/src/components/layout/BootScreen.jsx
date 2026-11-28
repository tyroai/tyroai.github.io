import { useLocale } from "@/hooks/useLocale"

/**
 * Uygulama kapısı yetki satırını ve tanımları beklerken görünen ekran. Bu bekleme ara servis soğukken
 * birkaç saniye sürebiliyor; boş sayfa "bozuldu" diye okunuyordu.
 */
export default function BootScreen() {
  const { t } = useLocale()
  return (
    <div role="status" aria-live="polite" className="flex min-h-dvh items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-[0.875rem] text-muted-foreground">
        <span aria-hidden className="size-5 animate-spin rounded-full border-2 border-muted-foreground/25 border-t-foreground" />
        {t("app.boot.loading", "tyro Trade açılıyor…")}
      </div>
    </div>
  )
}
