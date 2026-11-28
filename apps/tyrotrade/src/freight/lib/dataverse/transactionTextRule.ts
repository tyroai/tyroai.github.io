import type { DataverseClient } from "@/freight/lib/dataverse/client";
import { EXPENSE_ACCOUNT_MAP } from "@/freight/data/expenseAccounts";
import { VIRMAN_EXEMPT } from "@/freight/lib/definitions/definitionsState";

/**
 * Hareket metninde bu kelimelerden biri geçen satır rapora GİRMEZ.
 *
 * Yansıtma ve virman çoğu zaman gerçek gider değildir: biri masrafı başka bir
 * şirkete ya da projeye aktarır, diğeri hesaplar arasında para taşır. İkisi
 * de aynı parayı ikinci kez sayarak toplamı şişirir.
 *
 * Karşılaştırma ham metinle DEĞİL, katlanmış metinle yapılır. Sebebi Türkçe:
 * veride hem "…faiz yansıtması" (noktalı ı) hem "YANSITMA FATURASI" (noktasız)
 * geçiyor — ikisi de canlı ortamda ölçüldü. Dataverse'ün `contains`'i
 * büyük/küçük harfe duyarsızdır ama ı ile i'yi BİRLEŞTİRMEZ, dolayısıyla tek
 * bir sunucu tarafı süzgeç iki yazımı birden yakalayamaz. Dört harfi de tek
 * forma indirip istemcide bakmak hem kayıpsız hem de okunur.
 */
const EXCLUDED_TEXT_TERMS = ["yansitma", "virman"] as const;

/**
 * Virman/yansıtma elemesinden MUAF fişler — tek tek, adıyla (`tyro_TradeVoucherRule`, tür = Transfer
 * Exempt; büyük harfle tutulur). ⚠️ KURAL DEĞİL, İSTİSNA listesi: her satır o fişin ölçülmüş
 * gerekçesiyle girer; genel bir "eksi virmanları say" kuralı denendi ve geri alındı. Gerekçeler ve
 * tutarlar: `docs/features/sabit-giderler.md`.
 */
const EXCLUDED_TEXT_EXEMPT_VOUCHERS: ReadonlySet<string> = VIRMAN_EXEMPT;

/**
 * PEŞİN ÖDENMİŞ GİDERDEN AKTARIM — virman elemesinin tek KURAL istisnası.
 *
 * Birkaç ayı kapsayan toplu fatura önce 180 (peşin ödenmiş gider / gelecek
 * aylara ait giderler) hesabına yazılıyor, her ay sonu o ayın payı
 * "… nolu gider tahakkuk virmanı" fişiyle gider hesabına aktarılıyor. 180
 * raporun kapsamında değil, yani gider İLK KEZ bu aktarımla doğuyor; metni
 * "virman" dediği için atılınca hiçbir yerde sayılmıyordu.
 *
 * Kural dar: metin "virman" diyor, "yansıtma" DEMİYOR ve aynı fişte 180
 * hesabına yazılmış bir satır var. Gider hesapları arasındaki düzeltme
 * virmanları ve yansıtmalar eskisi gibi elenir.
 */
export const PREPAID_ACCOUNT_PREFIX = "180.";

const LINE_SET = "mserp_generaljournalaccountentrybientities";
const CHUNK = 50;

/** Noktalı/noktasız i ayrımını siler: İ, I, ı, i → i, sonra küçült. */
function foldTr(v: string): string {
  return v.replace(/[İIıi]/g, "i").toLowerCase();
}

/** Hareket metni rapor dışı bırakılan kelimelerden birini içeriyor mu? */
export function isExcludedTransactionText(text: string): boolean {
  if (!text) return false;
  const folded = foldTr(text);
  return EXCLUDED_TEXT_TERMS.some((term) => folded.includes(term));
}

/** Metin "virman" diyor ama "yansıtma" demiyor mu — aktarım kuralı yalnız bunlara bakar. */
export function isVirmanOnly(text: string): boolean {
  const folded = foldTr(text ?? "");
  return folded.includes("virman") && !folded.includes("yansitma");
}

/**
 * Satır metni yüzünden rapordan atılır mı?
 *
 * @param fromPrepaid satırın fişinde 180 hesabına yazılmış satır var mı
 *   (`fetchPrepaidTransferIds`).
 */
export function excludesByText(text: string, voucher: string, fromPrepaid: boolean): boolean {
  if (!isExcludedTransactionText(text)) return false;
  if (EXCLUDED_TEXT_EXEMPT_VOUCHERS.has(voucher.trim().toUpperCase())) return false;
  return !(fromPrepaid && isVirmanOnly(text));
}

interface LineLike {
  mserp_generaljournalentry_bigint?: number | string;
  mserp_ledgeraccount?: string;
  mserp_text?: string;
}

/**
 * Katalogdaki bir hesaba yazılmış "virman" satırı taşıyan fişlerden (GJE
 * RecId) 180 hesabına da satırı olanlar.
 *
 * Yalnız aday fişler sorulur — çoğu dilimde aday yoktur ve hiç istek
 * atılmaz. Sorgu düşerse hata yukarı çıkar (sessizce eski kurala dönmek,
 * aynı ayı iki açılışta iki farklı toplamla göstermek olurdu).
 */
export async function fetchPrepaidTransferIds(
  client: DataverseClient,
  lines: readonly LineLike[],
  headers: { has(id: string): boolean },
): Promise<Set<string>> {
  const ids = [
    ...new Set(
      lines
        .filter(
          (l) =>
            isVirmanOnly(l.mserp_text ?? "") &&
            EXPENSE_ACCOUNT_MAP.has((l.mserp_ledgeraccount ?? "").split("|")[0]),
        )
        .map((l) => String(l.mserp_generaljournalentry_bigint ?? ""))
        .filter((id) => id && headers.has(id)),
    ),
  ];
  const out = new Set<string>();
  for (let i = 0; i < ids.length; i += CHUNK) {
    const list = ids.slice(i, i + CHUNK).map((id) => `'${id.replace(/'/g, "''")}'`).join(",");
    const res = await client.listAll<{ mserp_generaljournalentry_bigint?: number | string }>(LINE_SET, {
      $select: "mserp_generaljournalentry_bigint",
      $filter:
        `Microsoft.Dynamics.CRM.In(PropertyName='mserp_generaljournalentry_bigint',PropertyValues=[${list}])` +
        ` and startswith(mserp_ledgeraccount,'${PREPAID_ACCOUNT_PREFIX}')`,
    });
    for (const r of res.value) {
      if (r.mserp_generaljournalentry_bigint != null) out.add(String(r.mserp_generaljournalentry_bigint));
    }
  }
  return out;
}
