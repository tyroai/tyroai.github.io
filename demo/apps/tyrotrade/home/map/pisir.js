// Tarayıcı tarafı: yeryüzünü (renk, kabartma, ışık) bir kez resme döker; uygulama açılışta yalnız o resmi indirir. Çağıran: pisir.mjs.
// Kıyı gerçek (Natural Earth 10m), renk ve yükseklik elle kurulan kuşaklar ve sıradağlar + gürültü.
import * as T from "three"
import { COATS, geoOf, paintAll, studio } from "./models.js"

export const RAD = Math.PI / 180, my = (lat) => (-1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD))) / RAD, latOf = (m) => (2.5 * (Math.atan(Math.exp(-0.8 * m * RAD)) - Math.PI / 4)) / RAD
const TILT = 0.68, cv = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }), EW = 4096, EH = 2048, ex = (l) => ((l + 180) / 360) * EW, ey = (l) => ((90 - l) / 180) * EH, DEG = EW / 360

/** Sıradağlar: [genişlik (derece), güç, ...noktalar] */
const RIDGES = [[3.4, 0.95, [72, 36], [78, 32], [86, 29], [95, 29]], [4.8, 0.6, [80, 34], [90, 34], [98, 33]], [2, 0.8, [70, 39], [80, 43], [88, 44]], [1.8, 0.7, [84, 48], [95, 50]], [2, 0.9, [-77, 0], [-79, -8], [-72, -16], [-68, -24], [-70, -34], [-73, -46]], [3, 0.7, [-122, 50], [-114, 44], [-106, 38], [-104, 28]], [1.2, 0.5, [-135, 60], [-123, 49]], [1, 0.42, [-82, 35], [-76, 41]], [1.1, 0.95, [6, 44.3], [7.3, 45.8], [10, 46.8], [14, 47]], [1.1, 0.85, [39, 43.4], [44, 42.7], [47.5, 41.4]],
  [1.6, 0.65, [45, 37], [50, 32], [55, 29]], [1.1, 0.55, [30, 37], [35, 37.4], [38, 38.4], [43, 39]], [0.8, 0.5, [33, 41.2], [38, 40.7], [42, 41]], [1, 0.45, [59, 52], [60, 64]], [1.2, 0.55, [-6, 32], [4, 35]], [2, 0.6, [38, 12], [39, 7]], [1, 0.6, [36, 0], [34, -8]], [1.2, 0.5, [28, -30], [30, -27]], [1, 0.65, [7, 60], [14, 66]], [1, 0.4, [148, -36], [146, -22]], [0.8, 0.55, [22.5, 42], [24.5, 42.7]], [0.9, 0.5, [20, 42.5], [17, 44], [14.5, 45.6]], [0.7, 0.5, [18.5, 49.3], [22, 49], [25, 47.3], [26, 45.6], [23, 45.4]], [0.6, 0.42, [9, 44.4], [13.4, 42.4], [16, 39.5]], [0.6, 0.45, [21, 39.8], [22, 38]],
  [1.2, 0.5, [102, 26], [104, 31]], [0.7, 0.6, [73.6, 9.5], [74.5, 15], [73.8, 19]], [1.1, 0.5, [98, 20], [99, 26]], [0.7, 0.6, [-1.5, 43], [2, 42.5]], [0.8, 0.4, [-6, 43], [-4, 40.4], [-3, 37]], [0.8, 0.5, [137, 35.6], [140.3, 40]], [0.7, 0.45, [96, 4.5], [101, -1], [104.5, -5]], [1, 0.6, [134, -3.6], [141, -5], [147, -8.5]], [0.8, 0.4, [107, 11], [106, 17]], [0.8, 0.4, [-44, -22], [-42, -16]], [0.6, 0.35, [-100, 20], [-98, 17]], [1.6, 0.35, [115, 60], [140, 66]], [0.7, 0.4, [168, -44.5], [172, -42]]]
