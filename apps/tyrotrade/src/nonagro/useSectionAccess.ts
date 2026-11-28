import * as React from "react";
import { useLocation } from "react-router-dom";
import type { AccessProfile } from "@/access";
import { definitionsVersion } from "@/freight/lib/definitions/definitionsState";
import { sectionScope } from "./sectionScope";
import { useAccess } from "@/hooks/useAccess";
import { isNonAgroPath } from "./routes";

/**
 * Sabit Giderler'in yetki profili, bulunulan bölüme göre. tyroEnergy'de (`/energy/*`, eski adı
 * `/nonagro`) maliyet merkezi kapsamı tanım tablosunda `tyro_energysection` işaretli merkezlerin
 * TAMAMIDIR: bölüm izni bu merkezleri görme iznidir, kişinin Trade'deki merkez listesi burada
 * uygulanmaz (yalnız tyroEnergy verilen kişide o liste boştur). Sayfanın her dizisi (satır, bütçe,
 * plan, K&Z, sayaçlar) bu profilden süzülür. Trade'de aynı merkezler kapsamdan ÇIKARILIR.
 */
export function useSectionAccess(): AccessProfile {
  const access = useAccess();
  const { pathname } = useLocation();
  const energy = isNonAgroPath(pathname);
  const version = definitionsVersion();
  // `version`: tanımlar yenilenince küme yeniden okunur.
  return React.useMemo(() => sectionScope(access, energy), [access, energy, version]); // eslint-disable-line react-hooks/exhaustive-deps
}
