import { LineCard } from "./expense/line/LineCard"
import { LineRow } from "./expense/line/LineRow"

export function ExpenseRow({
  form,
  row,
  n,
  idBase,
  open,
  errors,
  canAdd,
  first,
  last,
  onOpen,
  onCollapse,
  onCopy,
  onRemove,
}) {
  if (!open) {
    return (
      <LineRow
        row={row}
        n={n}
        invalid={Boolean(errors && Object.keys(errors).length)}
        first={first}
        last={last}
        onOpen={onOpen}
      />
    )
  }
  return (
    <LineCard
      form={form}
      row={row}
      n={n}
      base={`${idBase}-${row.id}`}
      errors={errors}
      canCopy={canAdd}
      onCopy={onCopy}
      onRemove={onRemove}
      onCollapse={onCollapse}
    />
  )
}
