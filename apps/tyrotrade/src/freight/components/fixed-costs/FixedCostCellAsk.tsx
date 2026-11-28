import * as React from "react";
import { createPortal } from "react-dom";
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus";
import { ArrowUp } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import { TYRO_CHAT_TONE } from "@/freight/components/layout/TyroChatButton";
import { useAskPosition } from "@/freight/lib/askPosition";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { useOverlayHost } from "@/freight/lib/overlayHost";

export interface CellAskTarget {
  /** Çevrilmiş kolon başlığı — "Maliyet Merkezi". */
  label: string;
  /** Hücrenin EKRANDA görünen değeri (biçimlenmiş tarih/tutar dahil). */
  value: string;
  /** Açılış noktası (tıklanan ikonun konumu). */
  x: number;
  y: number;
}

/**
 * Bir hücre hakkında asistana soru sorma kutusu.
 *
 * Sefer Takibi'ndeki `ProjectQuickAsk` ile aynı kurgu ve aynı görünüm; farkı
 * bağlamın proje numarası değil "kolon: değer" olması. Portal + `position:
 * fixed`: tablo `overflow-auto` bir kutunun içinde ve hücreler `truncate`
 * olduğu için akış içinde açılan bir kutu kırpılırdı.
 *
 * Soru buradan GÖNDERİLMEZ; otobüse park edilir (`setPendingAsk`) ve sohbet
 * ekranı görünür olduğunda onu alıp yollar — sohbet o an mount edilmemiş
 * olabilir ve olmayan bir dinleyiciye atılan olay kaybolur.
 */
