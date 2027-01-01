import {
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu"
import { ITEM } from "./menuStyles"

export function MenuSub({ trigger, contentClassName, children }) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={ITEM}>{trigger}</DropdownMenuSubTrigger>
      <DropdownMenuSubContent collisionPadding={8} className={contentClassName}>
        {children}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}
