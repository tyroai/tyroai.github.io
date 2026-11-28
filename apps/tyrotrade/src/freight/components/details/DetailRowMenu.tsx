import * as React from "react";
import Robot01Icon from "@hugeicons/core-free-icons/Robot01Icon";
import Copy01Icon from "@hugeicons/core-free-icons/Copy01Icon";
import { CellContextMenu, type ContextMenuItem } from "@/freight/components/common/CellContextMenu";
import { FixedCostCellAsk, type CellAskTarget } from "@/freight/components/fixed-costs/FixedCostCellAsk";
import { invoiceMenuItem, type InvoiceDocKind } from "@/freight/lib/invoiceAsk";
import { useLocale } from "@/hooks/useLocale";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";

/**
 * PROJE DETAY SATIRLARINDA SAĞ TIK — "TYRO'ya sor · Kopyala · Fatura görseli".
 *
 * ─── NEDEN AYRI BİR HOST ─────────────────────────────────────────────────
 *
 * Sabit Giderler'in `CellContextMenuHost`u `<td>` hücrelerini ve `data-*`
 * özniteliklerini tarıyor; öyle olmak ZORUNDA, çünkü orada satırlar
 * sanallaştırılmış ve React ağacında yoklar. Proje panelleri ise küçük ve
 * tam ağaçta: satırın verisi zaten elimizde, DOM'dan kazımaya gerek yok.
 * Aynı hostu zorlamak, olmayan bir sorunu çözmek için her satıra beş
 * öznitelik yazmak olurdu.
 *
 * ─── BAĞLAM SATIRIN KENDİSİDİR ───────────────────────────────────────────
 *
 * Sabit Giderler'de bağlam bir HÜCREdir ("Kolon: değer") — orada satırın
 * tamamı 13 kolon ve hangisini sorduğun belirsiz. Burada satır ZATEN tek bir
 * kaydı anlatıyor (bir fatura kalemi, bir masraf satırı), o yüzden bağlam
 * satırın tamamı: "Gerçekleşen Gider — İTHALAT BULK - NAVLUN · Masraf fişi
 * MSF-000123 · −$3.096.844". Asistan neyi sorduğunu tam olarak biliyor.
 *
 * ⚠️ FATURA GÖRSELİ ÖĞESİ YALNIZ BELGE NUMARASI OLAN SATIRDA çıkar
 * (`voucher`). Numarası olmayan bir satırda öğeyi çizmek, tıklanınca
 * asistana "hangi fişi" diye sordurtan bir vaat olurdu — `invoiceMenuItem`
 * zaten numarasızda boş dizi döndürüyor.
 */

/**
 * Sağ tık menüsü ve soru kutusu PORTALDA yaşar (`data-ask-layer`), yani
 * onları açan panelin DOM ağacının DIŞINDA. Radix'in modal Sheet'i bunu
 * iki ayrı yoldan öldürüyordu:
 *
 * 1. Modal açıkken `document.body` `pointer-events: none` alıyor; portal
 *    body'nin çocuğu olduğu için menü ÇİZİLİYOR ama tıklama altındaki
 *    arayüze geçiyordu (bildirilen hata). Çaresi katmanın kendisinde:
 *    `pointer-events-auto`.
 * 2. Menüye yapılan tıklama "dışarı tıklandı" sayılıp paneli kapatıyor,
 *    odak tuzağı da odağı geri çekiyordu. Çaresi bu muhafız.
 *
 * Panelin `SheetContent`ine spread edilir. Tip `any`, çünkü `sheet.jsx`
 * JS ve prop tipi div'e düşüyor — prop'lar `...props` ile Radix'e aynen
 * iletiliyor, sorun yalnızca TS'in gördüğü imzada.
 * (Aynı desen dosya panelinde `data-files-layer` ile yazılı.)
 */
const inAskLayer = (e: { target: EventTarget | null }) =>
  Boolean((e.target as HTMLElement | null)?.closest?.("[data-ask-layer]"))

