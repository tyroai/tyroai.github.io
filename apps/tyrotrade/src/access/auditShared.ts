import type { Permission } from "@/access/permissions";

/**
 * Güvenlik sayfası raporunun ŞEKLİ (tipler) ve rota sözlüğü. Rapor yetki tablosunun
 * satırlarından kurulur (`auditRows.ts`).
 */

export interface AuditPerson {
  /** Yetki tablosunda UPN. */
  id: string;
  name: string;
  upn: string;
  /**
   * UPN dışında kabul edilen oturum adresleri. Yetki tablosu bugün yalnız UPN taşıyor,
   * liste boş; Excel sütunu ve ekran alanı geriye uyum için duruyor.
   */
  aliases: string[];
  /** UPN ortamın kullanıcı tablosunda bulundu mu. */
  verified: boolean;
  isAdmin: boolean;
  roles: { id: string; label: string }[];
  permissions: Permission[];
  /** Ham (ERP) merkez adları — politika onları yazıyor. */
  centersRaw: string[];
  /** Ekranda görünen kanonik adlar, tekilleştirilmiş. */
  centers: string[];
  /** Kısıt yok: admin ya da `fixedCostsFull`. */
  allCenters: boolean;
  /**
   * Sefer Takibi'nde yalnız görebildiği segmentler (`VESSEL_SEGMENT_SCOPE`).
   * Boş → kısıt yok. `resolve.ts`in kuralı: admin muaf, sayfası kapalı
   * olanda daraltılacak bir şey yok.
   */
  vesselSegments: string[];
  /** Açabildiği rotalar (kimlik). Usta-detay görünümü bunu okur. */
  routeIds: string[];
  /**
   * Her rota için erişimin NEREDEN geldiği — raporu envanterden AÇIKLAMAYA
   * çeviren alan. Kapalı rotalar da listelenir (`via: "none"`): "Sabit
   * Giderler diye bir sayfa var mı" sorusu cevapsız kalmasın.
   *
   * ⚠️ `admin` bir yetki değil bir MUAFİYETtir ve ayrı sayılır: aynı
   * çizilseydi 54 satırın 12'si masif dolar ve ekran "her şey kapsanmış"
   * yalanını söylerdi.
   *
   * ⚠️ `centers` kaynağı ŞART: `resolve.ts` merkez tablosunda adı geçene
   * `fixed-costs.view`'i ROL OLMADAN veriyor. Yalnız rol ve yönetici
   * kovalarıyla kurulan her cümle o kişiler için yalan olurdu.
   */
  routeAccess: RouteAccess[];
}

export interface RouteAccess {
  routeId: string;
  /** Kapının hangi kuralla açıldığı. `none` → kapalı. */
  via: "role" | "admin" | "centers" | "open" | "none";
  /** `via === "role"` iken hangi rol. */
  roleId?: string;
}

export interface AuditRoute {
  /** `App.jsx` PATH_TO_ID değeri. */
  id: string;
  /** Sidebar ile aynı metin anahtarı. */
  labelKey: string;
  /** Bu rotayı açan izin — yoksa sayfa herkese açık. */
  permission: Permission | null;
  /** Yalnız yöneticiler mi (bugün tek örnek `/security`). */
  adminOnly: boolean;
  /** Sayfayı açabilen kişiler (yöneticiler DAHİL). */
  people: AuditPerson[];
  /** Girişi olan herkes görebiliyor mu. */
  openToAll: boolean;
  /**
   * Bu sayfayı açan ROLLER — yönetici HARİÇ.
   *
   * "Sefer Takibi'ni kimler açıyor" sorusunun cevabı 39 kişidir, ama
   * yöneticinin gerçekten sorduğu "NEDEN 39" ve cevabı roldür. Yönetici
   * dışarıda: `grants: "*"` her rotada çıkar ve listeyi "her sayfayı admin
   * de açar" tekrarına çevirirdi — o gerçek zaten sayfanın altında bir kez
   * yazılı.
   */
  roles: { id: string; label: string }[];
  /**
   * Sayfayı AÇMAYAN ama sayfaya ait olan izinler — bugün tek örnek
   * `vessels.edit`.
   *
   * Bu izinler `ROUTE_PERMISSION`da geçmediği için Sayfalar merceğinde
   * görünmüyordu: "Sefer Takibi'ni kimler DÜZENLEYEBİLİR" gerçek bir soru,
   * gerçek bir cevabı var (8 kişi) ve ekran onu cevaplayamıyordu.
   *
   * Eşleşme AD ile: izin kimlikleri `<rotaId>.<eylem>` biçiminde ve bu
   * `permissions.ts`'te yazılı bir sözleşme ("sayfa izinleri rota
   * kimlikleriyle BİREBİR aynı adı taşır"). Yeni bir `vessels.approve`
   * eklendiği gün rapora kendiliğinden düşer.
   */
  extraPermissions: {
    permission: Permission;
    labelKey: string;
    roles: { id: string; label: string }[];
    people: AuditPerson[];
  }[];
  /**
   * "Neden bu kadar kişi" — kapıyı açan kurala göre kırılım.
   *
   * Ölçüldü: Sabit Giderler'i 36 kişi açıyor ama sayfayı açan ROL yalnız
   * bir tane ve 7 üyesi var. Aradaki fark merkez tablosunun ÖRTÜK izni ve
   * yönetici muafiyeti; kırılım olmadan rol listesi ile kişi sayısı
   * birbirini yalanlıyor gibi okunuyordu.
   */
  viaCounts: { role: number; admin: number; centers: number; open: number };
}

