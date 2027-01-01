import { useLocale } from "@/hooks/useLocale"
import { AREAS, KINDS } from "./errorsModel"

export function useErrorLabels() {
  const { t } = useLocale()
  return {
    area: (a) => (AREAS.includes(a) ? t(`security.errors.area.${a}`) : a),
    kind: (k) => (KINDS.includes(k) ? t(`security.errors.kind.${k}`) : k),
  }
}