export function FixedCostCellAsk({
  target,
  onClose,
  contextPrefix,
  onSent,
}: {
  target: CellAskTarget;
  onClose: () => void;
  /**
   * Soru park edildikten SONRA, sohbet açılması istenmeden ÖNCE çağrılır.
   * Var olma sebebi: bu kutu MODAL bir detay panelinin içinden de açılıyor
   * ve sohbet SAĞDA, panelin tam altında açılıyor — panel kapanmazsa
   * kullanıcı mesajın gittiğini görüyor ama sohbeti göremiyor (bildirilen
   * hata). Panel kendi kapanışını buraya bağlar.
   */
  onSent?: () => void;
  /**
   * Bağlamın ilk parçası — varsayılan "Sabit Giderler". Bütçe ve P&L
   * sekmeleri kendi adlarını geçer; yoksa bir bütçe hücresi asistana
   * `Sabit Giderler: Aylık Bütçe: 3.050 $` diye gider ve asistan bunu
   * gerçekleşen sanar.
   */
  contextPrefix?: string;
}) {
  const { t } = useLocale();
  const [question, setQuestion] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const popoverRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  React.useEffect(() => {
    function handlePointerDown(e: PointerEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("pointerdown", handlePointerDown, { capture: true });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, { capture: true });
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Konum ortak: masaüstünde tıklanan noktada, dokunmatikte klavyenin
  // ÜSTÜNDE (görünür alandan hesaplanır — bkz. `askPosition.ts`).
  const pos = useAskPosition(target, popoverRef);

  /**
   * Sohbette görünecek bağlam. ChatScreen mesajı `${context}: ${question}`
   * diye kuruyor ve bunu baloncukta AYNEN gösteriyor — yani kullanıcı ne
   * sorduğunu ve neyin üzerine sorduğunu okuyabiliyor:
   *
   *   Sabit Giderler: Maliyet Merkezi: HQ - FINANCE: soru metni
   *
   * Bağlam HÜCREYLE SINIRLIDIR: satırın fişi bilinçli olarak eklenmez. Soru
   * "şu hücredeki değer" üzerinedir, tek bir kayıt üzerine değil.
   */
  /* BOŞ dize geçilirse ön ek HİÇ basılmaz (proje panelleri böyle
     kullanıyor: orada `label` zaten satırın tam bağlamı ve önüne
     "Sabit Giderler" yazmak yanlış ekranı işaret ederdi). `undefined`
     ise varsayılan ön ek gelir — iki durum ayrı şeyler. */
  const context = React.useMemo(() => {
    const prefix = contextPrefix ?? t("fc.title");
    const tail = `${target.label}: ${target.value || "—"}`;
    return prefix ? `${prefix}: ${tail}` : tail;
  }, [t, contextPrefix, target.label, target.value]);

  function handleSubmit() {
    const q = question.trim();
    if (!q) return;
    // Gider soruları ticaret ajanına gider. Ad ile eşleşir (id değil): katalog
    // satırının GUID'i dev/prod Dataverse'te farklı.
    setPendingAsk({ question: q, context, agent: "tyro trader" });
    // ÖNCE panel kapanır, SONRA sohbet istenir: modal açıkken body
    // `pointer-events: none` taşıyor ve altta açılan sohbet etkileşimsiz
    // kalırdı. Soru sessionStorage'a park edildiği için sıra güvenli.
    onSent?.();
    requestOpenChat({ focusComposer: true });
    onClose();
  }

  const host = useOverlayHost();

  return createPortal(
    <div
      ref={popoverRef}
      /* Menüyle aynı sebep: modal bir panelin içinden açıldığında
         `body`nin `pointer-events: none`u bu kutuyu da öldürüyordu. */
      data-ask-layer=""
      style={{ position: "fixed", left: pos.left, top: pos.top, zIndex: 9999 }}
      className={cn(
        "pointer-events-auto w-96 max-w-[calc(100vw-24px)] rounded-2xl overflow-hidden",
        "bg-[color-mix(in_oklab,var(--popover)_95%,transparent)] backdrop-blur-xl backdrop-saturate-150",
        "border border-border/50",
        "shadow-[0_16px_48px_-8px_color-mix(in_oklab,var(--foreground)_22%,transparent),0_4px_12px_-4px_color-mix(in_oklab,var(--foreground)_8%,transparent)]"
      )}
    >
      <div className="h-0.5 w-full" style={{ background: TYRO_CHAT_TONE.gradient }} />

      <div className="px-4 pt-3.5 pb-2 flex items-start gap-2.5">
        <span
          className="size-8 rounded-xl grid place-items-center shrink-0 text-white mt-0.5"
          style={{
            background: TYRO_CHAT_TONE.gradient,
            boxShadow: `0 4px 8px -3px ${TYRO_CHAT_TONE.ring}`,
          }}
        >
          <HugeiconsIcon icon={Robot01Icon} size={15} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.6875rem] uppercase tracking-[0.04em] text-muted-foreground font-semibold leading-tight">
            {target.label}
          </p>
          <p className="text-[0.8125rem] font-semibold text-foreground leading-snug break-words line-clamp-3 mt-0.5">
            {target.value || "—"}
          </p>
        </div>
      </div>

      <div className="px-3 pb-3.5">
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border border-border/50 bg-[color-mix(in_oklab,var(--muted)_80%,transparent)] px-3 py-2",
            "focus-within:border-brand-via/40 focus-within:shadow-[0_0_0_2px_color-mix(in_oklab,var(--brand-via)_10%,transparent)]",
            "transition-[color,background-color,border-color,box-shadow,opacity,transform,scale,translate] duration-150"
          )}
        >
          <input
            ref={inputRef}
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder={t("fc.ask.placeholder")}
            className="no-ios-zoom flex-1 bg-transparent text-[0.8125rem] outline-none placeholder:text-muted-foreground/50 min-w-0"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!question.trim()}
            aria-label={t("fc.ask.send")}
            className="size-7 rounded-lg grid place-items-center shrink-0 text-white transition-[color,background-color,border-color,box-shadow,opacity,transform,scale,translate] disabled:opacity-30 disabled:pointer-events-none"
            style={{
              background: TYRO_CHAT_TONE.gradient,
              boxShadow: `0 3px 8px -2px ${TYRO_CHAT_TONE.ring}`,
            }}
          >
            <ArrowUp className="size-3.5" />
          </button>
        </div>
        {/* Gönderilecek metnin tamamı — kullanıcı asistana tam olarak neyin
            gideceğini görsün diye. */}
        <p className="text-[0.6875rem] text-muted-foreground/60 mt-1.5 px-0.5 break-words line-clamp-2">
          {context}: {question.trim() || t("fc.ask.questionSlot")}
        </p>
      </div>
    </div>,
    host as HTMLElement
  );
}
