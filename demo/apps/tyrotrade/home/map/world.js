// 2,5B dünya: pişmiş yeryüzü resmi alçak kabartmalı bir levhaya gerilir, üstünde üç boyutlu taşıtlar durur ve gölgeleri yere düşer.
// Birim: 1 = 1 derece boylam; x doğu, y yukarı, z güney (izdüşümde). Kamera look.js'in eğik bakışıyla aynı; etiket ve tıklama SeaMap'te. Yalnız bir şey değişince çizilir.
import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PerspectiveCamera, Points, Quaternion, Scene, ShaderMaterial, ShadowMaterial, SRGBColorSpace, TextureLoader, Vector3 } from "three"
import { Line2 } from "three/examples/jsm/lines/Line2.js"
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { AREA, dry, high, PICTURE, SMALL } from "./land.js"
import { FOV } from "./look.js"
import { COATS, geoOf, paintAll } from "./models.js"

const RAD = Math.PI / 180, SUN = new Vector3(-13, 17, 7).normalize(), Y = new Vector3(0, 1, 0), MAX = 72
/** Sıradağın tepesi, derece cinsinden: dünyada belirgin, yaklaşınca ölçülü */
const TALL = { dunya: 4.4 }, tallOf = (zone) => TALL[zone] ?? 1.5
export const topOf = (x, y, zone) => high(x, y) * tallOf(zone) + (dry(x, y) ? 0.12 : 0)

/** Levha: resim kendi alanına gerilir, köşeler yüksekliğe göre kalkar */
function plate([x0, x1, y0, y1], tall, nx = 260, ny = 130) {
  const P = new Float32Array((nx + 1) * (ny + 1) * 3), U = new Float32Array((nx + 1) * (ny + 1) * 2), I = new Uint32Array(nx * ny * 6)
  for (let j = 0, n = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, n++) { const x = x0 + ((x1 - x0) * i) / nx, y = y0 + ((y1 - y0) * j) / ny; P.set([x, high(x, y) * tall, y], n * 3); U.set([i / nx, 1 - j / ny], n * 2) }
  for (let j = 0, n = 0; j < ny; j++) for (let i = 0; i < nx; i++, n += 6) { const a = j * (nx + 1) + i, b = a + nx + 1; I.set([a, b, a + 1, a + 1, b, b + 1], n) }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(P, 3)); g.setAttribute("uv", new BufferAttribute(U, 2)); g.setIndex(new BufferAttribute(I, 1)); g.computeVertexNormals(); return g
}
const DOT_V = "attribute vec4 tone; attribute float big; uniform float ratio, pull; varying vec4 vT; varying float vB; void main(){ vT=tone; vB=big; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); gl_Position.z-=pull*gl_Position.w; gl_PointSize=big*ratio; }"
const DOT_F = "varying vec4 vT; varying float vB; uniform float ratio, rim; uniform vec3 edge; void main(){ float d=length(gl_PointCoord-.5)*2., w=2./(vB*ratio), a=1.-smoothstep(1.-w*1.5,1.,d); if(a<.01) discard; vec3 c=rim>.5?mix(vT.rgb,edge,smoothstep(1.-3.4/vB-w,1.-3.4/vB,d)):vT.rgb; gl_FragColor=vec4(c,a*vT.a); }"

