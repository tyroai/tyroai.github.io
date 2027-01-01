// 3B sahne: geniş bir deniz levhası, üstünde kalın kara parçaları ve küçük taşıt modelleri. İki geçiş: önce levha, kara ve yollar,
// sonra (derinlik silinip) limanlar ve taşıtlar; taşıt hiçbir dağın ya da kıyının arkasında kaybolmaz. Gölge: gövdenin yere izdüşümü, düz ton.
// Etiket ve tıklama burada değil: SeaMap aynı kamerayla (look.js) yerlerini kendi hesaplar. Yalnız bir şey değişince çizilir.
import { AlwaysStencilFunc, BufferGeometry, CylinderGeometry, DoubleSide, EqualStencilFunc, Float32BufferAttribute, KeepStencilOp, LineSegments, Matrix4, Mesh, MeshBasicMaterial, NotEqualStencilFunc, PerspectiveCamera, PlaneGeometry, ReplaceStencilOp, Scene, ShaderMaterial, LineBasicMaterial, Vector3, WebGLRenderer } from "three"
import { Line2 } from "three/examples/jsm/lines/Line2.js"
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js"
import { BOARD, FOV } from "./look.js"
import { coastLines, landBody, peaks } from "./land3d.js"
import { LONG, modelOf } from "./models.js"

const RAD = Math.PI / 180, SUN = new Vector3(-0.5, 1, -0.34).normalize(), CAST = [0.5, 0.34] // güneş sol arkadan; gölge birim yükseklik başına (x, z) kayar
const rgb = (c) => new Vector3(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255))
// Düz aydınlatma: yukarı bakan yüz rengin kendisi, yanlar koyulaşır. Renkler ekranda verildiği gibi çıkar (renk uzayı dönüşümü yok).
const VERT = "attribute vec3 color; varying vec3 vC; varying float vL; uniform vec3 sun; uniform float amb; void main(){ vC=color; vec3 n=normalize(mat3(modelMatrix)*normal); vL=clamp(amb+(1.-amb)*max(dot(n,sun),0.)/sun.y,0.,1.08); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }"
const lit = (amb, frag, uniforms = {}) => new ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { sun: { value: SUN }, amb: { value: amb }, ...uniforms } })
const PLAIN = "varying vec3 vC; varying float vL; void main(){ gl_FragColor=vec4(vC*vL,1.); }"
const TINTED = "varying vec3 vC; varying float vL; uniform vec3 top; uniform vec3 wall; uniform vec3 snow; void main(){ gl_FragColor=vec4((top*vC.r+wall*vC.g+snow*vC.b)*vL,1.); }"
const on = (m, ref = 1) => Object.assign(m, { stencilWrite: true, stencilRef: ref, stencilFunc: EqualStencilFunc, stencilZPass: KeepStencilOp }) // yalnız levhanın üstünde

