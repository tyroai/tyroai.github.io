import { CBOT_ROUTE_IDS } from "@/cbot/routes";
import { NONAGRO_ROUTE_IDS } from "@/nonagro/routes";

/**
 * İzin sözlüğü — uygulamanın kısıtlanabilen YÜZEYLERİ.
 *
 * Kişi yok, isim yok: burada yalnızca "neye izin veriliyor" tanımlıdır.
 * Kim izinli, yetki tablosunun işi (`securityTable.ts`). Bu ayrım olmadan bir sayfa eklemek
 * elli kişilik bir listeye dokunmak anlamına gelirdi.
 *
 * Sayfa izinleri rota kimlikleriyle (`App.jsx`'teki PATH_TO_ID) BİREBİR
 * aynı adı taşır — bir sayfayı korumak `ROUTE_PERMISSION`a bir satır
 * yazmak kadar olsun diye.
 */

export const PERMISSIONS = {
  /** E.M Bakış (`/em-overview`) — okuma. */
  EM_OVERVIEW_VIEW: "em-overview.view",
  /** Sefer Takibi (`/vessels`) — okuma. */
  VESSELS_VIEW: "vessels.view",
  /**
   * Sefer Takibi — gemi-ilişki satırını DEĞİŞTİRME (ödeme durumu + dokuz
   * kilometre taşı tarihi). Uygulamanın ERP'ye yazan tek yüzeyi;
   * `writeClient.ts`'in beyaz listesi neyin yazılabildiğini, bu izin
   * kimin yazabildiğini söyler.
   */
  VESSELS_EDIT: "vessels.edit",
  /**
   * Sabit Giderler (`/fixed-costs`) — sayfaya giriş.
   *
   * Satır kapsamı AYRI bir sorudur: bu izin sayfayı açar, hangi maliyet
   * merkezlerinin satırlarının görüneceğini `costCenters` kapsamı belirler
   * (bkz. `resolve.ts`). İkisi bilinçli olarak ayrı: dokümanda sayfanın
   * tamamına yetkili 8 kişi ile yalnız kendi merkezini gören kişiler iki
   * farklı kümedir.
   */
  FIXED_COSTS_VIEW: "fixed-costs.view",
  /** Projeler (`/data`) — okuma ve aynayı yenileme. */
  DATA_VIEW: "data.view",
  /**
   * tyroCbot bölümü (`/cbot/*`) — okuma. `EXPLICIT_ONLY_PERMISSIONS`'ta: yönetici
   * kısayolu bu izni VERMEZ, yalnız `cbotViewer` rolündekiler taşır.
   */
  CBOT_VIEW: "cbot.view",
  /**
   * tyroEnergy bölümü (`/energy/*`, eski adı tyroNonAgro) — açma. `EXPLICIT_ONLY_PERMISSIONS`'ta:
   * ekran yöneticisi kısayolu bu izni VERMEZ; tam yönetici (`FULL_ADMIN_EXPLICIT`) ve listede seçilenler alır. İçindeki Sabit Giderler sayfası
   * ayrıca `fixed-costs.view` ister: bölüm kapısı veri kapısının yerine geçmez.
   */
  NONAGRO_VIEW: "nonagro.view",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS);

/**
 * Yalnız bir role AÇIKÇA yazılınca verilen izinler.
 *
 * Yönetici rolü `grants: "*"` ile her şeyi alır ve `can()` yöneticiyi hep geçirir; bölüm
 * kişi bazında açılıp kapanacaksa ikisi de bu izni atlamak zorunda. Çözümleyici ve denetim
 * ekranı aynı kümeyi okur (`resolve.ts`, `audit.ts`).
 */
export const EXPLICIT_ONLY_PERMISSIONS: ReadonlySet<Permission> = new Set<Permission>([
  PERMISSIONS.CBOT_VIEW,
  PERMISSIONS.NONAGRO_VIEW,
]);

/**
 * Açıkça-verilen izinlerden TAM YÖNETİCİNİN yine de aldıkları (ekran yöneticisi almaz): tyroEnergy
 * bölümünü bütün tam yöneticiler görür. Çözümleyici, denetim ve MCP ihracı aynı kümeyi okur.
 */
export const FULL_ADMIN_EXPLICIT: ReadonlySet<Permission> = new Set<Permission>([PERMISSIONS.NONAGRO_VIEW]);

/**
 * İzin → kullanıcıya gösterilecek metin anahtarı ("Yetkilerim" paneli).
 *
 * Sayfa izinleri sidebar'ın KENDİ anahtarlarını kullanıyor: kullanıcı
 * panelde "E.M Bakış" okuyup menüde başka bir ad görmesin. Yalnızca
 * `vessels.edit`in karşılığı bir sayfa adı olmadığı için kendi anahtarı var.
 *
 * `Record<Permission, string>` olduğu için yeni bir izin eklendiğinde
 * buraya metin yazmayı unutmak DERLEME hatası — panel sessizce eksik
 * kalmasın.
 */
