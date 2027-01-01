// 2,5B dünya: pişmiş yeryüzü resmi alçak kabartmalı bir levhaya gerilir, üstünde üç boyutlu taşıtlar durur ve gölgeleri yere düşer.
// Birim: 1 = 1 derece boylam; x doğu, y yukarı, z güney (izdüşümde). set(): ne çizileceği, yalnız değişince. frame(): kamera ve taşıtların yeri, hareket eden her karede;
// orada geometri kurulmaz, yalnız sayı değişir (bu yüzden akar). Yükseklikler birim saklanır: dağ "tall", uçağın yayı "lift" ile çarpılır.
import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, ImageBitmapLoader, InstancedBufferAttribute, InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, Quaternion, Scene, ShaderMaterial, ShadowMaterial, SRGBColorSpace, Texture, Vector3, Vector4 } from "three"
import { Line2 } from "three/examples/jsm/lines/Line2.js"
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { along } from "./geo.js"
import { AREA, dry, high, PICTURE, SMALL } from "./land.js"
import { FOV } from "./look.js"
import { COATS, geoOf, paintAll } from "./models.js"

const RAD = Math.PI / 180, SUN = new Vector3(-13, 17, 7).normalize(), Y = new Vector3(0, 1, 0), MAX = 72
/** Sıradağın tepesi, derece cinsinden: dünyada belirgin, yaklaşınca ölçülü */
export const tallAt = (t) => 4.4 + (1.5 - 4.4) * t
/** Havadaki yük yükselir, düz gider, alçalır (0…1) */
export const climb = (f) => Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, f))) * 1.7)

