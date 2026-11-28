import * as React from "react";
import { ChevronDown } from "@/freight/icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useLocale } from "@/hooks/useLocale";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";

/**
 * E.M Bakış'ın sağ kolonundaki sefer kartlarının ORTAK başlığı.
 *
 * İki kart (Gemi Demurajları · Ödeme Bekleyen Gemiler) aynı dar kolonda
 * ALT ALTA duruyor ve ikisi de kapanabiliyor. Başlık bu yüzden tek yerde:
 * ayrı ayrı yazılsaydı aynı jest iki farklı yerde yaşar ve zamanla
 * ayrışırdı — bu depoda `Segmented`in `PnlExportChart`tan ortaklaştırılma
 * gerekçesinin aynısı.
 *
 * ⚠️ **KAPALIYKEN MANŞET RAKAM BAŞLIKTA KALIR.** Kapatmak kartı susturmak
 * değil, listesini toplamaktır: kullanıcı "toplam ne kadar" cevabını
 * kapalıyken de okur, yer açan şey yalnızca satırlar. Rakamı da gizleseydik
 * kapalı kart hiçbir şey söylemeyen bir şeride dönerdi.
 *
 * ⚠️ **BAŞLIĞIN TAMAMI DÜĞMEDİR, chevron değil.** 270px'lik bir kolonda
 * 16px'lik bir ok tek dokunma hedefi olurdu; başlık satırı zaten boş ve
 * tıklanabilir olması beklenen yer. Sağdaki ikincil eylem (tazeleme) AYRI
 * bir düğme olduğu için başlığın İÇİNE konmaz — iç içe düğme geçersiz
 * HTML'dir (bu depoda `PastelVoiceOrb` ile bir kez ölçülmüş tuzak); o
 * yüzden kabuk `div`, düğme onun içinde ve eylem onun KARDEŞİ.
 */
export function OverviewCardHeader({
  icon,
  title,
  subtitle,
  headline,
  headlineTitle,
  open,
  onToggle,
  action,
}: {
  icon: IconSvgElement;
  title: string;
  subtitle: string;
  /** Kapalıyken başlıkta görünen kısa rakam. null ise çizilmez. */
  headline: string | null;
  /** O rakamın tam hâli (balon). */
  headlineTitle?: string;
  open: boolean;
  onToggle: () => void;
  /** Başlığın sağ ucundaki ikincil eylem — düğmenin KARDEŞİ. */
  action?: React.ReactNode;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  return (
    <div className="flex items-center gap-1 px-4 pt-4 pb-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left"
      >
        <span
          className="grid size-7 shrink-0 place-items-center rounded-lg"
          style={{
            background: accent.gradient,
            color: "var(--background)",
            boxShadow: `0 3px 8px -3px ${accent.ring}`,
          }}
          aria-hidden
        >
          <HugeiconsIcon icon={icon} size={14} strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          {/* ⚠️ Başlık KIRPILMAZ, sarar (2026-09-29): kart xl'de sayfanın
              3/12'si ve "Vessel Demurrage & Detention" tek satıra ancak
              ~340px kartta sığıyor. Ölçüldü: 340 → 1 satır, 280 → 2, 240
              (1280px pencere) → 3; iki satırlık tavan orada "Detention"ı,
              yani ikinci sekmenin adını kesiyordu. `block` YAZILMAZ —
              `line-clamp`in `display: -webkit-box`ını ezer. */}
          <span className="line-clamp-3 text-sm font-bold text-foreground leading-tight">
            {title}
          </span>
          {/* Açıkken kartın ne anlattığı, kapalıyken manşet rakam. Aynı
              satırı iki iş için kullanmak kapalı kartın boyunu tek satırda
              tutuyor; ikisini birden basmak kapalı hâli iki satıra
              çıkarırdı ve kapatmanın amacı yer açmaktı. */}
          {open ? (
            <span className="block truncate text-[0.6875rem] text-muted-foreground leading-tight mt-0.5">
              {subtitle}
            </span>
          ) : headline ? (
            <span
              className="block truncate text-[0.8125rem] font-bold tabular-nums text-foreground leading-tight mt-0.5"
              title={headlineTitle}
            >
              {headline}
            </span>
          ) : null}
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-muted-foreground transition-transform ${
            open ? "" : "-rotate-90"
          }`}
          strokeWidth={2.25}
          aria-hidden
        />
        <span className="sr-only">
          {open ? t("ov.card.collapse") : t("ov.card.expand")}
        </span>
      </button>
      {action}
    </div>
  );
}
