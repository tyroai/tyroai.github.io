import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { cn } from "@/lib/utils";

/**
 * Açıklama balonu — düz metin değil, okunacak bir kart.
 *
 * İki sayfada da aynı desen: Sabit Giderler ve Veri Yönetimi kullanıcıya
 * aynı soruları sorduruyor ("bu düğme ne yapacak", "bu sayı neyi sayıyor"),
 * cevap da aynı biçimde gelmeli.
 *
 * Üç karar bilinçli:
 *
 *  • ZEMİN TERS. Paylaşılan `TooltipContent`'in varsayılanı (`bg-foreground`
 *    / `text-background`): açık temada siyah, koyu temada beyaz. Veri
 *    Yönetimi'ndeki eski sürüm kendi `popover` zeminini kuruyordu ve iki
 *    sayfada iki farklı balon çıkıyordu. Ters yüzey ayrıca içeriği sayfadan
 *    koparır: balon "üstteki katman"dır.
 *  • YAPI VAR. Tek bir paragraf okunmuyor. Başlık, giriş cümlesi ve
 *    etiketli satırlar; göz önce neyin ne olduğunu tarıyor, sonra
 *    ilgilendiği satırı okuyor.
 *  • MARKA RENGİ YÜZEYE UYAR. `accent.solid` SAYFA zeminine göre seçilmiş
 *    bir metin rengidir ve bu ters yüzeyde okunmaz; `--background`'a doğru
 *    karıştırılır, böylece her iki temada da kontrast kazanır. Rozet
 *    gradyanı YOK — bu bir bilgi balonu, marka afişi değil.
 */

export interface RichTooltipRow {
  label: string;
  value: React.ReactNode;
}

/**
 * Marka renginin BALON yüzeyindeki karşılığı.
 *
 * `accent.solid` sayfa zeminine göre seçilmiş bir metin rengidir; balonun
 * yüzeyi ters olduğu için orada okunmaz. `--background`'a doğru karıştırmak
 * her iki temada da kontrast kazandırır: açık temada beyaza (koyu balon),
 * koyu temada siyaha (açık balon). Sabit `white` ile karıştırmak koyu temada
 * ikonu tamamen kaybediyordu (ölçüldü). Balonun İÇİNE kendi gövdesini basan
 * çağıranlar da aynı dönüşümü uygulayabilsin diye dışa açıldı.
 */
export function useAccentOnSurface(): string {
  const accent = useBrandAccent();
  return `color-mix(in oklab, ${accent.solid} 50%, var(--background))`;
}

export function RichTooltip({
  icon,
  title,
  lead,
  rows,
  body,
  note,
  side = "bottom",
  align = "end",
  width = 340,
  delayDuration = 250,
  children,
}: {
  icon?: IconSvgElement;
  title: string;
  /** Giriş cümlesi — "bu ne" sorusunun tek cümlelik cevabı. */
  lead?: string;
  /** Etiketli satırlar — taranabilir kısım. */
  rows?: RichTooltipRow[];
  /**
   * Serbest gövde — etiket/değer çiftine sığmayan içerik (örn. tıklanabilir
   * bir kayıt listesi). `rows`'un ardından basılır. Kendi ayırıcı çizgisini
   * ve iç boşluğunu kendi kurar; buradaki tek söz zemin ve genişliktir.
   */
  body?: React.ReactNode;
  /** Alt not — uyarı, süre, ipucu. */
  note?: string;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  width?: number;
  /** Açılma gecikmesi — satır içi bir sayının balonu düğmeninkinden hızlı açılmalı. */
  delayDuration?: number;
  children: React.ReactNode;
}) {
  const accentOnSurface = useAccentOnSurface();

  return (
    <TooltipProvider delayDuration={delayDuration}>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent
          side={side}
          align={align}
          sideOffset={8}
          // `flex-col items-stretch` ZORUNLU: paylaşılan TooltipContent
          // `inline-flex items-center`, yani SATIR yönlü bir flex kabıdır ve
          // blokları yan yana dizip balonu iki sütuna böler (ölçüldü).
          className={cn(
            "flex-col items-stretch gap-0 p-0",
            "shadow-[0_20px_48px_-16px_color-mix(in_oklab,var(--foreground)_45%,transparent)]",
          )}
          style={{ width, maxWidth: "min(92vw, 420px)" }}
        >
          <div className="flex items-start gap-2.5 px-4 pb-3 pt-3.5">
            {icon && (
              <span
                aria-hidden
                className="mt-px grid size-7 shrink-0 place-items-center rounded-lg bg-background/10"
              >
                <HugeiconsIcon
                  icon={icon}
                  size={15}
                  strokeWidth={1.9}
                  style={{ color: accentOnSurface }}
                />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[0.84375rem] font-semibold leading-tight">{title}</p>
              {lead && (
                <p className="mt-1.5 text-[0.78125rem] leading-relaxed text-background/70">
                  {lead}
                </p>
              )}
            </div>
          </div>

          {rows && rows.length > 0 && (
            <dl className="space-y-2.5 border-t border-background/[0.12] px-4 py-3">
              {rows.map((r) => (
                <div key={r.label} className="flex flex-col gap-1">
                  <dt className="text-[0.625rem] font-semibold uppercase tracking-[0.06em] text-background/45">
                    {r.label}
                  </dt>
                  <dd className="text-[0.78125rem] leading-relaxed text-background/90">
                    {r.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {body}

          {note && (
            <p className="border-t border-background/[0.12] px-4 py-2.5 text-[0.71875rem] leading-relaxed text-background/55">
              {note}
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
