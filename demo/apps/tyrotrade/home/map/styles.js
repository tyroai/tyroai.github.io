// Haritanın renkleri. EARTH: gerçek yeryüzünün üstünde (3B); PAPER: düz kâğıt harita. Yollar beyaz, kırmızı yalnız para yakana.
export const EARTH = {
  light: { deep: "#2f86b0", way: "#ffffff", plan: "#d9e8f2", burn: "#f23a2c", wait: "#ffb224", body: "#17344c", pin: "#17344c", ink: "#10263a", halo: "#ffffff" },
  dark: { deep: "#0b1a28", way: "#d3e9f9", plan: "#8299ab", burn: "#ff5b4d", wait: "#ffbe4d", body: "#c4d3e0", pin: "#6fb6e6", ink: "#eaf3fa", halo: "#0a1722" },
}
export const PAPER = {
  light: { deep: "#f3f8fc", grid: "#e7eff5", s1: "#e9f3fa", s2: "#dcecf7", s3: "#cbe2f2", coast: "#c3b795", land: "#f7f1e3", pin: "#24384b", way: "#1f86cb", plan: "#aab6c2", burn: "#dc4b41", wait: "#dd9a24", body: "#24384b", ink: "#3b4753", halo: "#ffffff" },
  dark: { deep: "#14191f", grid: "#1b2026", s1: "#171e26", s2: "#1a2530", s3: "#1e2f3e", coast: "#5b626a", land: "#2b2e32", pin: "#1d3346", way: "#4db0ef", plan: "#66727e", burn: "#ef6a60", wait: "#e2a848", body: "#8ea3b6", ink: "#c3ccd5", halo: "#14191f" },
}
/** SVG'nin ve açıklamanın okuduğu değişkenler */
export const vars = (c) => ({ "--td-sea": c.way, "--td-plan": c.plan, "--td-burn": c.burn, "--td-wait": c.wait, "--td-hull": c.body, "--td-pin": c.pin, "--td-deep": c.deep, "--td-yazi": c.ink, "--td-hale": c.halo })