export class SeaScene {
  constructor(canvas) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true }); this.gl.autoClear = false; this.gl.setPixelRatio(Math.min(2, devicePixelRatio || 1))
    this.cam = new PerspectiveCamera(FOV / RAD, 1, 1, 1000); this.ground = new Scene(); this.fleet = new Scene(); this.cars = new Map(); this.ways = new Map(); this.ports = new Map(); this.size = [0, 0]
    const [x0, y0, x1, y1] = BOARD, W = x1 - x0, D = y1 - y0, g = this.ground, add = (o, order) => { o.renderOrder = order; o.frustumCulled = false; g.add(o); return o }
    this.sea = add(new Mesh(new PlaneGeometry(W, D).rotateX(-Math.PI / 2), Object.assign(new MeshBasicMaterial(), { stencilWrite: true, stencilRef: 1, stencilFunc: AlwaysStencilFunc, stencilZPass: ReplaceStencilOp })), 1); this.sea.position.set((x0 + x1) / 2, 0, (y0 + y1) / 2)
    const grid = []; for (let x = -260; x <= 280; x += 20) grid.push(x, 0, y0, x, 0, y1); for (let y = -120; y <= 120; y += 20) grid.push(x0, 0, y, x1, 0, y)
    const gg = new BufferGeometry(); gg.setAttribute("position", new Float32BufferAttribute(grid, 3)); this.grid = add(new LineSegments(gg, on(new LineBasicMaterial({ depthTest: false }))), 2)
    const shore = new LineSegmentsGeometry().setPositions(coastLines(0)); this.shoal = [0, 1, 2].map((i) => add(new LineSegments2(shore, on(new LineMaterial({ depthTest: false }))), 3 + i))
    const body = landBody(); this.hills = [peaks(), peaks(true)]
    this.shade = add(new Mesh(body, on(new MeshBasicMaterial({ depthTest: false, side: DoubleSide }))), 6)
    this.tone = lit(0.86, TINTED, { top: { value: new Vector3() }, wall: { value: new Vector3() }, snow: { value: new Vector3() } })
    this.land = add(new Mesh(body, this.tone), 7); this.land.material.side = DoubleSide
    this.edge = add(new LineSegments2(new LineSegmentsGeometry().setPositions(coastLines(1)), new LineMaterial({ linewidth: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), 8)
    this.hill = add(new Mesh(this.hills[0], lit(0.72, TINTED)), 9); this.hill.material.uniforms = { ...this.tone.uniforms, amb: { value: 0.8 } }
    // Taşıtların gölgesi: üst üste binince koyulaşmasın diye her nokta bir kez boyanır
    this.dark = new MeshBasicMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilFunc: NotEqualStencilFunc, stencilZPass: ReplaceStencilOp })
    this.paint = lit(0.6, PLAIN); this.pin = new CylinderGeometry(1, 1, 1, 20); this.pinRim = new MeshBasicMaterial(); this.pinTop = new MeshBasicMaterial()
  }
  /** c: renkler (#rrggbb), dark: koyu tema */
  theme(c, dark) {
    this.c = c; this.isDark = dark
    const u = this.tone.uniforms
    u.top.value = rgb(c.land); u.wall.value = rgb(c.cliff); u.snow.value = rgb(c.snow); this.sea.material.color.set(c.deep)
    this.grid.material.color.set(c.grid); this.edge.material.color.set(c.coast); this.shade.material.color.set(c.shade)
    this.shoal.forEach((l, i) => l.material.color.set([c.s1, c.s2, c.s3][i]))
    this.dark.color.set("#06121f"); this.dark.opacity = dark ? 0.5 : 0.2
    this.pinRim.color.set(c.body); this.pinTop.color.set(c.paper)
    this.tones = { body: c.body, deck: c.deck, mark: c.mark, paper: c.paper, keel: c.keel }
    for (const o of this.cars.values()) this.drop(o); this.cars.clear()
  }
  drop(o) { this.fleet.remove(o.body, o.cast) }
  /** v: look.js'in eğik bakışı · cars: [{ id, mode, load, ghost, x, y, z, base, turn, px }] · ways: [{ id, done, left, tone, wide, fade }] · rings: [{ x, y, z, r, tone, wide }] · ports: [{ id, x, y, z, r }] */
  draw(v, w, h, { cars, ways, rings, ports }) {
    if (!w || !h) return
    if (this.size[0] !== w || this.size[1] !== h) { this.gl.setSize(w, h, false); this.size = [w, h] }
    const { k, tilt, cx, cy, dist, oy } = v, cam = this.cam, S = Math.sin(tilt), C = Math.cos(tilt), px = 1 / k
    cam.aspect = w / h; cam.near = dist * 0.2; cam.far = dist * 3; cam.position.set(cx, dist * C, cy + dist * S); cam.up.set(0, S, -C); cam.lookAt(cx, 0, cy); cam.setViewOffset(w, h, 0, -oy, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    const high = (this.high = 7 * px), z = Math.sqrt(k / 3.6)
    for (const l of [this.land, this.hill, this.edge]) l.scale.y = high; const fine = k > 9; this.hill.geometry = this.hills[+fine]; this.hill.scale.y = (fine ? 1.15 : 1.5); this.hill.position.y = high
    this.shade.scale.y = 1e-4; this.shade.position.set(CAST[0] * high, 0, CAST[1] * high)
    ;[22, 13, 6].forEach((n, i) => { this.shoal[i].material.linewidth = n * z })
    this.roads(ways, px); this.circles(rings, px); this.pins(ports, px)
    const seen = new Set()
    for (const m of cars) {
      seen.add(m.id)
      const g = modelOf(m.mode, m.load, this.tones, m.ghost); let o = this.cars.get(m.id)
      if (!o) { o = { body: new Mesh(g, this.paint), cast: new Mesh(g, this.dark), now: 1 }; o.cast.matrixAutoUpdate = false; o.cast.renderOrder = 2; o.body.renderOrder = 3; this.fleet.add(o.body, o.cast); this.cars.set(m.id, o) }
      o.body.geometry = o.cast.geometry = g; o.goal = m.on ? 1.22 : 1; o.px = (m.px * LONG[m.mode] * px) / 10
      o.body.position.set(m.x, m.z, m.y); o.body.rotation.y = -m.turn * RAD; o.floor = m.base
    }
    for (const [id, o] of this.cars) if (!seen.has(id)) { this.drop(o); this.cars.delete(id) }
    this.show()
  }
  show() {
    cancelAnimationFrame(this.raf)
    let more = false
    for (const o of this.cars.values()) {
      const d = o.goal - o.now; if (Math.abs(d) > 0.004) { o.now += d * 0.28; more = true } else o.now = o.goal
      o.body.scale.setScalar(o.px * o.now); o.body.updateMatrix()
      // Yere izdüşüm: yükseklik güneşin ters yönüne yatar
      const q = o.floor + 0.02 * o.px; o.cast.matrix.copy(FLAT.set(1, CAST[0], 0, -CAST[0] * q, 0, 0, 0, q, 0, CAST[1], 1, -CAST[1] * q, 0, 0, 0, 1)).multiply(o.body.matrix); o.cast.matrixWorldNeedsUpdate = true
    }
    const gl = this.gl; gl.clear(); gl.render(this.ground, this.cam); gl.clearDepth(); gl.render(this.fleet, this.cam)
    if (more) this.raf = requestAnimationFrame(() => this.show())
  }
  line(key, pts, set) {
    let o = this.ways.get(key)
    if (!o) { o = new Line2(new LineGeometry(), on(new LineMaterial({ transparent: true, depthTest: false }))); o.renderOrder = 20; o.frustumCulled = false; this.ground.add(o); this.ways.set(key, o) }
    const mark = pts.length + pts.flat().reduce((a, n, i) => a + n * (i % 7 + 1), 0)
    if (o.mark !== mark) { o.geometry.dispose(); o.geometry = new LineGeometry().setPositions(pts.flat()); o.computeLineDistances(); o.mark = mark }
    const m = o.material; m.color.set(set.tone); m.linewidth = set.wide; m.opacity = set.fade ?? 1
    if (Boolean(set.dash) !== m.dashed) { m.dashed = Boolean(set.dash); m.needsUpdate = true }
    if (set.dash) { m.dashSize = set.dash[0]; m.gapSize = set.dash[1] }
    o.keep = true; o.visible = true
  }
  roads(ways, px) {
    for (const o of this.ways.values()) o.keep = false
    for (const m of ways) { if (m.done?.length > 1) this.line(`${m.id}+`, m.done, { ...m, wide: m.wide }); if (m.left?.length > 1) this.line(`${m.id}-`, m.left, { ...m, wide: m.wide * 0.86, dash: [2.6 * px, 4.6 * px] }) }
  }
  circles(rings, px) {
    for (const r of rings) this.line(`o${r.id}`, CIRCLE.map(([a, b]) => [r.x + a * r.r * px, r.z, r.y + b * r.r * px]), { tone: r.tone, wide: r.wide, fade: r.fade, dash: r.dash && [4 * px, 3.4 * px] })
    for (const [k, o] of this.ways) if (!o.keep) { o.visible = false; if (this.ways.size > 240) { this.ground.remove(o); o.geometry.dispose(); o.material.dispose(); this.ways.delete(k) } }
  }
  pins(ports, px) {
    const seen = new Set()
    for (const p of ports) {
      seen.add(p.id); let o = this.ports.get(p.id)
      if (!o) { o = [new Mesh(this.pin, this.pinRim), new Mesh(this.pin, this.pinTop)]; o.forEach((m, i) => { m.renderOrder = i; this.fleet.add(m) }); this.ports.set(p.id, o) }
      o[0].scale.set(p.r * px, 1.6 * px, p.r * px); o[0].position.set(p.x, p.z + 0.8 * px, p.y); o[1].scale.set((p.r - 1.3) * px, 0.5 * px, (p.r - 1.3) * px); o[1].position.set(p.x, p.z + 1.7 * px, p.y)
    }
    for (const [id, o] of this.ports) if (!seen.has(id)) { this.fleet.remove(...o); this.ports.delete(id) }
  }
  close() {
    cancelAnimationFrame(this.raf); const gl = this.gl; gl.dispose(); setTimeout(() => gl.domElement.isConnected || gl.forceContextLoss(), 0)
  }
}
const FLAT = new Matrix4(), CIRCLE = Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * 6.2832), Math.sin((i / 40) * 6.2832)])
