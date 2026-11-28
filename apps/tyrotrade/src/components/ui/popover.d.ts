import type * as React from "react"

export declare function Popover(props: { open?: boolean; defaultOpen?: boolean; onOpenChange?: (o: boolean) => void; modal?: boolean; children?: React.ReactNode }): React.ReactElement
export declare function PopoverTrigger(props: { asChild?: boolean; children?: React.ReactNode } & React.HTMLAttributes<HTMLElement>): React.ReactElement
export declare function PopoverAnchor(props: { asChild?: boolean; children?: React.ReactNode }): React.ReactElement
export declare function PopoverContent(
  props: {
    align?: "start" | "center" | "end"
    /** Genişlik ailesi: sm 18rem · md 23rem · lg 31rem (docs/design-system.md → Katmanlar). */
    size?: "sm" | "md" | "lg"
    side?: "top" | "right" | "bottom" | "left"
    sideOffset?: number
    alignOffset?: number
    collisionPadding?: number | Record<string, number>
    avoidCollisions?: boolean
    children?: React.ReactNode
  } & React.HTMLAttributes<HTMLDivElement>,
): React.ReactElement
