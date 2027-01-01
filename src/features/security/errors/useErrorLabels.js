import { useLocale } from "@/hooks/useLocale"
import { AREAS, KINDS } from "./errorsModel"

/** Bölüm ve tür etiketi: sözlükte varsa onun cümlesi, yoksa ham değer. */
export function useErrorLabels() {
  const { t } = useLocale()
  return {
    area: (a) => (AREAS.includes(a) ? t(`security.errors.area.${a}`) : a),
    kind: (k) => (KINDS.includes(k) ? t(`security.errors.kind.${k}`) : k),
  }
}