/** Kurak, nemli, buzlu yerler: [boylam, enlem, yarıçap x, y, renk] */
const PATCHES = [[10, 23, 28, 8, "#ecd6a8"], [46, 23, 12, 9, "#ead2a1"], [62, 33, 9, 5, "#d9c498"], [88, 40, 18, 5, "#dfcba3"], [106, 42, 14, 5, "#dbc9a0"], [133, -25, 16, 8, "#e0b385"], [78, 22, 9, 9, "#b9bf80"], [104, 17, 9, 9, "#7cab6a"], [112, 29, 11, 8, "#8cb075"], [22, 4, 16, 9, "#5c9a5d"], [-62, -6, 16, 12, "#5c9a5d"], [18, -24, 7, 7, "#e0c595"], [-105, 36, 10, 9, "#d5c092"], [-85, 38, 12, 9, "#8fb076"], [10, 49, 16, 7, "#93b378"], [34, 39, 9, 3, "#c5c189"], [-42, 73, 16, 12, "#fafcfd"], [-70, -30, 4, 16, "#cdb88d"], [115, 0, 9, 7, "#5c9a5d"], [140, -6, 8, 5, "#5c9a5d"], [45, 5, 6, 8, "#d9c592"], [-4, 39, 6, 3, "#c3bd83"], [41, 41, 3, 1, "#7fa96c"], [26, 52, 14, 6, "#8fb176"], [-8, 53, 4, 4, "#7fb06c"]]
const LAKES = [[33, -1, 1.3, 1.2], [-87.5, 47.7, 3, 0.75], [-87, 44, 0.7, 2.2], [-82.3, 44.9, 1, 1.2], [-81, 42.2, 2, 0.35], [-77.8, 43.7, 1.4, 0.3], [31.5, 60.8, 0.9, 0.8], [35.5, 61.7, 0.6, 0.9], [43, 38.6, 0.55, 0.28], [75, 46.5, 2, 0.2], [13.4, 58.9, 0.7, 0.5], [-98, 52.5, 0.7, 1.6], [-114, 61.7, 2.4, 0.5], [-121, 66, 2, 0.6], [36.6, 4, 0.25, 1.1]], RIFTS = [[0.5, [104, 51.6], [107, 53], [109.6, 55.6]], [0.45, [29.3, -3.6], [29.8, -6], [31, -8.6]], [0.42, [34, -9.8], [34.6, -12], [35, -14.3]]]
const BELTS = [[90, "#f4f7f8"], [72, "#e9eeee"], [66, "#a9b5a0"], [58, "#7c9a70"], [46, "#9bb075"], [36, "#bdbb84"], [26, "#e2cb9b"], [16, "#cfc486"], [8, "#74a664"], [-8, "#639f5f"], [-18, "#b0b97a"], [-28, "#d2c08f"], [-40, "#9ab07a"], [-56, "#a9b5a0"], [-64, "#f4f7f8"]]

