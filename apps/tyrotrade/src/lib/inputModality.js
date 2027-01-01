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