/** Levha: resim kendi alanına gerilir, köşeler yüksekliğe göre kalkar (birim yükseklik; ölçeği levhanın kendisinde) */
function plate([x0, x1, y0, y1], nx = 240, ny = 120) {
  const P = new Float32Array((nx + 1) * (ny + 1) * 3), U = new Float32Array((nx + 1) * (ny + 1) * 2), I = new Uint32Array(nx * ny * 6)
  for (let j = 0, n = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, n++) { const x = x0 + ((x1 - x0) * i) / nx, y = y0 + ((y1 - y0) * j) / ny; P[n * 3] = x; P[n * 3 + 1] = high(x, y); P[n * 3 + 2] = y; U[n * 2] = i / nx; U[n * 2 + 1] = j / ny }
  for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n += 6) { const a = j * (nx + 1) + i, b = a + nx + 1; I[n] = a; I[n + 1] = b; I[n + 2] = a + 1; I[n + 3] = a + 1; I[n + 4] = b; I[n + 5] = b + 1 }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("uv", new BufferAttribute(U, 2)); g.setIndex(new BufferAttribute(I, 1)); g.computeVertexNormals(); return g
}
/** Resim ayrı iş parçacığında çözülür: sayfa beklemez */
const fetchPicture = (url) => new ImageBitmapLoader().setOptions({ imageOrientation: "none", premultiplyAlpha: "none", colorSpaceConversion: "none" }).loadAsync(url).then((im) => { const t = new Texture(im); t.flipY = false; t.colorSpace = SRGBColorSpace; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.needsUpdate = true; t.source.dataReady = false; return t })
/** Resim ekran kartına şerit şerit verilir, karede en çok birkaç milisaniye: büyük resim hareketi dondurmaz */
function pour(gl, t, gone, done) {
  const c = gl.getContext(), im = t.image, { width: w, height: h } = im; let y = 0
  gl.initTexture(t); const tex = gl.properties.get(t).__webglTexture
  const step = () => {
    if (gone()) return
    const t0 = performance.now(); gl.state.activeTexture(c.TEXTURE0); gl.state.bindTexture(c.TEXTURE_2D, tex)
    c.pixelStorei(c.UNPACK_FLIP_Y_WEBGL, false); c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); c.pixelStorei(c.UNPACK_ALIGNMENT, 4); c.pixelStorei(c.UNPACK_COLORSPACE_CONVERSION_WEBGL, c.NONE)
    while (y < h && performance.now() - t0 < 4) { const n = Math.min(48, h - y); c.pixelStorei(c.UNPACK_SKIP_ROWS, y); c.texSubImage2D(c.TEXTURE_2D, 0, 0, y, w, n, c.RGBA, c.UNSIGNED_BYTE, im); y += n }
    c.pixelStorei(c.UNPACK_SKIP_ROWS, 0)
    if (y < h) requestAnimationFrame(step); else { c.generateMipmap(c.TEXTURE_2D); im.close?.(); requestAnimationFrame(done) }
  }
  step()
}
const DOT_F = "varying vec4 vT; varying float vB; uniform float ratio, rim; uniform vec3 edge; void main(){ float d=length(gl_PointCoord-.5)*2., w=2./(vB*ratio), a=1.-smoothstep(1.-w*1.5,1.,d); if(a<.01) discard; vec3 c=rim>.5?mix(vT.rgb,edge,smoothstep(1.-3.4/vB-w,1.-3.4/vB,d)):vT.rgb; gl_FragColor=vec4(c,a*vT.a); }"
// Kalan yolun noktaları: sık dizilir, uzaktan bakınca her ikincisi söner; aralık ekranda hep aynı kalır
const DOT_V = "attribute float arc, lev; uniform float ratio, pull, tall, lift, off, gate, big; uniform vec4 tone; varying vec4 vT; varying float vB; void main(){ float g=floor(gate), a=lev>g+.5?1.:lev>g-.5?1.-smoothstep(.0,1.,fract(gate)):0.; vT=vec4(tone.rgb,tone.a*a); vB=big; if(a<.02){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; } gl_Position=projectionMatrix*viewMatrix*vec4(position.x,position.y*tall+arc*lift+off,position.z,1.); gl_Position.z-=pull*gl_Position.w; gl_PointSize=big*ratio; }"
const STEP = 0.09 // en sık dizilişte iki nokta arası (derece)
const trails = new WeakMap()
/** Yolun noktaları: bir kez kurulur, taşıt ilerledikçe baştan eksilir */
function trail(way, kind) {
  let m = trails.get(way); if (!m) trails.set(way, (m = {})); if (m[kind]) return m[kind]
  const n = Math.max(2, Math.floor(way.all / STEP)), P = new Float32Array(n * 3), A = new Float32Array(n), L = new Float32Array(n)
  for (let i = 0; i < n; i++) { const f = (i * STEP) / way.all, q = along(way, f); P[i * 3] = q.x; P[i * 3 + 1] = kind === "road" ? high(q.x, q.y) : 0; P[i * 3 + 2] = q.y; A[i] = kind === "air" ? climb(f) : 0; L[i] = i ? Math.min(14, Math.log2(i & -i)) : 14 }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("arc", new Float32BufferAttribute(A, 1)); g.setAttribute("lev", new Float32BufferAttribute(L, 1)); g.n = n
  return (m[kind] = g)
}
/** Yolun a…c arası, birim yükseklikte: karada yerin yüksekliği, havada yay */
const piece = (way, kind, a, c) => { const n = Math.max(1, Math.round(28 * (c - a))), F = kind === "air" ? Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n) : [a, ...way.len.map((l) => l / way.all).filter((f) => f > a && f < c), c]; return F.flatMap((f) => { const q = along(way, f); return [q.x, kind === "air" ? climb(f) : kind === "road" ? high(q.x, q.y) : 0, q.y] }) }
/** Bölge resimleri üst üste gelince hangisi üstte; kenarları yumuşak biter, altındaki levha orada kesilir */
const ORDER = ["avrupa", "asya", "amerika", "afrika", "dunya"], EDGE = 5
const CUT_V = "varying vec2 vAt;", CUT_F = `varying vec2 vAt; uniform vec4 cut[4]; uniform vec4 self; float inside(vec4 r, float e){ vec2 a=min(vAt-r.xz, r.yw-vAt); return min(a.x,a.y)-e; } float keep(){ for(int i=0;i<4;i++) if(inside(cut[i],${EDGE.toFixed(1)})>0.) return 0.; return self.x<self.y?smoothstep(0.,${EDGE.toFixed(1)},inside(self,0.)):1.; }`
const NONE = () => new Vector4(0, -1, 0, -1)