function globe() { // bütün dünya için ortak katmanlar (enlem boylam düzeninde)
  const bio = cv(1024, 512), e = bio.getContext("2d"), G = e.createLinearGradient(0, 0, 0, 512); BELTS.forEach(([l, c]) => G.addColorStop((90 - l) / 180, c)); e.fillStyle = G; e.fillRect(0, 0, 1024, 512); e.filter = "blur(9px)"
  for (const [x, y, rx, ry, c] of PATCHES) { e.fillStyle = c; e.beginPath(); e.ellipse(((x + 180) / 360) * 1024, ((90 - y) / 180) * 512, (rx / 360) * 1024, (ry / 180) * 512, 0, 0, 7); e.fill() }
  const el = cv(EW, EH), f = el.getContext("2d"); f.fillStyle = "#000"; f.fillRect(0, 0, EW, EH); f.filter = "blur(7px)"; f.lineCap = f.lineJoin = "round"
  for (const [w, k, ...p] of RIDGES) { f.strokeStyle = `rgba(255,255,255,${k})`; f.lineWidth = w * DEG; f.beginPath(); p.forEach(([x, y], i) => f[i ? "lineTo" : "moveTo"](ex(x), ey(y))); f.stroke() }
  const la = cv(EW, EH), g = la.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, EW, EH); g.fillStyle = g.strokeStyle = "#fff"; g.lineCap = g.lineJoin = "round"; g.filter = "blur(1.5px)"
  for (const [x, y, rx, ry] of LAKES) { g.beginPath(); g.ellipse(ex(x), ey(y), rx * DEG, ry * DEG, 0, 0, 7); g.fill() } for (const [w, ...p] of RIFTS) { g.lineWidth = w * DEG; g.beginPath(); p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](ex(x), ey(y))); g.stroke() }
  return { bio, el, la }
}
/** Kara kalıbı: alanın kendi izdüşümünde, kenarda M px pay */
function mould(LAND, [x0, x1, y0, y1], W, H, M) {
  const c = cv(W + M * 2, H + M * 2), a = c.getContext("2d"), k = W / (x1 - x0), kx = W / (x1 - x0), ky = H / (y1 - y0), X = (l) => (l - x0) * kx + M, Y = (m) => (m - y0) * ky + M; a.fillStyle = "#000"; a.fillRect(0, 0, c.width, c.height); a.fillStyle = "#fff"
  for (const poly of LAND) { const o = poly[0]; let l = 1e9, r = -1e9, t = 1e9, b = -1e9; for (const [x, y] of o) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) } if ((r - l) * k < 1.6 && (b - t) * k < 1.6) continue
    for (const d of [-360, 0, 360]) { if (X(r + d) < 0 || X(l + d) > c.width || Y(b) < 0 || Y(t) > c.height) continue; a.beginPath(); for (const ring of poly) { ring.forEach(([x, y], i) => a[i ? "lineTo" : "moveTo"](X(x + d), Y(y))); a.closePath() } a.fill("evenodd") } }
  const soft = (deg, w) => { const s = cv(w, Math.round((w * c.height) / c.width)), q = s.getContext("2d"); q.filter = `blur(${(deg * k * w) / c.width}px)`; q.drawImage(c, 0, 0, s.width, s.height); return [s, q] }
  const [shelf, q] = soft(1.7, 1024); q.globalAlpha = 0.5; q.filter = `blur(${(6 * k * 1024) / c.width}px)`; q.drawImage(c, 0, 0, shelf.width, shelf.height)
  return { mask: c, shelf, coast: soft(0.8, 2048)[0] }
}
const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float fbm(vec3 p){float a=.5,r=0.;for(int i=0;i<OCT;i++){r+=a*n3(p);p=p*2.03+1.7;a*=.5;}return r;}`
const SKIN = `varying vec2 v; uniform sampler2D mask,shelf,coast,bio,elev,lake; uniform vec4 area,pad; uniform int out1; uniform vec3 s0,s1,s2; const float R=.017453293;
vec3 P(vec2 g){ return vec3(cos(g.y*R)*cos(g.x*R),sin(g.y*R),-cos(g.y*R)*sin(g.x*R)); } vec2 G(vec2 m){ return vec2(m.x,2.5*(atan(exp(-.8*m.y*R))-.785398163)/R); } vec2 uvOf(vec2 g){ return vec2(g.x/360.+.5,g.y/180.+.5); }
vec2 here(vec2 m){ vec2 q=vec2((m.x-area.x)/(area.y-area.x),(area.w-m.y)/(area.w-area.z)); return pad.xy+q*pad.zw; }
float lakeAt(vec2 g){ vec3 n=P(g); return smoothstep(.4,.6,texture2D(lake,uvOf(g+(vec2(fbm(n*60.),fbm(n*60.+4.))-.5)*1.1)).r); }
float landAt(vec2 m){ vec2 g=G(m); return step(-60.,g.y)*smoothstep(.35,.65,texture2D(mask,here(m)).r)*(1.-lakeAt(g)); }
float hgt(vec2 g){ vec3 n=P(g); float e=texture2D(elev,uvOf(g+(vec2(fbm(n*22.),fbm(n*22.+3.))-.5)*3.2)).r, r=1.-abs(2.*fbm(n*38.)-1.), r2=1.-abs(2.*fbm(n*92.+4.)-1.), r3=1.-abs(2.*fbm(n*230.+2.)-1.); return e*(.40+r*r*.46+r2*r2*.24+r3*r3*FINE)+.15*fbm(n*24.)+.05*fbm(n*100.); }
void main(){ vec2 m=vec2(mix(area.x,area.y,v.x),mix(area.w,area.z,v.y)), g=G(m); float land=landAt(m), e=STEP; vec3 n=P(g);
 if(out1==1){ float h=hgt(g), hx=hgt(G(m+vec2(e,0.))), hy=hgt(G(m+vec2(0.,e))), c=STEP*.86; vec2 d=vec2(hx-h,hy-h)*land*(1.26/e); d+=vec2(landAt(m+vec2(c,0.))-landAt(m-vec2(c,0.)),landAt(m+vec2(0.,c))-landAt(m-vec2(0.,c)))*.8; d+=(1.-land)*(vec2(fbm(n*13.+2.)-fbm(P(G(m+vec2(.5,0.)))*13.+2.),fbm(n*13.+2.)-fbm(P(G(m+vec2(0.,.5)))*13.+2.))*1.6+(vec2(fbm(n*210.),fbm(n*210.+7.))-.5)*.10); gl_FragColor=vec4(normalize(vec3(-d.x,d.y,1.))*.5+.5,1.); return; }
 vec2 u=here(m); float sf=texture2D(shelf,u).r*step(-58.,g.y), h=hgt(g), ct=texture2D(coast,u).r;
 vec3 b=texture2D(bio,uvOf(g+(vec2(fbm(n*20.),fbm(n*20.+2.))-.5)*7.)).rgb; b*=.80+.42*fbm(n*30.); b=mix(b,b*.74,.45*smoothstep(.45,.7,fbm(n*75.))*smoothstep(.2,.5,b.g-b.r+.25)); b*=.93+.14*fbm(n*320.); b=mix(b,vec3(.58,.50,.40),smoothstep(.24,.62,h)*.5); b=mix(b,vec3(.97,.985,1.),smoothstep(.60,.80,h)*.95); b=mix(b,vec3(.95,.90,.76),(1.-smoothstep(.5,.66,ct))*.28);
 vec3 o=mix(s0,s1,smoothstep(.04,.34,sf+.10*(fbm(n*14.)-.5))); o=mix(o,s2,smoothstep(.36,.66,sf)*.95); float bt=fbm(n*6.+fbm(n*11.)*1.3), rg=1.-abs(2.*fbm(n*13.+2.)-1.); o*=.80+.40*bt; o=mix(o,o*1.22+vec3(.0,.012,.02),smoothstep(.62,.95,rg)*.55*(1.-sf)); o=mix(o,s2,smoothstep(.62,.86,ct)*.35); o=mix(o,s1,lakeAt(g)*.5); float ds=texture2D(coast,here(m+vec2(-.55,-.62))).r; o*=1.-.26*smoothstep(.3,.9,ds);
 gl_FragColor=vec4(mix(o,b,land),mix(.16,.92,land)); }`
const tex = (c, s) => { const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = T.SRGBColorSpace; return t }

let G, gl
export async function start(LAND) { window.LAND = LAND; G = globe(); gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.toneMapping = T.NeutralToneMapping; window.env = studio(gl) }
/** area: [batı, doğu, kuzey, güney] (güney ve kuzey izdüşümde) → WebP (data url) */
export function ground(area, W, q = 0.84, small) {
  const H = Math.round((W * (area[3] - area[2])) / (area[1] - area[0])), M = 160, src = mould(window.LAND, area, W, H, M), k = W / (area[1] - area[0]), fine = k > 15
  const U = { mask: { value: tex(src.mask) }, shelf: { value: tex(src.shelf) }, coast: { value: tex(src.coast) }, bio: { value: tex(G.bio, true) }, elev: { value: tex(G.el) }, lake: { value: tex(G.la) }, area: { value: new T.Vector4(...area) }, pad: { value: new T.Vector4(M / (W + M * 2), M / (H + M * 2), W / (W + M * 2), H / (H + M * 2)) }, out1: { value: 0 }, s0: { value: new T.Color("#3a83ad") }, s1: { value: new T.Color("#62abc9") }, s2: { value: new T.Color("#b2e0e2") } }
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, defines: { OCT: fine ? 8 : 6, STEP: (fine ? 0.07 : 0.14).toFixed(3), FINE: fine ? ".14" : ".0" }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: NOISE + SKIN })), s = new T.Scene(), c0 = new T.Camera(); quad.frustumCulled = false; s.add(quad)
  const pass = (i) => { U.out1.value = i; const r = new T.WebGLRenderTarget(W, H, { type: i ? T.UnsignedByteType : T.HalfFloatType, depthBuffer: false }); gl.setRenderTarget(r); gl.render(s, c0); gl.setRenderTarget(null); return r }, map = pass(0), nor = pass(1)
  // Işık da resme girer: eğik bakışın açısıyla, düz levha üstünde
  const aw = (area[1] - area[0]) / 10, ah = (area[3] - area[2]) / 10, lit = new T.Scene(), mat = new T.MeshStandardMaterial({ map: map.texture, normalMap: nor.texture, roughness: 1 }); mat.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace("#include <map_fragment>", "vec4 pis = texture2D(map, vMapUv); diffuseColor.rgb *= pis.rgb;").replace("#include <roughnessmap_fragment>", "float roughnessFactor = pis.a;") }
  const sun = new T.DirectionalLight("#fff2de", 2.7); sun.position.set(-13, 17, 7); lit.add(new T.Mesh(new T.PlaneGeometry(aw, ah).rotateX(-Math.PI / 2), mat), sun); lit.environment = window.env; lit.environmentIntensity = 0.62
  const cam = new T.OrthographicCamera(-aw / 2, aw / 2, (ah / 2) * Math.cos(TILT), (-ah / 2) * Math.cos(TILT), 1, 400); cam.position.set(0, 200 * Math.cos(TILT), 200 * Math.sin(TILT)); cam.lookAt(0, 0, 0)
  gl.setSize(W, H, false); gl.render(lit, cam); const url = gl.domElement.toDataURL("image/webp", q), out = { url, w: W, h: H }
  if (small) { const t = cv(small, Math.round((small * H) / W)), a = t.getContext("2d"); a.imageSmoothingQuality = "high"; a.drawImage(gl.domElement, 0, 0, t.width, t.height); out.small = t.toDataURL("image/webp", 0.82) }
  for (const r of [map, nor]) r.dispose(); Object.values(U).forEach((x) => x.value?.isTexture && x.value.dispose()); return out
}
/** Yükseklik (1,5 derecelik ızgara, 0…255) ve deniz kalıbı (yarım derece, bit) */
export function heights() {
  const w = 240, h = 104, c = cv(w, h), a = c.getContext("2d", { willReadFrequently: true }), top = ey(90), H = ey(90 - h * 1.5) - top; a.filter = "blur(.7px)"; a.drawImage(G.el, 0, top, EW, H, 0, 0, w, h); const e = a.getImageData(0, 0, w, h).data, up = new Uint8Array(w * h).map((_, i) => e[i * 4])
  const W = 720, L = 312, b = cv(W, L), q = b.getContext("2d", { willReadFrequently: true }); q.fillStyle = "#fff"; for (const poly of window.LAND) for (const d of [-360, 0, 360]) { q.beginPath(); for (const r of poly) { r.forEach(([x, m], i) => q[i ? "lineTo" : "moveTo"]((x + d + 180) * 2, (90 - latOf(m)) * 2)); q.closePath() } q.fill("evenodd") }
  const d = q.getImageData(0, 0, W, L).data, bits = new Uint8Array((W * L) / 8); for (let i = 0; i < W * L; i++) if (d[i * 4 + 3] > 110) bits[i >> 3] |= 1 << (i & 7)
  const b64 = (u) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s) }; return { w, h, step: 1.5, up: b64(up), W, L, land: b64(bits) }
}
/** Karar şeridindeki küçük resimler: her tür, her renk */
export function portraits() {
  const W = 400, H = 168, out = {}; gl.setSize(W, H, false); const s = new T.Scene(); s.environment = window.env; s.environmentIntensity = 0.85; const sun = new T.DirectionalLight("#fff4e4", 2.4); sun.position.set(-1.5, 3, 2.6); s.add(sun); const c = new T.PerspectiveCamera(16, W / H, 0.1, 20); c.position.set(1.5, 1.05, 3.1); c.zoom = 2.3; c.updateProjectionMatrix(); c.lookAt(0, 0.05, 0); const m = paintAll()
  const size = { truck: 0.86, air: 0.92, rail: 1.02, ship: 1, box: 1.02 }; for (const [mode, coats] of Object.entries(COATS)) coats.forEach((col, i) => { const g = geoOf(mode).clone(), one = (n, v) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(new T.Color(v).toArray()), 3)); one("iA", col); one("iB", mode === "ship" ? "#a9b3ba" : mode === "truck" ? col : "#c9a25a"); const o = new T.InstancedMesh(g, m, 1); o.setMatrixAt(0, new T.Matrix4().makeScale(size[mode], size[mode], size[mode])); o.frustumCulled = false; s.add(o); gl.render(s, c); out[`${mode}${i}`] = gl.domElement.toDataURL("image/webp", 0.86); s.remove(o) })
  return out
}
/** Su: 90 dalganın toplamından yüzey eğimi (kenarları birleşir) */
export function waves(N = 512) {
  const h = new Float32Array(N * N), c = cv(N, N), a = c.getContext("2d"), im = a.createImageData(N, N); let sd = 7; const rn = () => ((sd = (sd * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < 90; i++) { const fx = Math.round((rn() - 0.5) * 46), fy = Math.round((rn() - 0.5) * 46), A = 1 / (Math.hypot(fx, fy) || 1) ** 1.15, ph = rn() * 6.3; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] += A * Math.sin(((fx * x + fy * y) / N) * 6.2832 + ph) }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = (i, j) => h[((y + j + N) % N) * N + ((x + i + N) % N)], dx = (q(1, 0) - q(-1, 0)) * 3, dy = (q(0, 1) - q(0, -1)) * 3, l = Math.hypot(dx, dy, 1); im.data.set([(-dx / l) * 127 + 128, (-dy / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * N + x) * 4) }
  a.putImageData(im, 0, 0); return c.toDataURL("image/webp", 0.92)
}
