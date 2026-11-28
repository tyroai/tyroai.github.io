/**
 * Son girişin türü `<html data-input="pointer|keyboard">`. Odak halkası yalnız klavyeyle gezinirken
 * görünür (touch.css): dokunuşla ya da fareyle basılan düğme ve sekmede kalın halka kalıyordu
 * (bazı tarayıcılar dokunuşu da `:focus-visible` sayıyor).
 */
const root = document.documentElement
const set = (v) => {
  if (root.dataset.input !== v) root.dataset.input = v
}
document.addEventListener("pointerdown", () => set("pointer"), { capture: true, passive: true })
document.addEventListener(
  "keydown",
  (e) => {
    if (!e.metaKey && !e.ctrlKey && !e.altKey) set("keyboard")
  },
  { capture: true },
)
