import { CENTER_PARENT } from "@/freight/lib/definitions/definitionsState";

/**
 * ÜST MALİYET MERKEZİ — merkezlerin ağaçtaki ebeveyni (Sabit Giderler'in ağaçlarında "TRADING CO"
 * başlığı). Eşleme kodda değil, `tyro_TradeCostCenter.tyro_ParentGroup`ta.
 *
 * ⚠️ ANAHTAR KANONİK ADDIR, ham ERP adı değil. Kapsam listesi aynı merkezi
 * eski ve yeni adıyla İKİ KEZ taşıyor (CIBUTI ↔ DJIBOUTI - OPERATIONS,
 * PAPER TRADE ↔ BRAZIL - PAPER TRADING…). Eşleme ham ada yazılsaydı bir
 * merkezin yarısı grubun içinde yarısı dışında kalırdı. Gruplama
 * anahtarları (`fixedCostsPnl.centerKey`, `budgetGroups`) zaten
 * `costCenterLabel`ten geçiyor; bu tablo da onun çıktısını okur.
 *
 * ⚠️ BU BİR GÖRÜNÜM KATMANIDIR. Dataverse sorgusunun kapsamı
 * (`REPORT_COST_CENTERS`), erişim politikası (`COST_CENTER_ACCESS` — ham
 * adla çalışır) ve `CostCenter` tipi bundan ETKİLENMEZ. Bir kullanıcı
 * grubun yalnızca bir merkezine yetkiliyse grup satırı yalnız o merkezin
 * toplamını gösterir; bu doğrudur, çünkü grup satırı çocuklarından
 * hesaplanır — ayrı bir sorgudan değil.
 *
 * Gruba girmeyen merkez üst kademede TEK BAŞINA durur: gizlenmez,
 * "DİĞER" gibi uydurma bir kovaya da atılmaz.
 */

/** Grup adı — ekranda göründüğü gibi. Çeviri YOK: merkez adları ERP'nin
 *  kendi adlandırması ve tablonun her yerinde İngilizce basılıyor. Uyarı postası Trading Co
 *  merkezlerini bu adla ayırır (`scripts/alerts-mail/split.mjs`). */
export const TRADING_CO = "TRADING CO";

/** Bir merkezin üst merkezi; yoksa `null` (kendi başına üst kademede durur). */
export function costCenterParent(canonical: string): string | null {
  return CENTER_PARENT.get(canonical.trim().toUpperCase()) ?? null;
}

/**
 * Merkez listesini üst merkezlere böler — SIRAYI KORUYARAK.
 *
 * Çağıran zaten sıralanmış bir liste veriyor (dönem bütçesi azalan ya da
 * kullanıcının seçtiği kolon). Grup, ÜYELERİNİN ilk göründüğü yerde
 * doğar; böylece sıralama kararı gruba da uygulanmış olur ve grup
 * listenin başına ya da sonuna zıplamaz.
 */
export function groupByParent<T>(
  items: readonly T[],
  canonicalOf: (item: T) => string,
): Array<{ kind: "group"; name: string; items: T[] } | { kind: "item"; item: T }> {
  const out: Array<{ kind: "group"; name: string; items: T[] } | { kind: "item"; item: T }> = [];
  const groups = new Map<string, { kind: "group"; name: string; items: T[] }>();
  for (const item of items) {
    const parent = costCenterParent(canonicalOf(item));
    if (!parent) {
      out.push({ kind: "item", item });
      continue;
    }
    let g = groups.get(parent);
    if (!g) {
      g = { kind: "group", name: parent, items: [] };
      groups.set(parent, g);
      out.push(g);
    }
    g.items.push(item);
  }
  return out;
}