const keepOpen = (e: { target: EventTarget | null; preventDefault: () => void }) => {
  if (inAskLayer(e)) e.preventDefault()
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const askLayerGuardProps: any = {
  onPointerDownOutside: keepOpen,
  onFocusOutside: keepOpen,
  onInteractOutside: keepOpen,
}

export interface DetailRowTarget {
  /** Menüde ve soruda görünen satır bağlamı. */
  context: string;
  /** Panoya kopyalanan ve soruya giden değer — genelde tutar. */
  value: string;
  /** Fatura/masraf fişi numarası; yoksa "Fatura görseli" çizilmez. */
  voucher?: string;
  /**
   * Belgenin TÜRÜ — "Fatura görseli" isteminin cümlesini seçer
   * (bkz. `invoiceAsk.ts`). Verilmezse "fiş" varsayılır.
   */
  kind?: InvoiceDocKind;
  /** Proje numarası — isteme `PRJ…: ` ön eki olarak girer. */
  project?: string;
  /** Şirket kodu — D365'te fiş numarası ŞİRKET BAZINDA üretilir. */
  company?: string;
  x: number;
  y: number;
}

export function useDetailRowMenu() {
  const [menu, setMenu] = React.useState<DetailRowTarget | null>(null);
  const [ask, setAsk] = React.useState<CellAskTarget | null>(null);

  /** Satıra bağlanacak `onContextMenu`. Dokunmatikte uzun basış Android'de
   *  `contextmenu` gönderiyor; iOS göndermediği için satırlara ayrıca bir
   *  "…" düğmesi GEREKMEZ — panelde satır sayısı az ve menü bir kolaylık,
   *  tek yol değil (aynı bilgi satırda zaten yazılı). */
  const open = React.useCallback(
    (e: React.MouseEvent, row: Omit<DetailRowTarget, "x" | "y">) => {
      e.preventDefault();
      e.stopPropagation();
      setMenu({ ...row, x: e.clientX, y: e.clientY });
    },
    [],
  );

  return { menu, setMenu, ask, setAsk, open };
}

export function DetailRowMenuHost({
  menu,
  setMenu,
  ask,
  setAsk,
  onSent,
}: {
  menu: DetailRowTarget | null;
  setMenu: (v: DetailRowTarget | null) => void;
  ask: CellAskTarget | null;
  setAsk: (v: CellAskTarget | null) => void;
  /** Sohbete bir şey gönderilmeden ÖNCE — panel kapansın diye. */
  onSent?: () => void;
}) {
  const { t } = useLocale();
  const accent = useBrandAccent();

  const items: ContextMenuItem[] = React.useMemo(() => {
    if (!menu) return [];
    return [
      {
        key: "ask",
        label: t("fc.ask.menuAsk"),
        icon: Robot01Icon,
        accent: accent.solid,
        onSelect: () => setAsk({ label: menu.context, value: menu.value, x: menu.x, y: menu.y }),
      },
      {
        key: "copy",
        label: t("fc.ask.menuCopy"), icon: Copy01Icon,
        done: t("fc.ask.copied"),
        onSelect: () => {
          navigator.clipboard?.writeText(menu.value);
        },
      },
      /* Fatura görseli kutu AÇMADAN doğrudan sohbete gidiyor; paneli
         kapatma sorumluluğu da bu yüzden burada. */
      ...invoiceMenuItem({
        voucher: menu.voucher,
        company: menu.company,
        project: menu.project,
        kind: menu.kind,
        t,
      }).map((item) => ({
        ...item,
        onSelect: () => {
          onSent?.();
          item.onSelect();
        },
      })),
    ];
  }, [menu, accent.solid, setAsk, t, onSent]);

  return (
    <>
      {menu && (
        <CellContextMenu x={menu.x} y={menu.y} items={items} context={menu.context} onClose={() => setMenu(null)} />
      )}
      {ask && (
        /* `contextPrefix` VERİLMEZ: `label` zaten satırın tam bağlamını
           taşıyor ve önüne "Sabit Giderler" yazmak yanlış ekranı işaret
           ederdi. */
        <FixedCostCellAsk
          target={ask}
          onClose={() => setAsk(null)}
          contextPrefix=""
          onSent={onSent}
        />
      )}
    </>
  );
}