export interface AuditCenter {
  /** Ekranda görünen kanonik ad. */
  label: string;
  /** Bu kanonik ada düşen ham ERP adları (geçiş sürüyor: eski + yeni). */
  rawNames: string[];
  /** Politikada adı geçen ham adlar. */
  grantedRaw: string[];
  people: AuditPerson[];
  /**
   * Politikada adı geçmeyen ham yazımlar — merkez defterde iki adla
   * duruyor demektir. Yetki bunlara `resolve.ts`te otomatik genişletiliyor,
   * yani bir açık değil; ERP tarafındaki ad temizliğinin listesi.
   */
  aliasRaw: string[];
  /** Merkezin sorumlularının adları (`tyro_ownedcostcenters`); seçilmemişse boş. */
  owners: string[];
}

export interface AccessAudit {
  people: AuditPerson[];
  admins: AuditPerson[];
  roles: {
    id: string;
    label: string;
    grants: Permission[] | "all";
    memberCount: number;
    everyone: boolean;
    /** Rolün AÇTIĞI sayfalar — ham izin dizesi bir sayfa adı değildir. */
    routeIds: string[];
  }[];
  routes: AuditRoute[];
  centers: AuditCenter[];
  permissionLabelKey: Readonly<Record<Permission, string>>;
  stats: {
    people: number;
    admins: number;
    roles: number;
    centersTotal: number;
    centersGranted: number;
    centersUngranted: number;
    centersWithAlias: number;
    unverified: number;
    peopleWithoutCenter: number;
  };
}

/** Sidebar/rota etiketleri — `permissions.ts`teki `ROUTE_PERMISSION` ile
 *  aynı kimlikler, artı izin gerektirmeyen platform yüzeyleri. Sıra
 *  ekrandaki sıradır. */
export const ROUTE_LABEL_KEY: Readonly<Record<string, string>> = {
  "em-overview": "nav.emOverview",
  vessels: "nav.vessels",
  "fixed-costs": "nav.fixedCosts",
  data: "nav.data",
  "cbot-dashboard": "cbot.title",
  "nonagro-fixed-costs": "nonagro.title",
  dashboard: "nav.dashboard",
  chat: "nav.chat",
  // Profilin sidebar'da girdisi yok; başlığı kendi sayfasından alır.
  profile: "profile.title",
  // ⚠️ Bu ikisi sonradan EKLENDİ (istek üzerine). İkisi de bir izne
  // bağlı değil, yani uygulamaya girebilen HERKESE açık — ama rapor onları
  // hiç saymıyordu: "raporun kapsamadığı bir sayfa, raporun görmediği bir
  // kapıdır" kuralı kendi listesine uygulanmamıştı. Etiket anahtarları
  // `pageLabels.js` ile AYNI; ikinci bir ad açmak iki ekranda iki farklı
  // sayfa adı demekti.
  notifications: "notif.title",
  "whats-new": "whatsNew.title",
  help: "nav.help",
  security: "nav.security",
  definitions: "nav.definitions",
};

export const ROUTE_ORDER: readonly string[] = [
  "em-overview",
  "vessels",
  "fixed-costs",
  "data",
  // tyroCbot tek satır: yedi sayfası aynı izne bağlı, ayrı ayrı sıralamak gürültü.
  "cbot-dashboard",
  // tyroEnergy tek sayfa (Sabit Giderler); satırı bölüm adıyla yazılır.
  "nonagro-fixed-costs",
  "dashboard",
  "chat",
  "profile",
  // Herkese açık iki sayfa — içerikleri KENDİ içlerinde süzülüyor
  // (Bildirimler yalnız Sabit Giderler'i ve o merkezi görebilene uyarı
  // gösterir; Yenilikler kayıtları `route`/`audience` ile süzer). Sayfa
  // kapısı ile İÇERİK kapsamı ayrı şeylerdir ve rapor sayfa kapısını
  // anlatır.
  "notifications",
  "whats-new",
  "help",
  // Denetim ekranının KENDİSİ de listede: raporun kapsamadığı bir sayfa,
  // raporun görmediği bir kapıdır.
  "security",
  "definitions",
];


/** İzinle değil YÖNETİCİLİKLE açılan rotalar — `resolve.ts`teki kümenin
 *  aynısı. İkisi ayrışırsa rapor uygulamayı yanlış anlatır. */
export const ADMIN_ONLY_ROUTE_IDS: ReadonlySet<string> = new Set(["security", "definitions"]);
