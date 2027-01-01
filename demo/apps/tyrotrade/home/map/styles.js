// Haritanın üç stili. Her biri ayrı bir kara biçimi (kind) ve kendi renkleri; düz ton, renk geçişi yok. Bütün harita renkleri burada durur:
// scene.js (3B) ve paint.js (düz) doğrudan okur, SVG parçaları `vars()` ile aynı renkleri CSS değişkeni olarak alır.
// land: karanın tonları · doga → [çayır, orman, kum, kar, kaya, ağaç] · kat → alçaktan yükseğe · tas → alçaktan yükseğe
const ATLAS = {
  deep: "#6fc9ea", grid: "#66c1e3", s1: "#80d1ee", s2: "#99dcf3", s3: "#bfebf8", shade: "#4fb0d4", coast: "#fff3cf", cliff: "#d8b878",
  land: ["#b9dc8c", "#8ac774", "#f3dfa6", "#ffffff", "#c2b193", "#4e9c5a"],
  way: "#0c3f66", plan: "#39789a", burn: "#dd2f26", wait: "#e07b00", body: "#17344f", deck: "#8fa3b5", mark: "#1f6fb8", paper: "#ffffff", keel: "#c8412f", ink: "#0b3048", halo: "#ffffff",
}
const ATLAS_K = {
  deep: "#103b50", grid: "#144458", s1: "#14475f", s2: "#195670", s3: "#216883", shade: "#0a2937", coast: "#8fae78", cliff: "#5a4e34",
  land: ["#476f4b", "#33593f", "#84724b", "#d5e2e8", "#69645a", "#24482f"],
  pin: "#0a2f42", way: "#e4f5fc", plan: "#86b5c6", burn: "#ff7466", wait: "#ffbd55", body: "#b4c6d6", deck: "#71879b", mark: "#4db6f2", paper: "#f4f8fb", keel: "#d9604f", ink: "#eef8fc", halo: "#103b50",
}
const KAT = {
  deep: "#6aaed9", grid: "#63a7d3", s1: "#79b8df", s2: "#8ec5e6", s3: "#aad6ef", shade: "#3f87b6", coast: "#ffffff", cliff: "#a9bccb",
  land: ["#e6edf3", "#eff4f8", "#f7fafc", "#ffffff", "#ffffff", "#ffffff"],
  way: "#0b2f4d", plan: "#3b6788", burn: "#e0352b", wait: "#e07b00", body: "#15324b", deck: "#8ea2b4", mark: "#1f6fb8", paper: "#ffffff", keel: "#d24a38", ink: "#0f2f49", halo: "#ffffff",
}
const KAT_K = {
  deep: "#14202c", grid: "#182735", s1: "#182836", s2: "#1d3142", s3: "#243d52", shade: "#0a1118", coast: "#74889a", cliff: "#2b3945",
  land: ["#4b5b69", "#576978", "#647787", "#738797", "#8599a8", "#8599a8"],
  pin: "#1a2a38", way: "#dff1fd", plan: "#8fa8bc", burn: "#ff6f63", wait: "#ffb648", body: "#c4d3e0", deck: "#7d92a5", mark: "#4db6f2", paper: "#f4f8fb", keel: "#d9604f", ink: "#eef5fa", halo: "#14202c",
}
const GECE = {
  deep: "#0b1a33", grid: "#10233f", s1: "#0c1c37", s2: "#0e213e", s3: "#122847", shade: "#060f20", coast: "#3b62a0", cliff: "#152c50",
  land: ["#2a4b7c", "#355b92", "#4673b0", "#6c9ad6", "#a6c8f2", "#cfe2fb"],
  pin: "#1d5f9c", way: "#57d5ff", plan: "#7f99c0", burn: "#ff6257", wait: "#ffc451", body: "#dbe6f4", deck: "#90a7c6", mark: "#57d5ff", paper: "#ffffff", keel: "#ff7c6a", ink: "#dbe8fb", halo: "#0b1a33",
}
/** night: kartın kendisi de koyu (açık temada da) */
export const STYLES = {
  atlas: { kind: "doga", tr: "Atlas", en: "Atlas", light: ATLAS, dark: ATLAS_K },
  kat: { kind: "kat", tr: "Kabartma", en: "Relief", light: KAT, dark: KAT_K },
  gece: { kind: "tas", tr: "Gece", en: "Night", light: GECE, dark: GECE, night: true },
}
export const styleOf = (id) => STYLES[id] ?? STYLES.atlas
/** SVG'nin ve açıklamanın okuduğu değişkenler */
export const vars = (c) => ({ "--td-sea": c.way, "--td-plan": c.plan, "--td-burn": c.burn, "--td-wait": c.wait, "--td-hull": c.body, "--td-pin": c.pin ?? c.body, "--td-deep": c.deep, "--td-yazi": c.ink, "--td-hale": c.halo })

/** Doğa lekeleri (Atlas): [boylam, enlem, yarı en, yarı boy]; kabataslaktır, kıyıda kesilir */
export const PATCHES = {
  2: [[5, 22, 20, 8], [24, 22, 13, 8], [-8, 22, 8, 7], [46, 22, 9, 8], [60, 36, 11, 5], [84, 39, 8, 3], [104, 43, 9, 3], [71, 27, 4, 4], [20, -23, 6, 7], [130, -25, 13, 7], [-109, 31, 7, 7], [-69, -23, 2.5, 7], [-69, -46, 4, 6], [47, 6, 4, 5]],
  1: [[-62, -5, 12, 10], [21, 0, 9, 7], [103, 17, 5, 8], [113, 0, 8, 6], [102, 1, 5, 5], [95, 60, 32, 5], [44, 61, 14, 4], [-120, 56, 9, 6], [-96, 54, 14, 4], [-74, 50, 9, 4], [17, 62, 6, 6], [-84, 34, 6, 5], [-6, 7, 8, 3], [138, 37, 4, 5], [141, -5, 7, 5], [112, 27, 6, 4], [14, 50, 9, 3]],
  3: [[-42, 73, 22, 16], [-92, 75, 36, 9], [104, 76, 46, 6], [-150, 71, 14, 3], [-19, 65, 3, 1.5], [60, 75, 9, 4]],
}
