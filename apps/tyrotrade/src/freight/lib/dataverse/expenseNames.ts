import { getDataverseClient } from "./index";

/**
 * Masraf kodu → masraf adı.
 *
 * Tahmini gider satırları (`mserp_tryaiotherexpenseentities`) yalnızca
 * `mserp_tryexpensetype` taşıyor ve orada çoğu zaman bir KOD var ("710002").
 * Gerçekleşen giderde bu sorun yok: o satırlar adı `mserp_expensename` ile
 * birlikte geliyor. Adı `mserp_paxexpensesetupentities` tablosundan getirip
 * iki tarafı aynı dile getiriyoruz.
 *
 * Ölçümle gelen üç kural (2026-08-20):
 *
 *  • **Ad ŞİRKETE bağlı.** `710002` kodunun iki farklı adı var: 66 şirkette
 *    "SATINALMA - BİLGİ İŞLEM GİDERİ", 1 şirkette "BİLGİ İŞLEM GİDERİ". Bu
 *    yüzden anahtar (şirket, kod) çiftidir, tek başına kod değil.
 *  • **Harf durumu farklı.** Gemi satırındaki şirket kodu BÜYÜK ("DTRK"),
 *    masraf tablosundaki `mserp_dataareaid` küçük ("dtrk"). Karşılaştırma
 *    küçük harfe indirilerek yapılır, yoksa hiçbir eşleşme bulunmaz.
 *  • **Her değer kod DEĞİL.** 240 farklı `mserp_tryexpensetype` değerinin
 *    bir kısmı zaten okunur ad: "Operasyonel giderler" (140 satır),
 *    "Freight" (116). Bunlar aranmaz, olduğu gibi gösterilir — aranırsa
 *    boş döner ve elimizdeki okunur metni kaybederiz.
 *
 * Tablo BÜYÜK: 90 şirkette 101.645 satır. Tamamını önbelleğe almak söz
 * konusu değil (proje satırları 3.286 satırla bile depolama sınırını
 * zorluyor). Bu yüzden yalnızca EKRANDA GEREKEN çiftler, kod listesi
 * parçalanarak ve şirket filtresi eklenerek çekilir; sonuç modül
 * belleğinde birikir, aynı çift ikinci kez sorulmaz.
 */

const SETUP_SET = "mserp_paxexpensesetupentities";

/**
 * İki anahtar tutulur:
 *   `sirket::kod` — şirketiyle birlikte bulunan ad (tercih edilen)
 *   `::kod`       — yalnızca koda göre bulunan İLK ad (yedek)
 * Bulunamayanlar `null` yazılır ki aynı çift tekrar tekrar sorulmasın.
 */
const cache = new Map<string, string | null>();

/**
 * Yeni entity'lerin (TRYAIProjEstExpenseEntity, TRYAIProjRealizedExpenseEntity)
 * taşıdığı adlar önbelleğe yazılır; ekran bu kodlar için ayrıca sormaz. Koda
 * göre anahtara yazılır ve ilk ad kalır — `loadExpenseNames`in yedek kuralı.
 */
export function primeExpenseNames(entries: Array<{ code: string; name: string }>): void {
  for (const { code, name } of entries) {
    const c = (code ?? "").trim();
    const n = (name ?? "").trim();
    if (c && n && !cache.get(`::${c}`)) cache.set(`::${c}`, n);
  }
}

/** Sayı gibi görünen değer bir KODDUR; gerisi zaten addır. */
export function isExpenseCode(value: string | null | undefined): boolean {
  const v = (value ?? "").trim();
  return v.length > 0 && /^\d+$/.test(v);
}

function keyOf(company: string, code: string): string {
  return `${(company ?? "").trim().toLowerCase()}::${code.trim()}`;
}

const SELECT = "mserp_dataareaid,mserp_expenseid,mserp_name";

/** URL uzunluğu güvenli kalsın diye kod listesi parçalanır. */
const CODE_CHUNK = 50;

