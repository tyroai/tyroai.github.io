// Haritanın dört stili. Yalnız renk değil, karanın biçimi (kind) de değişir. Bütün harita renkleri burada durur: scene.js (3B) ve paint.js (düz) doğrudan okur,
// SVG parçaları `vars()` ile aynı renkleri CSS değişkeni olarak alır. land: karanın tonları, alçaktan yükseğe.
const PORSELEN = {
  deep: "#f8fafd", grid: "#edf1f7", shade: "#2a2c4e", land: ["#cfd6e4"], blue: "#0798ea", red: "#ee3226",
  pin: "#12324f", way: "#1577c2", plan: "#8396ab", burn: "#dd2f26", wait: "#e07b00", body: "#17344f", deck: "#8fa3b5", mark: "#1577c2", paper: "#ffffff", keel: "#c8412f", ink: "#17293a", halo: "#ffffff",
}
const PORSELEN_K = {
  deep: "#0d0f14", grid: "#171a21", shade: "#000000", land: ["#5b6376"], blue: "#1ea5f5", red: "#ff5347",
  pin: "#0c2236", way: "#62bdfb", plan: "#7c8c9d", burn: "#ff6a5e", wait: "#ffb648", body: "#c4d3e0", deck: "#7d92a5", mark: "#4db6f2", paper: "#f4f8fb", keel: "#d9604f", ink: "#e6eef5", halo: "#0f1116",
}
const HOLO = {
  deep: "#03141c", grid: "#0a2b37", shade: "#16b7d4", trace: "#0e5564", land: ["#27cfe8"], blue: "#a6fbff", red: "#ff5b4d",
  pin: "#0a5566", way: "#6ff3ff", plan: "#5d99a6", burn: "#ff6a5b", wait: "#ffc65c", body: "#b9f3fb", deck: "#5fb6c6", mark: "#6ff3ff", paper: "#ecfeff", keel: "#2f8da0", ink: "#d3fbff", halo: "#03141c",
}
const GECE = {
  deep: "#0b1a33", grid: "#10233f", s1: "#0c1c37", s2: "#0e213e", s3: "#122847", shade: "#060f20", cliff: "#152c50",
  land: ["#2a4b7c", "#355b92", "#4673b0", "#6c9ad6", "#a6c8f2", "#cfe2fb"],
  pin: "#1d5f9c", way: "#57d5ff", plan: "#7f99c0", burn: "#ff6257", wait: "#ffc451", body: "#dbe6f4", deck: "#90a7c6", mark: "#57d5ff", paper: "#ffffff", keel: "#ff7c6a", ink: "#dbe8fb", halo: "#0b1a33",
}
const KLASIK = {
  deep: "#f3f8fc", grid: "#e7eff5", s1: "#e9f3fa", s2: "#dcecf7", s3: "#cbe2f2", shade: "#b4cfe0", coast: "#c3b795", cliff: "#dccfae",
  land: ["#f7f1e3", "#f7f1e3", "#f7f1e3", "#ffffff", "#e6dcc3", "#f7f1e3"],
  pin: "#24384b", way: "#1f86cb", plan: "#aab6c2", burn: "#dc4b41", wait: "#dd9a24", body: "#24384b", deck: "#8796a4", mark: "#1f86cb", paper: "#ffffff", keel: "#b5473b", ink: "#3b4753", halo: "#ffffff",
}
const KLASIK_K = {
  deep: "#14191f", grid: "#1b2026", s1: "#171e26", s2: "#1a2530", s3: "#1e2f3e", shade: "#0c1116", coast: "#5b626a", cliff: "#1f2225",
  land: ["#2b2e32", "#2b2e32", "#2b2e32", "#7c858f", "#26292c", "#2b2e32"],
  pin: "#1d3346", way: "#4db0ef", plan: "#66727e", burn: "#ef6a60", wait: "#e2a848", body: "#8ea3b6", deck: "#5c6d7d", mark: "#4db0ef", paper: "#e8edf2", keel: "#c25a4d", ink: "#c3ccd5", halo: "#14191f",
}
/** night: kartın kendisi de koyu (açık temada da) · holo: iğneler ışıktan */
export const STYLES = {
  porselen: { kind: "igne", tr: "Porselen", en: "Porcelain", light: PORSELEN, dark: PORSELEN_K },
  hologram: { kind: "igne", tr: "Hologram", en: "Hologram", light: HOLO, dark: HOLO, night: true, holo: true },
  gece: { kind: "tas", tr: "Gece", en: "Night", light: GECE, dark: GECE, night: true },
  klasik: { kind: "sade", tr: "Klasik", en: "Classic", light: KLASIK, dark: KLASIK_K },
}
/** SVG'nin ve açıklamanın okuduğu değişkenler */
export const vars = (c) => ({ "--td-sea": c.way, "--td-plan": c.plan, "--td-burn": c.burn, "--td-wait": c.wait, "--td-hull": c.body, "--td-pin": c.pin, "--td-deep": c.deep, "--td-yazi": c.ink, "--td-hale": c.halo })
