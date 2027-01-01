import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { Fab } from "@/components/common/Fab"
import { useLocale } from "@/hooks/useLocale"

export function AddPersonFab({ onClick }) {
  const { t } = useLocale()
  return <Fab icon={UserAdd01Icon} label={t("security.add")} onClick={onClick} />
}
