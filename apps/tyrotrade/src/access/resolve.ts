import type { CostCenter } from "@/freight/lib/dataverse/fixedCosts";
// Saf veri modülleri: ikisi de Sabit Giderler veri katmanını ÇEKMEZ
// (`costCenters.ts` tam bu yüzden ayrıldı, bkz. dosya başlığı).
import { REPORT_COST_CENTER_LIST } from "@/freight/lib/dataverse/costCenters";
// Etiket haritası SAF VERİ (hiçbir import'u yok, ~1 KB): giriş paketine
// veri katmanı çekmiyor — barrel'da bir kez ölçülen tuzağın tersi.
import { costCenterLabel } from "@/freight/data/costCenterLabels";
import {
  ALL_PERMISSIONS,
  EXPLICIT_ONLY_PERMISSIONS,
  FULL_ADMIN_EXPLICIT,
  PERMISSIONS,
  ROUTE_ALSO,
  ROUTE_PERMISSION,
  type Permission,
} from "@/access/permissions";
import { AUTOMATION_ROLE, FLAG_KEYS, type SecurityRow } from "@/access/securityTable";

/**
 * Politikayı yorumlayan tek dosya. Veri yok, isim yok — yalnızca kural.
 *
 * Tamamı SAF: aynı oturum kimliği → aynı profil, yan etki yok, ağ çağrısı
 * yok. Bu yüzden test edilebilir ve bu yüzden React ağacının dışından da
 * çağrılabilir.
 *
 * ⚠️ Kodda kişi ya da rol listesi YOK: kapı yalnız yetki tablosundan çalışıyor ve bu dosya
 * herkese açık pakete giriyor. Sohbet sunucuları (MCP) da aynı tabloyu okur.
 *
 * ── FAIL-CLOSED ────────────────────────────────────────────────────────
 *
 * Kimliği çözemediğimiz her durumda profil BOŞ döner: izin yok, maliyet
 * merkezi yok. Oturum kimliği yoksa, kütükte yoksa, boşsa — hepsi aynı
 * sonuç. Tersini yapan bir varsayılan (tanımadığımıza her şeyi ver) bu
 * dosyanın var olma sebebini ortadan kaldırırdı.
 *
 * Tek istisna geliştirme kipidir ve açıkça sınırlıdır: bkz. `devFullAccess`.
 */

/** Çözümlenmiş yetki profili — arayüzün gördüğü tek şekil. */
export interface AccessProfile {
  /**
   * Oturumun HAM kimliği — Entra'nın döndürdüğü UPN, olduğu gibi.
   *
   * `label`'dan ayrı tutuluyor çünkü teşhiste sorulan soru tam olarak bu:
   * "Entra ne dedi?" Eşleşme başarısızsa `label` da bu değere düşer, ama
   * eşleşme BAŞARILI olduğunda `label` ada dönüşür ve ham kimlik kaybolur —
   * oysa "Yetkilerim" panelinin göstermesi gereken ikisi birden.
   */
  identity: string;
  /** Tabloda eşleşen kişinin UPN'i; satırı yoksa null ("tanındı mı" sorusunun cevabı). */
  personId: string | null;
  /** Görünen ad (teşhis için). Eşleşme yoksa oturum kimliği. */
  label: string;
  /**
   * Eşleşen kişinin UPN'i canlı dizinde doğrulandı mı? Eşleşme yoksa false.
   */
  verified: boolean;
  /** Tüm kısıtlardan muaf mı? */
  isAdmin: boolean;
  /**
   * Yetki tablosunda satırı var mı? Uygulama kapısı buna bakar (`canEnterApp`).
   * Satırı tyro'dan gelen kişi de girer, satırı silinen kişi giremez.
   */
  registered: boolean;
  /**
   * Teşhis için yetkinin adı: satırda açık olan bayraklar (`isFullAdmin`…).
   */
  roles: readonly string[];
  /** Sahip olunan izinler. */
  permissions: ReadonlySet<Permission>;
  /**
   * Sabit Giderler satır kapsamı.
   *
   *   "all"  → kısıt yok (admin ya da `fixedCostsFull`)
   *   Set    → yalnızca bu maliyet merkezlerinin satırları. BOŞ Set,
   *            "hiçbir satır" demektir ve sayfaya erişimi olmayan
   *            kullanıcıda da bu değer bulunur.
   *
   * "all" ile boş Set arasındaki fark satır süzgecinin tamamıdır; bir
   * `Set | null` ile temsil edilse `null` iki anlama da çekilebilirdi.
   */
  costCenters: "all" | ReadonlySet<CostCenter>;
  /**
   * Sefer Takibi segment kapsamı (`VESSEL_SEGMENT_SCOPE`).
   *
   *   "all" → kısıt yok (admin ya da tabloda adı geçmeyen yetkili)
   *   Set   → yalnızca bu segmentlerin seferleri. Sayfaya erişimi
   *           olmayanda BOŞ Set — rota kapısı atlanırsa ikinci savunma hattı.
   */
  vesselSegments: "all" | ReadonlySet<string>;
  /** E.M Bakış'ta açık kartlar (`EM_CARD_OPTIONS` kimlikleri); "all" = hepsi. */
  emCards: "all" | ReadonlySet<string>;
  /** P&L kartlarının segmentleri; "all" = konsolide (kısıt yok). */
  pnlSegments: "all" | ReadonlySet<string>;
  /** Bölüm daraltması (`useSectionAccess`): "energy" ise merkez kapsamı tyroEnergy merkezleridir. */
  section?: "energy";
  /** Trade'de Energy merkezleri çıkarıldıktan sonra kişi Trade merkezlerinin TAMAMINA yetkili mi
   *  (`useSectionAccess`): öyleyse kısıtlı-görünüm şeridi çizilmez. */
  tradeWide?: boolean;
}

