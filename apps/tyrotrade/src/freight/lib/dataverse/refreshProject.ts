import { getDataverseClient } from "./index";
import { PROJECT_COLUMNS, PROJECT_LINE_COLUMNS, SHIP_COLUMNS } from "./columnOrder";
import { replaceCachedRowsFor } from "@/freight/lib/storage/entityCache";

/**
 * TEK bir projenin satırlarını Dataverse'ten tazeler.
 *
 * Tam yenileme (`refreshAll`) her tabloyu baştan çekiyor ve dakikalar
 * sürebiliyor. Sağ tıktan gelen bu yol yalnızca bir projeye ait satırları
 * ister — kullanıcı bir kaydı düzenledikten ya da ERP'de biri değiştirdikten
 * sonra "şu proje doğru mu" sorusunun karşılığı.
 *
 * Tazelenenler: gemi/sefer satırları, proje başlığı ve proje satırları.
 * TAZELENMEYENLER: tahmini gider / satış / alış TOPLAMLARI. Onlar tek bir
 * sunucu tarafı toplama sorgusuyla TÜM projeler için birlikte çekiliyor
 * (`$apply`), tek projeye indirmek ayrı bir sorgu şekli demek. Bu yüzden
 * arayüzde bu düğme "bu projenin verilerini yenile" der, "her şeyi yenile"
 * demez — söylemediğimiz şeyi yaptığımızı sanmasın diye.
 */

const SHIP_SET = "mserp_tryaiprojectshiprelationentities";
const PROJECT_SET = "mserp_etgtryprojecttableentities";
const LINES_SET = "mserp_tryaiprojectlineentities";
const SHIP_ID = "mserp_tryaiprojectshiprelationentityid";

/** OData metin sabiti — tek tırnak ikilenir. Proje numaraları güvenli ama
 *  kaçışı atlamak, kaçırılan tek bir tırnakla filtreyi kırar. */
function odataString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

export interface ProjectRefreshResult {
  ship: number;
  project: number;
  lines: number;
}

export async function refreshProject(projectNo: string): Promise<ProjectRefreshResult> {
  const client = getDataverseClient();
  const id = odataString(projectNo);

  // Üçü paralel: birbirinden bağımsız ve sırayla beklemek düğmeyi üç kat
  // yavaş hissettirirdi.
  const [ship, project, lines] = await Promise.all([
    client.list<Record<string, unknown>>(SHIP_SET, {
      $select: SHIP_COLUMNS.join(","),
      $filter: `mserp_tryshipprojid eq ${id}`,
    }),
    client.list<Record<string, unknown>>(PROJECT_SET, {
      $select: PROJECT_COLUMNS.join(","),
      $filter: `mserp_projid eq ${id}`,
    }),
    client.list<Record<string, unknown>>(LINES_SET, {
      $select: PROJECT_LINE_COLUMNS.join(","),
      $filter: `mserp_projid eq ${id}`,
    }),
  ]);

  replaceCachedRowsFor(SHIP_SET, "mserp_tryshipprojid", projectNo, ship.value, {
    idField: SHIP_ID,
    // Gemi adı ve IMO SUNUCUDAN GELMEZ — vessel-master'dan yerel olarak
    // ekleniyor (refreshAll.ts). Taze satır onları taşımadığı için
    // öncekinden devralınır, yoksa yenileme gemi adını siler. Gemi
    // değiştiyse devralınmaz: eski ad artık yanlış olurdu.
    merge: (fresh, previous) => {
      if (!previous) return fresh;
      if (String(fresh.mserp_vessel ?? "") !== String(previous.mserp_vessel ?? "")) return fresh;
      const out = { ...fresh };
      if (previous.mserp_vesselname !== undefined) out.mserp_vesselname = previous.mserp_vesselname;
      if (previous.mserp_imonumber !== undefined) out.mserp_imonumber = previous.mserp_imonumber;
      return out;
    },
  });
  replaceCachedRowsFor(PROJECT_SET, "mserp_projid", projectNo, project.value);
  replaceCachedRowsFor(LINES_SET, "mserp_projid", projectNo, lines.value);

  return { ship: ship.value.length, project: project.value.length, lines: lines.value.length };
}