function esc(v: string): string {
  return v.replace(/'/g, "''");
}

function orClause(field: string, values: string[]): string {
  return `(${values.map((v) => `${field} eq '${esc(v)}'`).join(" or ")})`;
}

function absorb(rows: Record<string, unknown>[]): void {
  for (const row of rows) {
    const company = String(row.mserp_dataareaid ?? "").trim().toLowerCase();
    const code = String(row.mserp_expenseid ?? "").trim();
    const name = String(row.mserp_name ?? "").trim();
    if (!code || !name) continue;
    // İLK kayıt kazanır — hem şirketli hem koda göre yedek anahtarda.
    if (company && !cache.has(`${company}::${code}`)) cache.set(`${company}::${code}`, name);
    if (!cache.has(`::${code}`)) cache.set(`::${code}`, name);
  }
}

/**
 * Sunucuda TEKİLLEŞTİRİLMİŞ arama.
 *
 * `$apply=filter(...)/groupby(...)` kullanılıyor, düz `$filter` değil. Sebebi
 * performans: tablo 90 şirkette 101.645 satır ve tek bir masraf kodu 90
 * satır döndürebiliyor. Bize kod başına BİR ad yettiği için tekilleştirmeyi
 * sunucuya yaptırıyoruz — 240 kodluk bir sorgu binlerce satır yerine birkaç
 * yüz satır dönüyor. Yerelde ilk geleni alıyoruz.
 */
async function applyLookup(codes: string[], companyClause?: string): Promise<void> {
  const client = getDataverseClient();
  const group = companyClause
    ? "(mserp_dataareaid,mserp_expenseid,mserp_name)"
    : "(mserp_expenseid,mserp_name)";
  for (let i = 0; i < codes.length; i += CODE_CHUNK) {
    const chunk = codes.slice(i, i + CODE_CHUNK);
    const filter = companyClause
      ? `${companyClause} and ${orClause("mserp_expenseid", chunk)}`
      : orClause("mserp_expenseid", chunk);
    try {
      const res = await client.list<Record<string, unknown>>(SETUP_SET, {
        $apply: `filter(${filter})/groupby(${group})`,
      });
      absorb(res.value);
    } catch (err) {
      // F&O sanal entity'leri `$apply`'ı her zaman kabul etmiyor (bu repoda
      // benzer sürprizler belgeli: `groupby` datetime'da reddediliyor,
      // `$select` var olmayan alanda 400 dönüyor). Reddedilirse düz filtreye
      // düşülür: daha çok satır iner ama özellik ÇALIŞIR. Sessizce boş
      // dönmek, kullanıcıya "ad yok" yalanını söylerdi.
      console.warn("[expenseNames] $apply reddedildi, düz filtreye düşülüyor", err);
      const res = await client.list<Record<string, unknown>>(SETUP_SET, {
        $filter: filter,
        $select: SELECT,
      });
      absorb(res.value);
    }
  }
}

/**
 * Eksik olan kodları çeker ve önbelleğe yazar.
 *
 * İKİ AŞAMA, çünkü şirketle eşleşme her zaman mümkün değil: tahmini gider
 * satırı şirket TAŞIMIYOR (ölçüldü — entity'de `mserp_dataareaid` alanı yok),
 * şirket PROJEDEN geliyor ve proje şirketi o kodu kendi hesap planında
 * tanımlamamış olabilir.
 *   1. Şirket + kod. Bulursak en doğrusu bu: aynı kodun şirkete göre farklı
 *      adı olabiliyor (ölçüldü: 710002 → 66 şirkette bir ad, 1 şirkette
 *      başka).
 *   2. Kalanlar için yalnızca kod, ilk satır. Kodu çıplak göstermektense
 *      başka bir şirketin adını göstermek daha iyi — kod aynı, ad neredeyse
 *      her zaman aynı.
 *
 * @returns yeni bir şey öğrenildiyse `true` — çağıran yeniden çizebilir.
 */
export async function loadExpenseNames(
  pairs: { company: string; code: string }[]
): Promise<boolean> {
  // `has`, `get(...) == null` DEĞİL.
  //
  // Aşağıdaki döngü, hiçbir yolla bulunamayan kodu `null` DEĞERİYLE
  // işaretliyor — amacı "bunu bir daha sorma". Ama kontrol `get(...) == null`
  // dediği sürece o işaret hiçbir işe yaramıyordu: `get` hem "kayıt yok" hem
  // "kayıt var ama değeri null" durumunda `null` döner, yani adı olmayan her
  // kod HER proje değişiminde yeniden sorgulanıyordu. `has` ikisini ayırır.
  const missing = pairs.filter(
    (p) =>
      isExpenseCode(p.code) &&
      !cache.has(keyOf(p.company, p.code)) &&
      !cache.has(`::${p.code.trim()}`)
  );
  if (missing.length === 0) return false;

  const codes = [...new Set(missing.map((p) => p.code.trim()))];
  const companies = [
    ...new Set(missing.map((p) => p.company).filter(Boolean).map((c) => c.trim().toLowerCase())),
  ];

  if (companies.length > 0) {
    /* ⚠️ `mserp_dataareaid` BİR LOOKUP (hedefi `cdm_company`) ve burada
       `groupby(...)` PROJEKSİYONUNA giriyor. Okuma istemcimiz her istekte
       `Prefer: odata.include-annotations="…FormattedValue"` gönderdiği için
       Dataverse lookup'ın görünen adını üretmeye kalkıyor ve
       `prvReadcdm_company` yetkisi olmayan kullanıcıda TÜM sorgu 403 ile
       düşüyor — 2026-08-26'da bütçe sorgusunda ölçülen tuzağın aynısı.
       O tur `budgetCosts.ts` ve `plannedCosts.ts` düzeltildi, BURASI
       atlanmıştı.

       Şirket kırılımı yalnız bir NETLEŞTİRME: aynı masraf kodu birden fazla
       şirkette varsa doğru adı seçmeye yarıyor. Bu yüzden düşmesi ÖLÜMCÜL
       DEĞİL — hata yutulur ve hemen aşağıdaki şirketsiz tur zaten tüm
       kodları çözer. Yetkisi olan kullanıcıda davranış aynen eskisi gibi.

       Kalıcı çözüm, bu entity'de düz metin kardeşi (`mserp_trydataareaid`)
       varsa ona geçmektir; F&O tarafında doğrulanmadan alan adı
       varsayılmadı. */
    try {
      await applyLookup(codes, orClause("mserp_dataareaid", companies));
    } catch (err) {
      console.warn(
        "[expenseNames] şirket kırılımlı arama düştü (muhtemelen cdm_company yetkisi), şirketsiz tura düşülüyor",
        err,
      );
    }
  }
  const unresolved = codes.filter((c) => cache.get(`::${c}`) == null);
  if (unresolved.length > 0) {
    await applyLookup(unresolved);
  }

  // Hiçbir yolla bulunamayanlar işaretlenir, yoksa her açılışta yeniden
  // sorulur.
  for (const p of missing) {
    const k = keyOf(p.company, p.code);
    if (!cache.has(k)) cache.set(k, null);
    const ck = `::${p.code.trim()}`;
    if (!cache.has(ck)) cache.set(ck, null);
  }
  return true;
}

/**
 * Gösterilecek etiket. Sıra: şirketli ad → koda göre ilk ad → değerin
 * kendisi.
 *
 * Kodu ADIN YERİNE geçirmez, ad yoksa kodu gösterir — boş bir satır ya da
 * "—" göstermek, kullanıcının elindeki tek tanımlayıcıyı da almak olurdu.
 */
export function expenseLabel(company: string, value: string | null | undefined): string {
  const v = (value ?? "").trim();
  if (!v) return "";
  if (!isExpenseCode(v)) return v;
  return cache.get(keyOf(company, v)) ?? cache.get(`::${v}`) ?? v;
}