export const EMPTY_CENTERS: ReadonlySet<CostCenter> = new Set<CostCenter>();
export const EMPTY_SEGMENTS: ReadonlySet<string> = new Set<string>();

export const DENIED: AccessProfile = {
  identity: "",
  personId: null,
  label: "",
  verified: false,
  registered: false,
  isAdmin: false,
  roles: [],
  permissions: new Set<Permission>(),
  costCenters: EMPTY_CENTERS,
  vesselSegments: EMPTY_SEGMENTS,
  emCards: "all",
  pnlSegments: "all",
};

/**
 * Yetki TABLOSUNUN satırından profil (`tyro_TradeUserSecurity`, bkz. `securityTable.ts`).
 * Uygulamanın kapısı bunu kullanır; sohbet sunucularının `table_source.py`si aynı kuralı izler.
 *
 * Kural sırası:
 *   1) tam yönetici → her şey (yalnız-açıkça-verilen ekranlar hariç; onlar listeden gelir)
 *   2) ekran yöneticisi → bütün ekranlar (aynı istisna), değilse ekran listesi
 *   3) maliyet merkezi yöneticisi → bütün merkezler, değilse liste (eski adlara genişletilir)
 *   4) Sefer Takibi ve Projeler ikisi de kapalıysa segment kapsamı BOŞ; değilse segment
 *      yöneticisi → hepsi, değilse liste (kapsam iki sayfada da uygulanır)
 * Satır yoksa profil BOŞ (fail-closed).
 */
export function resolveAccessFromRow(
  identity: string | null | undefined,
  row: SecurityRow | null,
  name?: string | null,
): AccessProfile {
  const raw = (identity ?? "").trim();
  if (!row) return { ...DENIED, identity: raw, label: raw };

  const isAdmin = row.isFullAdmin;

  const permissions = new Set<Permission>();
  if (isAdmin || row.isScreenAdmin) {
    for (const p of ALL_PERMISSIONS) if (!EXPLICIT_ONLY_PERMISSIONS.has(p)) permissions.add(p);
  }
  if (isAdmin) for (const p of FULL_ADMIN_EXPLICIT) permissions.add(p);
  for (const p of row.screens) permissions.add(p);

  let costCenters: AccessProfile["costCenters"];
  if (isAdmin || row.isCostCenterAdmin) {
    costCenters = "all";
  } else {
    const known = new Set<string>(REPORT_COST_CENTER_LIST);
    const granted = new Set(row.costCenters.filter((c) => known.has(c)) as CostCenter[]);
    costCenters = granted.size ? expandRenames(granted) : EMPTY_CENTERS;
  }

  let vesselSegments: AccessProfile["vesselSegments"];
  if (isAdmin) vesselSegments = "all";
  else if (!permissions.has(PERMISSIONS.VESSELS_VIEW) && !permissions.has(PERMISSIONS.DATA_VIEW)) {
    vesselSegments = EMPTY_SEGMENTS;
  }
  else if (row.isSegmentAdmin) vesselSegments = "all";
  else vesselSegments = new Set(row.segments);

  return {
    identity: raw,
    personId: row.upn,
    // Ad girişin kendisinden (MSAL hesabı) ya da Güvenlik sayfasında tyro kullanıcı tablosundan.
    label: name?.trim() || row.upn,
    // Satırın adresiyle giriş yapılmış olması adresin dizinde gerçek olduğunun kanıtı.
    verified: true,
    registered: true,
    isAdmin,
    roles: [...FLAG_KEYS.filter((f) => row[f]), ...(row.isAutomationAdmin ? [AUTOMATION_ROLE] : [])],
    permissions,
    costCenters,
    vesselSegments,
    // E.M kart ve P&L segment kısıtı: boş liste = kısıt yok; tam yönetici her zaman muaf.
    emCards: isAdmin || !row.emCards.length ? "all" : new Set(row.emCards),
    pnlSegments: isAdmin || !row.pnlSegments.length ? "all" : new Set(row.pnlSegments),
  };
}