export class World {
  constructor(gl, env, { phone, ready }) {
    this.gl = gl; this.phone = phone; this.scene = new Scene(); this.scene.environment = env; this.cam = new PerspectiveCamera(FOV / RAD, 1, 1, 2000); this.ready = ready
    const sun = (this.sun = new DirectionalLight("#fff2de", 2.7)); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; this.scene.add(sun, sun.target)
    this.night = { value: 0 }; this.ratio = { value: gl.getPixelRatio() }; this.tall = { value: 4.4 }; this.lift = { value: 1 }; this.plates = new Map(); this.cars = new Map(); this.list = []; this.lines = new Map(); this.trails = new Map(); this.shades = []
    this.coat = paintAll({ pull: 0.03 }); this.ghost = paintAll({ pull: 0.03, ghost: true })
    this.ports = new Points(new BufferGeometry(), new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: DOT_V, fragmentShader: DOT_F, uniforms: { ratio: this.ratio, rim: { value: 1 }, pull: { value: 0.022 }, tall: this.tall, lift: this.lift, off: { value: 0.14 }, gate: { value: 0 }, big: { value: 6 }, tone: { value: new Vector4(1, 1, 1, 1) }, edge: { value: new Vector3(...raw("#17344c")) } } })); this.ports.frustumCulled = false; this.ports.renderOrder = 6; this.ports.visible = false; this.scene.add(this.ports)
    this.circle = new LineGeometry().setPositions(CIRCLE.flat()); this.stick = new LineGeometry().setPositions([0, 0, 0, 1, 0, 0]); this.load("dunya")
  }
  /** Yeryüzünün bir parçası. Yaklaşınca o bölgenin ayrıntılı resmi iner, gelene kadar dünya resmi durur */
  load(zone) {
    if (this.plates.has(zone)) return
    const far = zone === "dunya", m = new MeshBasicMaterial({ toneMapped: false, transparent: !far }), A = AREA[zone], set = { done: false, cut: { value: [NONE(), NONE(), NONE(), NONE()] }, self: { value: far ? NONE() : new Vector4(...A) } }
    this.plates.set(zone, set)
    const clip = (h) => { h.uniforms.cut = set.cut; h.uniforms.self = set.self; h.vertexShader = h.vertexShader.replace("void main() {", `${CUT_V} void main() { vAt = position.xz;`); h.fragmentShader = h.fragmentShader.replace("void main() {", `${CUT_F} void main() { float seen = keep(); if (seen < .004) discard;`) }
    m.onBeforeCompile = (h) => { clip(h); h.uniforms.night = this.night; h.fragmentShader = h.fragmentShader.replace("varying vec2 vAt;", "uniform float night; varying vec2 vAt;").replace("#include <map_fragment>", "#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(l), diffuseColor.rgb, .7) * vec3(.19, .25, .37) + vec3(.002, .006, .014), night); diffuseColor.a = seen; }") }
    const shade = new ShadowMaterial({ color: "#0a2238", opacity: this.dark ? 0.55 : 0.34, depthWrite: false }); shade.onBeforeCompile = (h) => { clip(h); h.fragmentShader = h.fragmentShader.replace(/}\s*$/, " gl_FragColor.a *= seen; }") }; this.shades.push(shade)
    fetchPicture(far && this.phone ? SMALL : PICTURE[zone]).then((t) => {
      if (this.gone) return t.dispose()
      t.anisotropy = Math.min(8, this.gl.capabilities.getMaxAnisotropy()); m.map = t
      return pour(this.gl, t, () => this.gone, () => {
      const g = plate(A), o = (set.o = new Mesh(g, m)), s = (set.s = new Mesh(g, shade)); o.frustumCulled = s.frustumCulled = false; s.receiveShadow = true; o.renderOrder = far ? 0 : 1 - ORDER.indexOf(zone) * 0.1; s.renderOrder = far ? 0.3 : 1.5
      if (far) set.more = [-360, 360].map((x) => { const q = new Mesh(g, m); q.position.set(x, -0.05, 0); q.frustumCulled = false; return q }); else o.position.y = s.position.y = 0.012
      this.scene.add(o, s, ...(set.more ?? [])); set.done = true; this.wear()
      if (far) this.ready(); else this.again?.()
      })
    }).catch((e) => { this.plates.delete(zone); if (far) this.ready(e) })
  }
  /** Üstte duran bölge, altındakini kendi alanında keser */
  wear() { ORDER.forEach((z, i) => { const p = this.plates.get(z); if (p) for (let n = 0; n < 4; n++) { const q = n < i && this.plates.get(ORDER[n]); p.cut.value[n].set(...(q?.done ? AREA[ORDER[n]] : [0, -1, 0, -1])) } }) }
  theme(dark) { this.dark = dark; this.night.value = dark ? 1 : 0; this.scene.environmentIntensity = dark ? 0.5 : 0.66; this.sun.intensity = dark ? 2 : 2.7; this.sun.color.set(dark ? "#cfe0ff" : "#fff2de"); for (const s of this.shades) s.opacity = dark ? 0.55 : 0.34; this.ports.material.uniforms.edge.value.set(...raw(dark ? "#6fb6e6" : "#17344c")) }
  /** Çizim ağır geliyorsa: önce gölge, sonra çözünürlük incelir */
  lighten() { const s = this.sun.shadow; if (s.mapSize.x > 2048) { s.mapSize.setScalar(2048); s.map?.dispose(); s.map = null } }

  // ── Ne çizilecek ──
  /** cars: [{ id, mode, coat, load, ghost }] · ways: [{ id, way, kind: "sea"|"road"|"air", from, to, dots, tone, wide, fade, top }] (from…to: gidilen pay, ondan sonrası nokta) · rings: [{ id, r, tone, wide, dash, fade }] · ties: [{ id, tone, wide, fade }] · ports: [[x, y]] */
  set({ cars, ways, rings, ties, ports }) {
    for (const o of this.lines.values()) o.keep = false
    for (const o of this.trails.values()) o.keep = false
    for (const m of ways) {
      if (m.f > 0) { const key = `${m.id}|${m.f.toFixed(5)}`; this.line(`${m.id}_`, { tone: "#08263c", wide: m.wide + 2.6, fade: 0.14 * m.fade, order: 2, kind: m.kind }, key, () => piece(m.way, m.kind, 0, m.f)); this.line(`${m.id}+`, { ...m, order: m.top ? 3.5 : 3 }, key, () => piece(m.way, m.kind, 0, m.f)) }
      if (m.f < 1) this.dots(m)
    }
    this.rings = rings.map((r) => ({ ...r, o: this.line(`o${r.id}`, { ...r, order: 4, dash: r.dash && [5 / r.r, 4 / r.r] }, this.circle) })); this.ties = ties.map((r) => ({ ...r, o: this.line(`${r.id}~`, { ...r, order: 3 }, this.stick) }))
    for (const [k, o] of this.lines) if (!o.keep) { o.visible = false; if (this.lines.size > 260) { this.scene.remove(o); if (o.own) o.geometry.dispose(); o.material.dispose(); this.lines.delete(k) } }
    for (const o of this.trails.values()) o.visible = o.keep
    const at = ports.join(); if (at !== this.portsAt) { this.portsAt = at; const P = new Float32Array(ports.length * 3), N = new Float32Array(ports.length); ports.forEach(([x, y], i) => P.set([x, high(x, y), y], i * 3)); this.ports.geometry.dispose(); const g = (this.ports.geometry = new BufferGeometry()); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("arc", new Float32BufferAttribute(N, 1)); g.setAttribute("lev", new Float32BufferAttribute(N.slice().fill(9), 1)); this.ports.visible = ports.length > 0 }
    this.list = cars; this.sorted = null
  }
  line(key, { tone: c, wide, fade = 1, dash, order = 3, kind }, mark, make) {
    let o = this.lines.get(key)
    if (!o) { const m = new LineMaterial({ transparent: true, depthWrite: false, toneMapped: false }); m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace(/#include <fog_vertex>/, "#include <fog_vertex>\n gl_Position.z -= .018 * gl_Position.w;") }; o = new Line2(make ? new LineGeometry() : mark, m); if (!make) o.computeLineDistances(); o.frustumCulled = false; o.own = Boolean(make); this.scene.add(o); this.lines.set(key, o) }
    if (make && o.mark !== mark) { o.geometry.dispose(); o.geometry = new LineGeometry().setPositions(make()); o.mark = mark }
    const m = o.material; m.color.set(c); m.linewidth = wide; m.opacity = fade; o.renderOrder = order; o.kind = kind; if (Boolean(dash) !== m.dashed) { m.dashed = Boolean(dash); m.needsUpdate = true } if (dash) { m.dashSize = dash[0]; m.gapSize = dash[1] }
    o.keep = true; o.visible = true; return o
  }
  dots(m) {
    let o = this.trails.get(m.id); const g = trail(m.way, m.kind)
    if (!o) { o = new Points(new BufferGeometry(), new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: DOT_V, fragmentShader: DOT_F, uniforms: { ratio: this.ratio, rim: { value: 0 }, pull: { value: 0.02 }, tall: this.tall, lift: this.lift, off: { value: 0 }, gate: { value: 0 }, big: { value: 3 }, tone: { value: new Vector4() }, edge: { value: new Vector3() } } })); o.frustumCulled = false; o.renderOrder = 4; this.scene.add(o); this.trails.set(m.id, o) }
    if (o.src !== g) { o.src = g; o.geometry = new BufferGeometry(); for (const [n, x] of Object.entries(g.attributes)) o.geometry.setAttribute(n, x) }
    o.start = Math.min(g.n, Math.ceil((m.f * m.way.all) / STEP)); o.kind = m.kind; o.gap = m.wide * 2.5 + 1; o.keep = true
    const u = o.material.uniforms; u.tone.value.set(...raw(m.tone), m.fade); u.big.value = m.wide + 1.1
  }

  // ── Kare ──
  /** v: look.js'in eğik bakışı · t: 0 dünya … 1 yakın · at: Map kimlik → { x, y, z, base, turn, px, home, far } · lift: uçağın yayı · goal: gidilen bakış */
  frame(v, w, h, t, at, lift, goal) {
    this.last = [v, w, h, t, at, lift, goal]; if (!w || !h || this.off) return
    const { k, tilt, cx, cy, dist, oy } = v, cam = this.cam, S = Math.sin(tilt), C = Math.cos(tilt), px = 1 / k, half = w / k / 2 + 14, tall = tallAt(t)
    cam.aspect = w / h; cam.near = dist * 0.45; cam.far = dist * 2.4; cam.position.set(cx, dist * C, cy + dist * S); cam.up.set(0, S, -C); cam.lookAt(cx, 0, cy); cam.setViewOffset(w, h, 0, -oy, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    const s = this.sun, q = s.shadow.camera; s.target.position.set(cx, 0, cy); s.position.copy(SUN).multiplyScalar(half * 2).add(s.target.position); q.left = -half; q.right = half; q.top = half * 0.72; q.bottom = -half * 0.72; q.near = half * 0.6; q.far = half * 3.6; q.updateProjectionMatrix(); s.shadow.normalBias = 0.6 * px
    this.tall.value = tall; this.lift.value = lift; this.ratio.value = this.gl.getPixelRatio(); this.ports.material.uniforms.big.value = 6.2 + 2.2 * t
    // Yaklaşılan yerin ayrıntılı resmi
    if (goal) { const wide = w / goal.k, z = wide < 150 && ORDER.find((z) => { const A = AREA[z]; return z !== "dunya" && goal.cx > A[0] + wide * 0.3 && goal.cx < A[1] - wide * 0.3 && goal.cy > A[2] + 12 && goal.cy < A[3] - 12 }); if (z && !this.plates.has(z)) this.load(z) }
    for (const p of this.plates.values()) if (p.o) for (const m of [p.o, p.s, ...(p.more ?? [])]) m.scale.y = tall
    for (const o of this.lines.values()) if (o.visible && o.own) { o.scale.y = o.kind === "air" ? lift : o.kind === "road" ? tall : 1; o.position.y = o.kind === "road" ? 0.12 + 0.6 * px : 0 }
    for (const o of this.trails.values()) if (o.visible) { const u = o.material.uniforms; u.off.value = o.kind === "road" ? 0.12 + 0.6 * px : 0; u.gate.value = Math.max(0, Math.log2((o.gap * px) / STEP)); o.geometry.setDrawRange(o.start, Infinity) }
    for (const r of this.rings ?? []) { const c = at.get(r.id); if (c) { r.o.position.set(c.x, c.base + 0.02, c.y); r.o.scale.setScalar(c.px * 0.6 * px) } }
    for (const r of this.ties ?? []) { const c = at.get(r.id); if (!c) continue; const dx = c.home[0] - c.x, dy = c.home[1] - c.y; r.o.visible = c.far > 14; r.o.position.set(c.x, c.base + 0.02, c.y); r.o.rotation.y = -Math.atan2(dy, dx); r.o.scale.set(Math.hypot(dx, dy) || 1e-4, 1, 1) }
    this.put(at, px, !this.phone && t > 0.6)
    this.gl.shadowMap.needsUpdate = true; this.gl.render(this.scene, cam)
  }
  redraw() { if (this.last) this.frame(...this.last) }
  /** Türe göre tek çizim; yakın bakışta tam model, dünyada hafifi. Renkler yalnız liste değişince yazılır */
  put(at, px, full) {
    if (!this.sorted || this.full !== full) {
      this.full = full; const by = new Map(); for (const m of this.list) { const k = `${m.mode}|${full ? "" : "-"}|${m.ghost ? "g" : ""}`; if (!by.has(k)) by.set(k, []); by.get(k).push(m) }
      for (const o of this.cars.values()) o.visible = false
      this.sorted = [...by].map(([k, list]) => { const o = this.fleet(k), A = o.geometry.attributes.iA, B = o.geometry.attributes.iB; list.length = Math.min(MAX, list.length); o.visible = true; o.count = list.length; list.forEach((m, i) => { A.setXYZ(i, ...tone(COATS[m.mode][m.coat])); B.setXYZ(i, ...tone(m.load)) }); A.needsUpdate = B.needsUpdate = true; return [o, list] })
    }
    for (const [o, list] of this.sorted) { list.forEach((m, i) => { const c = at.get(m.id); if (c) o.setMatrixAt(i, M4.compose(P3.set(c.x, c.z + 0.02, c.y), Q4.setFromAxisAngle(Y, -c.turn * RAD), S3.setScalar(c.px * px))) }); o.instanceMatrix.needsUpdate = true }
  }
  fleet(k) {
    let o = this.cars.get(k); if (o) return o
    const [mode, lite, ghost] = k.split("|"), base = geoOf(mode, Boolean(lite)), g = new BufferGeometry(); for (const [n, a] of Object.entries(base.attributes)) g.setAttribute(n, a); g.boundingSphere = base.boundingSphere; for (const n of ["iA", "iB"]) g.setAttribute(n, new InstancedBufferAttribute(new Float32Array(MAX * 3), 3))
    o = new InstancedMesh(g, ghost ? this.ghost : this.coat, MAX); o.frustumCulled = false; o.castShadow = !ghost; o.receiveShadow = !ghost; o.renderOrder = 5; o.visible = false; this.scene.add(o); this.cars.set(k, o); return o
  }
  /** Boş anda hazırlık: yakın bakışın tam modelleri ve Avrupa'nın resmi önden hazırlanır, ilk yaklaşmada takılma olmaz */
  warm(more = []) {
    if (this.phone || navigator.connection?.saveData) return
    const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 120)), ready = (k) => { const o = this.fleet(k); if (o.visible || this.off) return; o.visible = true; o.count = 1; o.setMatrixAt(0, M4.makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; this.redraw(); o.visible = false }
    const todo = [() => this.load("avrupa"), ...new Set(this.list.map((m) => `${m.mode}||${m.ghost ? "g" : ""}`)), ...more], next = () => { if (this.gone) return; const k = todo.shift(); if (!k) return; if (typeof k === "string") ready(k); else k(); idle(next, { timeout: 2500 }) }
    idle(next, { timeout: 2500 })
  }
  close() {
    this.gone = true
    for (const p of this.plates.values()) { p.o?.geometry.dispose(); p.o?.material.map?.dispose(); p.o?.material.dispose(); p.s?.material.dispose() } for (const o of this.lines.values()) { if (o.own) o.geometry.dispose(); o.material.dispose() } for (const o of this.trails.values()) { o.geometry.dispose(); o.material.dispose() } for (const o of this.cars.values()) { o.geometry.dispose(); o.dispose() } this.circle.dispose(); this.stick.dispose()
  }
}
const M4 = new Matrix4(), P3 = new Vector3(), Q4 = new Quaternion(), S3 = new Vector3()
const TONES = new Map(), CIRCLE = Array.from({ length: 65 }, (_, i) => [Math.cos((i / 64) * 6.2832), 0, Math.sin((i / 64) * 6.2832)])
/** "#rrggbb" → doğrusal [r, g, b]. Noktalar ekrana dönüşümsüz yazılır: onlara raw() */
const raw = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
function tone(c) { if (!TONES.has(c)) TONES.set(c, new Color(c).toArray()); return TONES.get(c) }
