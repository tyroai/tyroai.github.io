import { ENTITY_SETS } from "@/freight/lib/dataverse/refreshAll";
import { refreshStepLabel } from "@/freight/lib/dataverse/refreshStepLabels";
import { listCacheSnapshots } from "@/freight/lib/storage/entityCache";
import { startRefreshToast } from "@/lib/refreshToast";
import { refreshErrorToastProps } from "@/freight/lib/dataverseErrorExplain";

/**
 * Ayna yenilemesinin TEK koşucusu.
 *
 * Üç yerden tetikleniyor: girişten sonra FreightAutoRefresh, sayfalardaki
 * tazelik şeridinin Yenile düğmesi ve hata toast'ındaki "Tekrar dene".
 * Üçü de buradan geçer, çünkü iki yenilemenin AYNI ANDA koşması Dataverse'e
 * çifte tur atmak ve iki toast'ın üst üste binmesi demekti — modül
 * düzeyindeki `running` sözü bunu yapısal olarak engelliyor: koşarken gelen
 * ikinci çağrı yeni bir tur açmaz, sürmekte olanın sözünü alır.
 *
 * Başarısızlıkta OTOMATİK tekrar yok (bilinçli — CLAUDE.md'deki karar):
 * kısmi önbellekler yerinde kalır ve işe yarar. Ama kullanıcı artık çaresiz
 * de değil: hata toast'ı "Tekrar dene" taşıyor ve sekme-başına-bir-kez
 * bayrağı temizleniyor ki sonraki açılış otomatik yenilemeyi yeniden
 * denesin — eskiden tek ağ hıçkırığı, sekme ömrü boyunca bir daha hiç
 * denenmemek demekti.
 */

/** FreightAutoRefresh'in sekme bayrağı — başarısızlıkta geri silinir. */
// Sekme başına bayrak; ayna sürümü değişince (idbCache VERSION) adı da değişir ki "Yeniden yükle"
// ile güncellenen açık sekme boş aynayla kalmasın, otomatik yenileme bir kez daha çalışsın.
export const AUTO_REFRESH_FLAG_KEY = "tyrotrade-freight-autorefresh-v3";

/** Sefer Takibi ve E.M Bakış'ı dolduran çekirdek kümeler. */
/** Ayna bu süreden gençse "taze": girişteki otomatik yenileme atlar, şerit kehribara dönmez. Tek tanım. */
export const MIRROR_FRESH_MS = 60 * 60 * 1000;

export const CORE_SETS = [ENTITY_SETS.projects, ENTITY_SETS.ship, ENTITY_SETS.lines];

/**
 * Çekirdeğin EN ESKİ damgası — "veri ne kadar taze" sorusunun dürüst cevabı.
 * En yeniye bakmak, tek kümesi taze olan bayat bir aynayı taze gösterirdi.
 * Kümelerden biri hiç yoksa null: "bilmiyorum", "şimdi" değil.
 */
export function coreMirrorFetchedAt(): string | null {
  const stamps = new Map(listCacheSnapshots().map((s) => [s.entitySet, s.fetchedAt]));
  let oldest: string | null = null;
  let oldestMs = Infinity;
  for (const set of CORE_SETS) {
    const at = stamps.get(set);
    if (!at) return null;
    const parsed = Date.parse(at);
    if (!Number.isFinite(parsed)) return null;
    if (parsed < oldestMs) {
      oldestMs = parsed;
      oldest = at;
    }
  }
  return oldest;
}

type Translate = (key: string, vars?: Record<string, unknown>) => string;

let running: Promise<void> | null = null;

/** Şerit düğmesi "çalışıyor" durumunu buradan okur. */
export function isMirrorRefreshRunning(): boolean {
  return running != null;
}

/** Otomatik denemeler arası en kısa süre: düşen bir yenileme, her sayfa girişinde hata bildirimi
 *  açmasın. Tekrar denemenin bilinçli yolu Yenile düğmesi ve bildirimdeki "Tekrar dene". */
const AUTO_RETRY_GAP_MS = 10 * 60 * 1000;
let lastAutoAt = 0;

/**
 * Sayfaya girişte (ve sekmeye dönüşte) çağrılır: ayna `MIRROR_FRESH_MS`ten (1 saat) eskiyse
 * kendiliğinden yenilenir, değilse dokunulmaz — veri o süre boyunca yerelden okunur. Yenile
 * düğmesi bu kuralın dışında, her basışta yeniler.
 *
 * Ayna hiç yoksa (damga null) atlanır: boş aynayı girişteki `FreightAutoRefresh` ve sayfanın
 * kendi "veri yenile" ekranı karşılıyor. Başlattıysa yenilemenin sözünü, başlatmadıysa null
 * döner. `now` sınama için.
 */
export function autoRefreshIfStale(t: Translate, now: number = Date.now()): Promise<void> | null {
  if (running) return null;
  const stamp = coreMirrorFetchedAt();
  if (!stamp) return null;
  const at = Date.parse(stamp);
  if (!Number.isFinite(at) || now - at <= MIRROR_FRESH_MS) return null;
  if (now - lastAutoAt < AUTO_RETRY_GAP_MS) return null;
  lastAutoAt = now;
  return runMirrorRefresh(t);
}

export function runMirrorRefresh(t: Translate): Promise<void> {
  if (running) return running;

  const refreshToast = startRefreshToast({ title: t("freight.autoRefresh.loading") });

  running = (async () => {
    // Yeni entity'lerle yenileme ayrı parçada: girişten sonra iner, ilk boyamayı büyütmez.
    const { refreshMirror } = await import("@/freight/lib/dataverse/v2/refreshV2");
    const result = await refreshMirror((p) =>
      refreshToast.progress({
        label: refreshStepLabel(p.label, t),
        step: p.step,
        totalSteps: p.totalSteps,
      }),
    );

    if (result.ok) {
      refreshToast.success({
        title: t("freight.autoRefresh.done"),
        detail: t("freight.autoRefresh.doneDetail")
          .replace("{count}", String(result.projectCount ?? 0))
          .replace("{seconds}", (result.durationMs / 1000).toFixed(1)),
      });
      return;
    }

    // Bayrağı geri sil: bu sekme başaramadı, bir sonraki sekme/yenileme
    // otomatik turu yeniden hak ediyor.
    try {
      sessionStorage.removeItem(AUTO_REFRESH_FLAG_KEY);
    } catch {
      /* okunamayan storage — otomatik tur zaten atlanacak */
    }
    refreshToast.error({
      ...refreshErrorToastProps(
        t("freight.autoRefresh.failed").replace("{label}", refreshStepLabel(result.failedStep, t)),
        result.errorMessage,
        t,
      ),
      action: {
        label: t("freight.autoRefresh.retry"),
        onClick: () => {
          void runMirrorRefresh(t);
        },
      },
    });
  })().finally(() => {
    running = null;
  });

  return running;
}