/**
 * MSAL YAPILANDIRILMAMIŞ yerel geliştirmede tam yetki (bkz. `useAccess`). Bu kipte uygulamanın
 * kimlik doğrulaması hiç yoktur, yetkilendirmenin koruyacağı bir şey de yok. ÜRETİMDE asla
 * çağrılmaz: çağıran `import.meta.env.DEV` ile kapılar.
 */
export function devFullAccess(identity: string | null | undefined): AccessProfile {
  const raw = (identity ?? "").trim();
  return {
    ...DENIED,
    identity: raw,
    label: `${raw || "dev"} (DEV tam yetki)`,
    isAdmin: true,
    permissions: new Set(ALL_PERMISSIONS),
    costCenters: "all",
    vesselSegments: "all",
  };
}

/* ── Sorgu yardımcıları ───────────────────────────────────────────────── */

/** Profil bu izne sahip mi? Admin, açıkça-verilen izinler dışında her zaman sahiptir. */
export function can(profile: AccessProfile, permission: Permission): boolean {
  if (profile.permissions.has(permission)) return true;
  return profile.isAdmin && (!EXPLICIT_ONLY_PERMISSIONS.has(permission) || FULL_ADMIN_EXPLICIT.has(permission));
}

/**
 * Bu oturum uygulamaya HİÇ girebilir mi?
 *
 * İstek üzerine (2026-08-28): "o listedeki kullanıcılar hariç kimse siteye
 * giremesin". Kütükte eşleşme yoksa uygulama açılmıyor — ana sayfa ve sohbet
 * dahil. Sayfa izinleri bunun ÜSTÜNDE çalışır: kapıdan geçen biri hâlâ tek
 * tek sayfalar için yetkisiz olabilir.
 *
 * `isAdmin` şartı DEV kipi içindir: MSAL yapılandırılmamış yerel
 * geliştirmede `personId` null ama profil tam yetkili (bkz. `devFullAccess`). Bu olmadan MSAL'sız `npm run dev` kendi kapısında
 * kilitlenirdi.
 *
 * ── NE YAPMAZ ──────────────────────────────────────────────────────────
 *
 * Entra ile KİMLİK DOĞRULAMASINI engellemez, engelleyemez: kullanıcının kim
 * olduğunu ancak o doğrulama bittikten sonra öğreniyoruz. Yani kişi Entra'ya
 * giriş yapar, biz uygulamayı göstermeyi reddederiz. Girişin kendisini
 * kapatmak Entra'nın işi: app registration → "Assignment required" + yetkili
 * gruba atama. Bu politika onun yerine geçmez, önünde durur.
 */
export function canEnterApp(profile: AccessProfile): boolean {
  return profile.registered || profile.isAdmin;
}

/**
 * Rota kimliği (`App.jsx`'teki PATH_TO_ID değerleri) açılabilir mi?
 *
 * Gezinme yüzeylerinin DÖRDÜ de (sidebar, launcher kartları, header araması,
 * komut paleti) bu tek fonksiyonu çağırır. Her biri kendi listesini
 * süzseydi, beşinci bir yüzey eklendiğinde ya da bir sayfa korumaya
 * alındığında birinin atlanması kaçınılmazdı — ve atlanan yüzey, kapının
 * arkasını gösteren tek yer olurdu.
 *
 * `ROUTE_PERMISSION`da olmayan rota açıktır; bu bir varsayılan değil karar,
 * gerekçesi `permissions.ts`'te yazılı.
 */
/** İzinle değil YÖNETİCİLİKLE açılan rotalar. */
// ⚠️ `settings` 2026-09-10'da ÇIKTI: sayfa kaldırıldı ve üç sekmesi de
// kişinin kendi tarayıcısındaki tercihi olduğu için Profilim'e taşındı.
const ADMIN_ONLY_ROUTES: ReadonlySet<string> = new Set(["security", "definitions"]);

export function canOpenRoute(profile: AccessProfile, routeId: string): boolean {
  // Bu iki rota bir izne DEĞİL doğrudan yöneticiliğe bağlı: katalog
  // yönetimi ve yetki denetimi bir rolün parçası değil, uygulamanın
  // yönetimidir. Gerekçe `permissions.ts`'te yazılı.
  if (ADMIN_ONLY_ROUTES.has(routeId)) return profile.isAdmin;
  const permission = ROUTE_PERMISSION[routeId];
  const also = ROUTE_ALSO[routeId];
  if (also !== undefined && !can(profile, also)) return false;
  return permission === undefined ? true : can(profile, permission);
}

