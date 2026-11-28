import Invoice01Icon from "@hugeicons/core-free-icons/Invoice01Icon";
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus";
import type { ContextMenuItem } from "@/freight/components/common/CellContextMenu";

/**
 * "Fatura görseli" — bir fiş satırının sağ tık menüsündeki dördüncü eylem.
 *
 * Hücre sorularından (`FixedCostCellAsk`) farkı: kullanıcı bir şey YAZMAZ.
 * Soru zaten belli — "bu fişin faturasını göster" — ve bir kutu açıp
 * kullanıcıyı yazdırmak, tek tıkla bitecek bir işe iki adım eklerdi. Bu
 * yüzden istem hazır kurulur ve DOĞRUDAN gönderilir.
 *
 * FİŞ NUMARASI TEK BAŞINA YETMEZ: D365'te fiş numarası ŞİRKET BAZINDA
 * üretilir, yani aynı numara birden fazla tüzel kişilikte olabilir. İstem
 * şirketi de taşır; taşımasaydı asistan "hangi şirket" diye geri sorardı ve
 * tek tıklık iş yine iki adıma çıkardı.
 *
 * Gönderim `setPendingAsk` ile OTOBÜSE PARK EDİLİR, doğrudan atılmaz: sohbet
 * o an mount edilmemiş olabilir (dock açılışta mount ediyor) ve olmayan bir
 * dinleyiciye atılan olay kaybolur. Ajan ADLA verilir ("tyro trader") —
 * katalog satırının GUID'i dev/prod Dataverse'te farklı.
 */
export function requestInvoiceImage({
  voucher,
  company,
  project,
  prompt,
}: {
  voucher: string;
  company?: string;
  /**
   * Proje numarası — istemin başına `PRJ0213123: ` diye yazılır.
   *
   * Aynı sipariş/masraf numarası ERP'de birden fazla projede geçebiliyor;
   * proje kodu asistanın doğru kaydı tek turda bulmasını sağlıyor. Sabit
   * Giderler'in fiş satırlarında proje YOKTUR ve o şablon yer tutucuyu hiç
   * taşımaz, yani orada cümle aynen kalır.
   */
  project?: string;
  /** Çevrilmiş istem şablonu: `{project}`, `{voucher}` ve `{company}` yer tutuculu. */
  prompt: string;
}): void {
  const text = prompt
    // Proje bilinmiyorsa ön ek ayracıyla birlikte silinir; cümle baştaki
    // iki noktayla başlamaz.
    .replace(/\{project\}:\s*/, project ? `${project}: ` : "")
    .replace("{voucher}", voucher)
    // Şirket bilinmiyorsa yer tutucu boş kalır ve cümlede parantez içinde bir
    // boşluk bırakmaz: şablonun şirket kısmı ayraçla birlikte silinir.
    .replace(/\s*\(\{company\}\)/, company ? ` (${company})` : "")
    .replace("{company}", company ?? "");
  setPendingAsk({ question: text.trim(), agent: "tyro trader" });
  // `context` VERİLMEZ: ChatScreen bağlamı `${context}: ${question}` diye
  // birleştiriyor ve bu istem zaten tam bir cümle — "Sabit Giderler: ..."
  // öneki onu emir cümlesi olmaktan çıkarırdı.
  requestOpenChat();
}

/**
 * Menü öğesi — üç yüzey de aynısını kullanır (Gerçekleşen tablosunun sağ
 * tıkı, onun dokunmatik "…" menüsü ve P&L'in hareket kuyusu). Kopyalansaydı
 * üç yerde üç farklı istem yazılmaya başlardı.
 */
/**
 * Belgenin TÜRÜ — istemin cümlesini bu seçer.
 *
 * Sebebi: aynı menü dört ayrı yerden açılıyor ve hepsine "fiş" demek
 * yanlıştı. Satış satırında "fiş" diye sorulan numara aslında bir satış
 * siparişi ya da satış faturası; asistan onu fiş defterinde arayıp
 * bulamazdı.
 *
 * Sipariş ile fatura da AYRI: detay satırı numarayı `invoiceNo || orderNo`
 * sırasıyla taşıyor, yani çoğu satırda elde olan bir FATURA numarası.
 * Hepsine "sipariş" demek, doğru türü söyleyip yanlış numarayı vermek
 * olurdu.
 */
export type InvoiceDocKind =
  | "salesOrder"
  | "salesInvoice"
  | "purchaseOrder"
  | "purchaseInvoice"
  | "expense"
  /** Varsayılan — Sabit Giderler'in fiş satırları. */
  | "voucher";

/** Tür → istem anahtarı. `voucher` eski anahtarı korur (metin değişmedi). */
const PROMPT_KEY: Record<InvoiceDocKind, string> = {
  salesOrder: "fc.ask.invoicePrompt.salesOrder",
  salesInvoice: "fc.ask.invoicePrompt.salesInvoice",
  purchaseOrder: "fc.ask.invoicePrompt.purchaseOrder",
  purchaseInvoice: "fc.ask.invoicePrompt.purchaseInvoice",
  expense: "fc.ask.invoicePrompt.expense",
  voucher: "fc.ask.invoicePrompt",
};

export function invoiceMenuItem({
  voucher,
  company,
  project,
  kind = "voucher",
  t,
}: {
  voucher: string | undefined;
  company: string | undefined;
  project?: string;
  kind?: InvoiceDocKind;
  t: (key: string) => string;
}): ContextMenuItem[] {
  if (!voucher) return [];
  return [
    {
      key: "invoice",
      label: t("fc.ask.menuInvoice"),
      icon: Invoice01Icon,
      separatorBefore: true,
      onSelect: () =>
        requestInvoiceImage({ voucher, company, project, prompt: t(PROMPT_KEY[kind]) }),
    },
  ];
}
