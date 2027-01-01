import type * as React from "react";

export function pressable(onPress: () => void, title: string): React.HTMLAttributes<HTMLElement> & { "data-act": "" } {
  return {
    role: "button",
    tabIndex: 0,
    title,
    "aria-haspopup": "dialog",
    "data-act": "",
    onClick: onPress,
    onKeyDown: (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      onPress();
    },
  };
}