/**
 * Bu maliyet merkezinin satırları görünür mü?
 *
 * Karşılaştırma TAM EŞİTLİKtir, gevşek eşleşme değil: satırdaki değer
 * (`dims.D02_MALIYETMERKEZI`) `REPORT_COST_CENTERS` süzgecinden geçmiş
 * kanonik bir addır ve politika da aynı kanonik adı yazar (tipi öyle
 * zorluyor). Noktalama düşüren bir normalleştirici iki ayrı merkezi
 * birleştirme riskini taşırdı — kapsamın gevşemesi, daralmasından beterdir.
 */
/**
 * YENİDEN ADLANDIRILMIŞ MERKEZLERİ DE KAPSAMA AL.
 *
 * ─── NEDEN GEREKLİ ───────────────────────────────────────────────────────
 *
 * Süzgeç HAM ad üzerinde çalışıyor ama ERP'de adlar yenilendi ve defterde
 * ikisi birden duruyor: `REPORT_COST_CENTER_LIST` hem "CIBUTI" hem
 * "DJIBOUTI - OPERATIONS" taşıyor (ölçüldü, 13 çift). Politika ise kişiye
 * yalnız YENİ adı veriyordu.
 *
 * Sonuç ölçüldü (2026-08-31, 12 çift): yetkili kullanıcı birleşmiş
 * satırın yalnız YENİ ad tarafını görüyordu; eski adla yazılmış her fiş
 * onun toplamından SESSİZCE düşüyordu. Ekranda bir hata yok, sadece
 * rakam eksik — en kötü türden.
 *
 * ⚠️ Çözüm elle ikinci ad yazmak DEĞİL. Kanonik ada göre genişletiliyor:
 * kişiye verilen her ad kanonikleştirilir, sonra kapsam listesindeki AYNI
 * kanoniğe düşen bütün ham adlar kümeye eklenir. Böylece ERP bir merkezi
 * yarın yeniden adlandırırsa `costCenterLabels.ts`e bir satır yazmak
 * yetiyor — politikaya dokunmak gerekmiyor ve kimse sessizce yarım
 * rapora düşmüyor.
 *
 * Genişletme oturum başına BİR KEZ, 36 adlık liste üzerinde. `canSee` ve
 * `scopeRows` sade `.has()` olarak kalıyor — on binlerce satırı süzen
 * yol yavaşlamıyor.
 */
export function expandRenames(granted: ReadonlySet<CostCenter>): ReadonlySet<CostCenter> {
  const canon = new Set<string>();
  for (const c of granted) canon.add(costCenterLabel(c));
  const out = new Set<CostCenter>(granted);
  for (const raw of REPORT_COST_CENTER_LIST) {
    if (canon.has(costCenterLabel(raw))) out.add(raw);
  }
  return out;
}

export function canSeeCostCenter(profile: AccessProfile, costCenter: string): boolean {
  if (profile.costCenters === "all") return true;
  return (profile.costCenters as ReadonlySet<string>).has(costCenter);
}

/**
 * Satır dizisini kapsama göre süzer.
 *
 * Kapsam "all" ise DİZİNİN KENDİSİ döner — yeni referans üretmemek, tam
 * yetkili kullanıcıda (çoğunluk) aşağıdaki tüm `useMemo`'ların boşuna
 * yeniden hesaplanmasını önler. Sabit Giderler'de bu diziler on binlerce
 * satır olabiliyor.
 */
export function scopeRowsByCostCenter<T extends { costCenter: string }>(
  rows: readonly T[],
  profile: AccessProfile,
): readonly T[] {
  if (profile.costCenters === "all") return rows;
  const allowed = profile.costCenters as ReadonlySet<string>;
  if (allowed.size === 0) return [];
  return rows.filter((r) => allowed.has(r.costCenter));
}

/**
 * Sefer dizisini segment kapsamına göre süzer — `scopeRowsByCostCenter`in
 * Sefer Takibi karşılığı. Kapsam "all" ise dizinin KENDİSİ döner (aynı
 * referans, aynı gerekçe). Segmenti boş sefer kapsamlı kişiye görünmez.
 */
export function scopeProjectsBySegment<T extends { segment?: string | null }>(
  projects: readonly T[],
  profile: AccessProfile,
): readonly T[] {
  if (profile.vesselSegments === "all") return projects;
  const allowed = profile.vesselSegments;
  if (allowed.size === 0) return [];
  return projects.filter((p) => !!p.segment && allowed.has(p.segment));
}
