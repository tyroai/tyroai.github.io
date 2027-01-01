import { SearchField } from "@/components/common/SearchField"
import { cn } from "@/lib/utils"

export function SearchBox({ ref, value, onChange, placeholder, className }) {
  return (
    <SearchField
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      inputRef={ref}
      className={cn("flex-1", className)}
    />
  )
}
