import type * as React from "react";

/**
 * Kart ya da kutu bütün yüzeyiyle bir döküm açar (Sefer Takibi'ndeki kartlar gibi). İçinde başlık ve
 * blok öğe olduğu için `<button>` olamaz; rol, klavye ve odak burada verilir, görünüm `[data-act]`.
 */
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