export const PERMISSION_LABEL_KEY: Readonly<Record<Permission, string>> = {
  [PERMISSIONS.EM_OVERVIEW_VIEW]: "nav.emOverview",
  [PERMISSIONS.VESSELS_VIEW]: "nav.vessels",
  [PERMISSIONS.VESSELS_EDIT]: "access.my.vesselsEdit",
  [PERMISSIONS.FIXED_COSTS_VIEW]: "nav.fixedCosts",
  [PERMISSIONS.DATA_VIEW]: "nav.data",
  [PERMISSIONS.CBOT_VIEW]: "cbot.title",
  [PERMISSIONS.NONAGRO_VIEW]: "nonagro.title",
};

/**
 * Rota kimliği → o rotayı açan izin.
 *
 * Bu haritada OLMAYAN rota herkese açıktır ve bu bir varsayılan değil,
 * KARARDIR: `/dashboard`, `/chat`, `/help` ve `/profile` platform
 * yüzeyleridir — kullanıcı zaten Entra ile girmiştir ve gördükleri kendi
 * verisidir, kapatılacak bir şey yok.
 *
 * `/settings` ve `/security` bu listeden 2026-08-29'da ÇIKTI (istek
 * üzerine): YALNIZCA ADMİNLER. Sayfa bir tercih ekranı değil, katalog yönetimi — hangi
 * asistanın ve iş uygulamasının kime görüneceğini, sıralamasını ve
 * depolama kayıtlarını belirliyor. Bu bir izin (`Permission`) DEĞİL,
 * doğrudan `isAdmin` şartıdır: hiçbir role verilmeyen sahte bir izin
 * uydurmak, izin listesini okuyan kişiye "birine verilebilir" yalanını
 * söylerdi.
 *
 * `/data` (Projeler) da bir izin; kim taşıdığını yetki tablosundaki ekran listesi söyler.
 */
/**
 * ⚠️ **BU TABLODA OLMAYAN ROTA HERKESE AÇIKTIR** — `canOpenRoute` izin
 * bulamazsa `true` döner. Yani bir sayfayı korumak bir satır yazmak, açmak
 * ise satırı SİLMEK demektir; ikisi de sessiz değildir çünkü liste kısa.
 *
 * Bugün bilinçli olarak izinsiz olanlar (2026-09-10'da istek üzerine
 * doğrulandı): `dashboard` · `chat` · `profile` · `help` · **`notifications`**
 * · **`whats-new`**. Uygulamaya girebilen HERKES bu altısını açar —
 * uygulama kapısı (`canEnterApp`) zaten üstlerinde duruyor.
 *
 * ⚠️ **SAYFA KAPISI İLE İÇERİK KAPSAMI AYRI ŞEYLERDİR.** Bildirimler
 * herkese açıktır ama uyarı ÜRETMEZ: içeriği `canOpenRoute(…, "fixed-costs")`
 * ve maliyet merkezi kapsamıyla süzülür, yetkisi olmayan "bu sayfa sana
 * kapalı" boş durumunu görür. Yenilikler de kayıtları `route` ve `audience`
 * ile süzer. Sayfayı kapatmak bu süzgeçlerin yerine GEÇMEZ; ikisi ayrı
 * kademedir.
 *
 * ⚠️ `settings` ve `security` bu tabloda HİÇ olmadı: ikisi bir izne değil
 * doğrudan yöneticiliğe bağlıydı (`ADMIN_ONLY_ROUTES`). `settings`
 * 2026-09-10'da tümüyle kaldırıldı.
 */
export const ROUTE_PERMISSION: Readonly<Record<string, Permission>> = {
  "em-overview": PERMISSIONS.EM_OVERVIEW_VIEW,
  vessels: PERMISSIONS.VESSELS_VIEW,
  "fixed-costs": PERMISSIONS.FIXED_COSTS_VIEW,
  data: PERMISSIONS.DATA_VIEW,
  // Her CBOT sayfası aynı izne bağlı: bölüm bütün olarak açılır ya da kapanır.
  ...Object.fromEntries(CBOT_ROUTE_IDS.map((id) => [id, PERMISSIONS.CBOT_VIEW])),
  // tyroEnergy'nin sayfaları bölüm iznine bağlı; her biri ayrıca Trade'deki karşılığının ekran
  // iznini ister (`ROUTE_ALSO`, rota iç içe iki `Guarded` ile korunur, bkz. `nonagro/energyRoutes.jsx`).
  ...Object.fromEntries(NONAGRO_ROUTE_IDS.map((id) => [id, PERMISSIONS.NONAGRO_VIEW])),
};

/**
 * Rotanın `ROUTE_PERMISSION`a EK olarak istediği izin: ikisi de olmadan açılmaz. Ek izin BURADA durur,
 * ana eşlemede değil: ana eşleme rotanın kendi iznidir.
 *
 * tyroEnergy'de bölüm izni yalnız bölümü açar; sayfayı Trade'deki aynı ekranın izni açar (listede
 * seçili ekran, ekran yöneticisi ya da tam yönetici). Kişi bir ekranı Trade'de görüyorsa
 * tyroEnergy'de de görür; kapsamı (segment) Trade'dekiyle aynıdır.
 */
export const ROUTE_ALSO: Readonly<Record<string, Permission>> = {
  "nonagro-overview": PERMISSIONS.EM_OVERVIEW_VIEW,
  "nonagro-vessels": PERMISSIONS.VESSELS_VIEW,
  "nonagro-fixed-costs": PERMISSIONS.FIXED_COSTS_VIEW,
};