export class World {
  constructor(gl, env, { phone, ready }) {
    this.gl = gl; this.phone = phone; this.scene = new Scene(); this.scene.environment = env; this.cam = new PerspectiveCamera(FOV / RAD, 1, 1, 2000); this.ready = ready
    const sun = (this.sun = new DirectionalLight("#fff2de", 2.7)); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; this.scene.add(sun, sun.target)
    this.night = { value: 0 }; this.shade = new ShadowMaterial({ color: "#0a2238", opacity: 0.34, depthWrite: false }); this.plates = new Map(); this.cars = new Map(); this.now = new Map(); this.lines = new Map()
    this.coat = paintAll({ pull: 0.03 }); this.ghost = paintAll({ pull: 0.03, ghost: true })
    const dots = (rim, order, pull) => { const m = new ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: DOT_V, fragmentShader: DOT_F, uniforms: { ratio: { value: gl.getPixelRatio() }, rim: { value: rim }, pull: { value: pull }, edge: { value: new Vector3(...raw("#17344c")) } } }), o = new Points(new BufferGeometry(), m); o.frustumCulled = false; o.renderOrder = order; this.scene.add(o); return o }
    this.trail = dots(0, 4, 0.02); this.ports = dots(1, 6, 0.022)
    this.place("dunya")
  }
  /** Yeryüzünü takar. Yaklaşınca o bölgenin ayrıntılı resmi iner, gelene kadar dünya resmi durur */
  place(zone) {
    this.zone = zone
    if (!this.plates.has(zone)) {
      const far = zone === "dunya", m = new MeshBasicMaterial({ toneMapped: false }), g = plate(AREA[zone], tallOf(zone)), o = new Mesh(g, m), s = new Mesh(g, this.shade), set = { o, s, done: false }
      m.onBeforeCompile = (h) => { h.uniforms.night = this.night; h.fragmentShader = h.fragmentShader.replace("void main() {", "uniform float night; void main() {").replace("#include <map_fragment>", "#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(l), diffuseColor.rgb, .7) * vec3(.19, .25, .37) + vec3(.002, .006, .014), night); }") }
      o.frustumCulled = s.frustumCulled = false; s.receiveShadow = true; s.renderOrder = 1; o.visible = s.visible = false; if (!far) o.position.y = s.position.y = 0.01; this.scene.add(o, s); this.plates.set(zone, set)
      if (far) set.more = [-360, 360].map((x) => { const q = new Mesh(g, m); q.position.set(x, -0.05, 0); q.frustumCulled = false; this.scene.add(q); return q })
      new TextureLoader().load(far && this.phone ? SMALL : PICTURE[zone], (t) => { if (this.gone) return t.dispose(); t.colorSpace = SRGBColorSpace; t.anisotropy = this.gl.capabilities.getMaxAnisotropy(); m.map = t; m.needsUpdate = true; this.gl.initTexture(t); set.done = true; this.wear(); if (far) this.ready() }, undefined, () => far && this.ready(new Error("resim")))
    }
    this.wear()
  }
  wear() {
    { const q = this.plates.get("dunya"), h = tallOf(this.zone) / tallOf("dunya"); for (const m of [q.o, q.s, ...(q.more ?? [])]) m.scale.y = h }
    const on = this.plates.get(this.zone).done ? this.zone : "dunya"
    for (const [z, p] of this.plates) { p.o.visible = p.done && (z === "dunya" || z === on); p.s.visible = z === on && p.done; p.more?.forEach((q) => { q.visible = p.done && on === "dunya" }) }
    if (this.last) this.draw(...this.last)
  }
  theme(dark) { this.night.value = dark ? 1 : 0; this.scene.environmentIntensity = dark ? 0.5 : 0.66; this.sun.intensity = dark ? 2 : 2.7; this.sun.color.set(dark ? "#cfe0ff" : "#fff2de"); this.shade.opacity = dark ? 0.55 : 0.34; this.ports.material.uniforms.edge.value.set(...raw(dark ? "#6fb6e6" : "#17344c")) }
  /** v: look.js'in eğik bakışı · cars: [{ id, mode, coat, load, ghost, x, y, z, turn, px, on }] · ways: [{ id, done, left, tone, wide, fade }] · rings: [{ id, x, y, z, r, tone, wide, dash, fade }] · ports: [{ x, y, z, r }] */
  draw(v, w, h, set) {
    this.last = [v, w, h, set]; if (!w || !h) return
    const { k, tilt, cx, cy, dist, oy, ox = 0 } = v, cam = this.cam, S = Math.sin(tilt), C = Math.cos(tilt), px = 1 / k, half = w / k / 2 + 14
    cam.aspect = w / h; cam.near = dist * 0.45; cam.far = dist * 2.4; cam.position.set(cx, dist * C, cy + dist * S); cam.up.set(0, S, -C); cam.lookAt(cx, 0, cy); cam.setViewOffset(w, h, -ox, -oy, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    const s = this.sun, q = s.shadow.camera; s.target.position.set(cx, 0, cy); s.position.copy(SUN).multiplyScalar(half * 2).add(s.target.position); q.left = -half; q.right = half; q.top = half * 0.72; q.bottom = -half * 0.72; q.near = half * 0.6; q.far = half * 3.6; q.updateProjectionMatrix(); s.shadow.normalBias = 0.6 * px
    this.roads(set.ways, px); this.circles(set.rings, px); this.dots(this.ports, set.ports.map((p) => [p.x, p.z + 0.02, p.y, 1, 1, 1, 1, p.r * 2])); this.fleet(set.cars, px)
    this.show()
  }
  fleet(cars, px) {
    const live = new Set()
    for (const m of cars) { live.add(m.id); const o = this.now.get(m.id) ?? { s: 1 }; this.now.set(m.id, Object.assign(o, m, { goal: m.on ? 1.18 : 1, size: m.px * px })) }
    for (const id of this.now.keys()) if (!live.has(id)) this.now.delete(id)
  }
  /** Türe göre tek çizim; yakın bakışta tam model, dünyada hafifi */
  put() {
    const by = new Map(), full = !this.phone && this.zone !== "dunya"; for (const m of this.now.values()) { const k = `${m.mode}|${full ? "" : "-"}|${m.ghost ? "g" : ""}`; by.set(k, [...(by.get(k) ?? []), m]) }
    for (const [k, o] of this.cars) if (!by.has(k)) o.visible = false
    const M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), S = new Vector3()
    for (const [k, list] of by) {
      let o = this.cars.get(k); const [mode, lite, ghost] = k.split("|")
      if (!o) { const base = geoOf(mode, Boolean(lite)), g = new BufferGeometry(); for (const [n, a] of Object.entries(base.attributes)) g.setAttribute(n, a); g.boundingSphere = base.boundingSphere; for (const n of ["iA", "iB"]) g.setAttribute(n, new InstancedBufferAttribute(new Float32Array(MAX * 3), 3)); o = new InstancedMesh(g, ghost ? this.ghost : this.coat, MAX); o.frustumCulled = false; o.castShadow = !ghost; o.receiveShadow = !ghost; o.renderOrder = 5; this.scene.add(o); this.cars.set(k, o) }
      o.visible = true; o.count = Math.min(MAX, list.length); const A = o.geometry.attributes.iA, B = o.geometry.attributes.iB
      list.slice(0, MAX).forEach((m, i) => { o.setMatrixAt(i, M.compose(P.set(m.x, m.z + 0.02, m.y), Q.setFromAxisAngle(Y, -m.turn * RAD), S.setScalar(m.size * m.s))); A.setXYZ(i, ...tone(COATS[mode][m.coat])); B.setXYZ(i, ...tone(m.load)) })
      o.instanceMatrix.needsUpdate = A.needsUpdate = B.needsUpdate = true
    }
  }
  show() {
    cancelAnimationFrame(this.raf); if (this.off) return
    let more = false; for (const o of this.now.values()) { const d = o.goal - o.s; if (Math.abs(d) > 0.004) { o.s += d * 0.26; more = true } else o.s = o.goal }
    this.put(); this.gl.shadowMap.needsUpdate = true; this.gl.render(this.scene, this.cam); if (more) this.raf = requestAnimationFrame(() => this.show())
  }
  line(key, pts, { tone: c, wide, fade = 1, dash, order = 3 }) {
    let o = this.lines.get(key)
    if (!o) { const m = new LineMaterial({ transparent: true, depthWrite: false, toneMapped: false }); m.onBeforeCompile = (h) => { h.vertexShader = h.vertexShader.replace(/#include <fog_vertex>/, "#include <fog_vertex>\n gl_Position.z -= .018 * gl_Position.w;") }; o = new Line2(new LineGeometry(), m); o.frustumCulled = false; this.scene.add(o); this.lines.set(key, o) }
    const mark = pts.reduce((a, p, i) => a + p[0] * (i % 7 + 1) + p[1] * 3 + p[2] * (i % 5 + 2), pts.length)
    if (o.mark !== mark) { o.geometry.dispose(); o.geometry = new LineGeometry().setPositions(pts.flat()); o.computeLineDistances(); o.mark = mark }
    const m = o.material; m.color.set(c); m.linewidth = wide; m.opacity = fade; o.renderOrder = order; if (Boolean(dash) !== m.dashed) { m.dashed = Boolean(dash); m.needsUpdate = true } if (dash) { m.dashSize = dash[0]; m.gapSize = dash[1] }
    o.keep = true; o.visible = true
  }
  /** Gidilen yol düz çizgi (altında yumuşak bir karaltı), kalan yol noktalar */
  roads(ways, px) {
    for (const o of this.lines.values()) o.keep = false
    const dots = []
    for (const m of ways) {
      if (m.done?.length > 1) { if (!m.thin) this.line(`${m.id}_`, m.done, { tone: "#08263c", wide: m.wide + 2.6, fade: 0.14 * m.fade, order: 2 }); this.line(`${m.id}+`, m.done, { ...m, order: m.top ? 3.5 : 3 }) }
      if (!(m.left?.length > 1)) continue
      const c = raw(m.tone), gap = (m.wide * 2.5 + 1) * px; let rest = gap * 0.6
      for (let i = 1; i < m.left.length; i++) { const a = m.left[i - 1], b = m.left[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]); while (rest < L) { const f = rest / L; dots.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, ...c, m.fade, m.wide + 1.1]); rest += gap } rest -= L }
    }
    this.dots(this.trail, dots)
  }
  dots(o, list) {
    const P = new Float32Array(list.length * 3), C = new Float32Array(list.length * 4), B = new Float32Array(list.length); list.forEach((d, i) => { P.set(d.slice(0, 3), i * 3); C.set(d.slice(3, 7), i * 4); B[i] = d[7] })
    o.geometry.dispose(); const g = (o.geometry = new BufferGeometry()); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("tone", new Float32BufferAttribute(C, 4)); g.setAttribute("big", new Float32BufferAttribute(B, 1)); o.visible = list.length > 0
  }
  circles(rings, px) {
    for (const r of rings) this.line(`o${r.id}`, CIRCLE.map(([a, b]) => [r.x + a * r.r * px, r.z, r.y + b * r.r * px]), { tone: r.tone, wide: r.wide, fade: r.fade, dash: r.dash && [5 * px, 4 * px], order: 4 })
    for (const [k, o] of this.lines) if (!o.keep) { o.visible = false; if (this.lines.size > 260) { this.scene.remove(o); o.geometry.dispose(); o.material.dispose(); this.lines.delete(k) } }
  }
  close() {
    this.gone = true; cancelAnimationFrame(this.raf)
    for (const p of this.plates.values()) { p.o.geometry.dispose(); p.o.material.map?.dispose(); p.o.material.dispose() } for (const o of this.lines.values()) { o.geometry.dispose(); o.material.dispose() } for (const o of this.cars.values()) { o.geometry.dispose(); o.dispose() }
  }
}
const TONES = new Map(), CIRCLE = Array.from({ length: 65 }, (_, i) => [Math.cos((i / 64) * 6.2832), Math.sin((i / 64) * 6.2832)])
/** "#rrggbb" → doğrusal [r, g, b]. Noktalar ekrana dönüşümsüz yazılır: onlara raw() */
const raw = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
function tone(c) { if (!TONES.has(c)) TONES.set(c, new Color(c).toArray()); return TONES.get(c) }
