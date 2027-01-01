import { cn } from "@/lib/utils"
import "./recordWindow.css"

export function RecordFrame({ bar, children, className }) {
  return (
    <div className={cn("rw", className)}>
      {bar}
      <div className="rw-scroll">
        <RecordPaper>{children}</RecordPaper>
      </div>
    </div>
  )
}

export function RecordPaper({ children, className, as: Tag = "article", ...rest }) {
  return (
    <Tag className={cn("rw-sheet", className)} {...rest}>
      {children}
    </Tag>
  )
}
