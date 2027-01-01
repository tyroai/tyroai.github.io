import { PersonPopover } from "@/components/common/PersonPopover"
import { RecordOwner } from "@/components/record-window/RecordHeader"
import { useLocale } from "@/hooks/useLocale"


export function TicketOwner({ name, role }) {
  const { t } = useLocale()
  if (!name) return null
  return (
    <PersonPopover person={{ name }} align="start">
      {(trigger) => (
        <RecordOwner
          name={name}
          role={role}
          trigger={trigger}
          openTitle={t("person.openCard", { name })}
          className="tb-owner"
        />
      )}
    </PersonPopover>
  )
}

export function TicketPersonName({ name, align = "end", className }) {
  const { t } = useLocale()
  if (!name) return null
  return (
    <PersonPopover person={{ name }} align={align}>
      {(trigger) => (
        <button
          {...trigger}
          title={t("person.openCard", { name })}
          className={className ? `tb-person ${className}` : "tb-person"}
        >
          {name}
        </button>
      )}
    </PersonPopover>
  )
}
