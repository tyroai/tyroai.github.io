/**
 * tyroEnergy sayfa kaydı — saf veri, hiçbir import'u yok. Bölümün eski adı tyroNonAgro: iç kimlikler
 * (`nonagro.view` izni, `nonagro-*` rota ve tercih anahtarları) kayıtlı veriyi bozmamak için aynı kaldı;
 * eski `/nonagro` adresleri `/energy`ye yönlenir.
 *
 * `@/access` rota izinlerini buradan okuyor ve giriş paketinde duruyor; ikon ya da bileşen
 * çekmemesi bu yüzden şart. Sidebar, arama ve komut paleti de aynı listeden beslenir.
 *
 * Üç sayfa: Overview (E.M Bakış'ın verisi), Vessel Ops (Sefer Takibi'nin verisi; ikisi de yeni
 * tasarımın deneme alanı) ve Trade'in Sabit Giderler ekranı (yalnız Energy merkezleri). Anasayfa bilerek yok. Yeni bir sayfa eklemeden önce
 * `docs/features/energy.md`'ye bak.
 */

export interface NonAgroPage {
  /** `App.jsx` PATH_TO_ID değeri. */
  id: string;
  path: string;
  labelKey: string;
}

/** Sabit Giderler. Bölüme girilen sayfa bu değildir: `lib/landing › energyHomeFor` listedeki ilk açılabileni seçer. */
export const NONAGRO_HOME = "/energy/fixed-costs";
export const NONAGRO_OVERVIEW = "/energy/overview";
export const NONAGRO_VESSELS = "/energy/vessel-ops";

/**
 * Overview bölümde görünsün mü. Kapalıyken menüde, aramada ve profildeki yerleşim seçicisinde yok;
 * adresi bölümün girişine yönlenir. Açıkken yalnız E.M Bakış izni olan görür (`ROUTE_ALSO`).
 */
// DEMO: tyroEnergy'nin özet ve sefer ekranları kaynakta henüz veriye bağlı değil; demoda yalnız Sabit Giderler.
export const ENERGY_OVERVIEW_ENABLED = false;

/**
 * Overview'un verisi bağlı mı. Şimdilik HAYIR (istek üzerine): ekran, iki görünüm ve etkileşim aynı,
 * rakamlar boş gelir ve başlıkta "Veriler henüz bağlanmadı" yazar (`overview/blank.ts`).
 */
export const ENERGY_OVERVIEW_DATA = false;

/**
 * Vessel Ops'un verisi bağlı mı. Şimdilik HAYIR (istek üzerine, Overview gibi): üç görünüm, harita
 * ve etkileşim aynı, sefer listesi boş gelir ve başlıkta "Veriler henüz bağlanmadı" yazar.
 */
export const ENERGY_VESSELS_DATA = false;

const OVERVIEW_PAGE: NonAgroPage = { id: "nonagro-overview", path: NONAGRO_OVERVIEW, labelKey: "nav.energyOverview" };
const VESSELS_PAGE: NonAgroPage = { id: "nonagro-vessels", path: NONAGRO_VESSELS, labelKey: "nav.vessels" };
const FIXED_COSTS_PAGE: NonAgroPage = { id: "nonagro-fixed-costs", path: NONAGRO_HOME, labelKey: "nav.fixedCosts" };

export const NONAGRO_PAGES: readonly NonAgroPage[] = [FIXED_COSTS_PAGE];

/** İzin eşlemesi kapalı sayfayı da taşır: bilinmeyen rota `canOpenRoute`ta "açık" sayılır. */
export const NONAGRO_ROUTE_IDS: readonly string[] = [OVERVIEW_PAGE.id, VESSELS_PAGE.id, FIXED_COSTS_PAGE.id];

/** tyroEnergy adresi mi (`/energy`, eski `/nonagro`) — uygulama seçiminin tek kaynağı (`lib/appScope`). */
export function isNonAgroPath(pathname: string): boolean {
  return ["/energy", "/nonagro"].some((root) => pathname === root || pathname.startsWith(`${root}/`));
}
