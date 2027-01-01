// Hatların 3D çizimi: parlak borular, beyaz duraklar, gerçek taşıtlar, yumuşak gölge. Yalnız bir şey değişirken çizer; durunca durur.
// Harita ile tek hat arası tek harekettir: aynı örnekler bir yerden öbürüne yürür, ötekiler incelip çekilir.
import { BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, NeutralToneMapping, OrthographicCamera, PCFShadowMap, PlaneGeometry, Quaternion, Scene, ShadowMaterial, Shape, Vector3, WebGLRenderer } from "three"
import { COATS, geoOf, paintAll, studio } from "../map/models.js"
import { LANES, pathsOf } from "./lanes.js"
import { COS, R, SIN } from "./board.js"

const SIDES = 14, MAX = 64, MOVE = 760, GROW = 1150, Y = new Vector3(0, 1, 0), M = new Matrix4(), P = new Vector3(), Q = new Quaternion(), S = new Vector3()
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, glide = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), out = (t) => 1 - (1 - t) ** 3, mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t))

/** Köşesi yuvarlak, kenarı pahlı levha: merkez durak */
function slab(w, d, r, h) {
  const q = new Shape(), x = w / 2, y = d / 2; q.moveTo(-x + r, -y); q.lineTo(x - r, -y); q.absarc(x - r, -y + r, r, -Math.PI / 2, 0); q.lineTo(x, y - r); q.absarc(x - r, y - r, r, 0, Math.PI / 2); q.lineTo(-x + r, y); q.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); q.lineTo(-x, -y + r); q.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI)
  return new ExtrudeGeometry(q, { depth: h - 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelOffset: -0.04, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -h / 2 + 0.04).rotateX(-Math.PI / 2)
}
/** Tek kolun borusu. shape(m, r, tall): m = 0 harita, 1 düz hat; r: kalınlık payı */
class Tube {
  constructor(lane, k, paint) {
    this.lane = lane; this.k = k; const t = pathsOf(lane).map[k], n = t.p.length, I = []
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * (SIDES + 1) + j, b = a + SIDES + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
    const g = (this.geo = new BufferGeometry()); g.setAttribute("position", new BufferAttribute(new Float32Array(n * (SIDES + 1) * 3), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(n * (SIDES + 1) * 3), 3)); g.setIndex(I)
    this.n = n; this.hub = (t.stops.find((s) => s.id === "ev") ?? t.stops[0]).i; this.mesh = new Mesh(g, paint); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false
  }
  shape(m, r, tall) {
    const A = pathsOf(this.lane).map[this.k].p, B = pathsOf(this.lane, tall).line[this.k].p, pos = this.geo.attributes.position, nor = this.geo.attributes.normal, n = this.n, p = A.map(([x, z], i) => [mix(x, B[i][0], m), mix(z, B[i][1], m)]); let o = 0
    for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sx = -(b[1] - a[1]) / d, sz = (b[0] - a[0]) / d; for (let j = 0; j <= SIDES; j++, o++) { const u = (j / SIDES) * 2 * Math.PI, c = Math.cos(u), s = Math.sin(u); nor.setXYZ(o, sx * c, s, sz * c); pos.setXYZ(o, p[i][0] + sx * c * R * r, R + 0.02 + s * R * r, p[i][1] + sz * c * R * r) } }
    pos.needsUpdate = nor.needsUpdate = true; this.mesh.visible = r > 0.02
  }
  grow(t) { const a = Math.floor(this.hub * (1 - t)), b = Math.ceil(this.hub + (this.n - 1 - this.hub) * t); this.geo.setDrawRange(a * SIDES * 6, Math.max(0, b - a) * SIDES * 6) }
}

export class LaneStage {
  constructor(canvas, { phone, onRest }) {
    const gl = (this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" })); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.debug.checkShaderErrors = import.meta.env.DEV; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.toneMapping = NeutralToneMapping
    this.phone = phone; this.onRest = onRest; this.scene = new Scene(); this.scene.environment = this.env = studio(gl); this.scene.environmentIntensity = 0.74; this.cam = new OrthographicCamera(-1, 1, 1, -1, 1, 140)
    const sun = (this.sun = new DirectionalLight("#fff4e4", 2.5)); sun.position.set(-9, 19, 7); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 15, bottom: -15, near: 1, far: 60 }); sun.shadow.radius = 5; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.015; this.scene.add(sun)
    this.floor = new Mesh(new PlaneGeometry(120, 90).rotateX(-Math.PI / 2), new ShadowMaterial({ color: "#20405c", opacity: 0.17 })); this.floor.receiveShadow = true; this.scene.add(this.floor)
    this.paints = new Map(LANES.map((l) => [l.id, new MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.16 })]))
    this.tubes = LANES.flatMap((l) => l.tracks.map((_, k) => new Tube(l, k, this.paints.get(l.id)))); this.scene.add(...this.tubes.map((t) => t.mesh))
    const white = (this.white = new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.32, clearcoat: 0.8 })), dark = new MeshPhysicalMaterial({ color: "#1c2a38", roughness: 0.4 }), hot = new MeshPhysicalMaterial({ color: "#ff4130", emissive: "#ff2a18", emissiveIntensity: 0.35, roughness: 0.35 })
    const many = (g, m) => { const o = new InstancedMesh(g, m, MAX); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.scene.add(o); return o }
    this.puck = many(new CylinderGeometry(0.225, 0.24, 0.13, 40), white); this.dot = many(new CylinderGeometry(0.1, 0.1, 0.02, 28), dark); this.hotdot = many(new CylinderGeometry(0.155, 0.155, 0.05, 32), hot); this.extra = [dark, hot]
    this.hub = new Mesh(slab(1.84, 2.74, 0.46, 0.2), white); this.hub.castShadow = this.hub.receiveShadow = true; this.scene.add(this.hub)
    this.coat = paintAll(); this.fleets = new Map(); this.cars = new Map(); this.thick = new Map(LANES.map((l) => [l.id, 1])); this.pale = new Map(LANES.map((l) => [l.id, 0])); this.m = 0; this.born = null
  }
  theme(dark) { this.dark = dark; this.ground = new Color(dark ? "#1b2027" : "#e6ebf0"); this.sun.intensity = dark ? 1.9 : 2.5; this.scene.environmentIntensity = dark ? 0.62 : 0.74; this.floor.material.opacity = dark ? 0.42 : 0.17; this.floor.material.color.set(dark ? "#000000" : "#20405c"); this.white.color.set(dark ? "#e9eef3" : "#ffffff"); this.kick() }
  /** board: board.js › boardOf · tone(s) → { coat, load } */
  set(board, tone) {
    const first = !this.board, was = this.view; this.board = board; const { view: v, one, tall } = board
    if (!was || was.w !== v.w || was.h !== v.h) { this.gl.setSize(v.w, v.h) }
    this.from = { view: was && was.w === v.w ? was : v, m: this.m, thick: new Map(this.thick), pale: new Map(this.pale), cars: new Map([...this.cars].map(([id, c]) => [id, { ...c.now }])), stops: this.stopsNow ?? null, hub: this.hubNow }
    this.to = { m: one ? 1 : 0 }; if (one) { this.last = one.id; this.tall = tall }
    const want = new Map(board.cars.map((c) => [c.id, c]))
    for (const [id, c] of want) if (!this.cars.has(id)) this.cars.set(id, { mode: c.s.mode, ...tone(c.s), now: { x: c.x, z: c.z, y: c.y, turn: c.turn, long: 0 } })
    this.want = want; for (const c of want.values()) Object.assign(this.cars.get(c.id), tone(c.s))
    const jump = first || calm() || (was && was.w !== v.w); this.start = jump ? -1e9 : performance.now(); if (first && !calm()) this.born = performance.now()
    this.kick()
  }
  /** Üstüne gelinen hat öne çıkar, ötekiler solar */
  light(id) { if (this.lit === id) return; this.lit = id; this.kick() }
  kick() { if (!this.raf && !this.gone && this.board) this.raf = requestAnimationFrame((t) => this.step(t)) }
  step(t) {
    this.raf = 0; if (this.gone) return
    const b = this.board, f = this.from, e = clamp((t - this.start) / MOVE), g = glide(e), grow = this.born == null ? 1 : clamp((t - this.born) / GROW); let more = e < 1 || grow < 1
    this.m = mix(f.m, this.to.m, g); const v = (this.view = Object.fromEntries(Object.entries(b.view).map(([k, x]) => [k, mix(f.view[k], x, g)])))
    for (const l of LANES) {
      const has = b.one ? l === b.one : true, wide = b.one ? 1.45 : 1, near = this.lit && !b.one, r = has ? (near && this.lit === l.id ? 1.3 : 1) * wide : 0, p = !b.one && !b.has.has(l.id) ? 0.82 : near && this.lit !== l.id ? 0.72 : 0
      for (const [map, to] of [[this.thick, r], [this.pale, p]]) { const now = map.get(l.id), d = to - now; if (Math.abs(d) < 0.004 || calm()) map.set(l.id, to); else { map.set(l.id, now + d * 0.2); more = true } }
      this.paints.get(l.id).color.set(l.color[this.dark ? 1 : 0]).lerp(this.ground, this.pale.get(l.id))
    }
    for (const x of this.tubes) { const mine = x.lane.id === this.last; x.shape(mine ? this.m : 0, this.thick.get(x.lane.id), this.tall); x.grow(out(grow)) }
    this.stops(g, out(clamp(grow * 1.5 - 0.5))); this.drive(g, out(clamp(grow * 2 - 1)))
    const W = v.w / v.k / 2, H = v.h / v.k / 2, up = v.dy / v.k; Object.assign(this.cam, { left: -W, right: W, top: H + up, bottom: -H + up }); this.cam.position.set(v.cx, 50 * SIN, v.cz + 50 * COS); this.cam.up.set(0, 1, 0); this.cam.lookAt(v.cx, 0, v.cz); this.cam.updateProjectionMatrix()
    this.sun.position.set(v.cx * this.m - 9, 19, v.cz * this.m + 7); this.sun.target.position.set(v.cx * this.m, 0, v.cz * this.m); this.sun.target.updateMatrixWorld()
    this.gl.render(this.scene, this.cam)
    if (grow >= 1) this.born = null
    if (more) this.kick(); else if (!this.rested || this.rested !== b) { this.rested = b; this.onRest?.() }
  }
  stops(g, show) {
    const b = this.board, old = this.from.stops, now = new Map(); let n = 0, d = 0, h = 0
    const keys = new Set([...b.stops.map((s) => s.key), ...(old?.keys() ?? [])]), to = new Map(b.stops.map((s) => [s.key, s]))
    for (const key of keys) {
      const a = old?.get(key), c = to.get(key), T = c ?? { ...a, r: 0 }, r1 = c ? (c.id === "ev" && !b.one ? 0 : (c.hot ? 1.35 : 1) * (b.one ? 1.3 : 1)) : 0, F = a ?? { x: T.x, z: T.z, r: old ? 0 : r1 }, x = mix(F.x, T.x, g), z = mix(F.z, T.z, g), r = mix(F.r, r1, g) * show, hot = c ? c.hot : a.hot
      now.set(key, { x, z, r: mix(F.r, r1, g), hot }); if (r < 0.02 || n >= MAX) continue
      const pale = b.one ? 0 : this.pale.get(key.split(":")[0]), s = r * (1 - pale * 0.35)
      this.puck.setMatrixAt(n++, M.compose(P.set(x, 0.3, z), Q.identity(), S.set(s, 1, s))); if (hot) this.hotdot.setMatrixAt(h++, M.compose(P.set(x, 0.38, z), Q.identity(), S.set(s, 1, s))); else this.dot.setMatrixAt(d++, M.compose(P.set(x, 0.37, z), Q.identity(), S.set(s, 1, s)))
    }
    this.stopsNow = now; for (const [o, c] of [[this.puck, n], [this.dot, d], [this.hotdot, h]]) { o.count = c; o.visible = c > 0; o.instanceMatrix.needsUpdate = true }
    const k = mix(this.from.hub ?? 1, b.one ? 0 : 1, g); this.hubNow = k; this.hub.visible = k * show > 0.02; this.hub.position.set(0.36, 0.3, -0.24); this.hub.scale.set(k * show || 1e-4, 1, k * show || 1e-4)
  }
  drive(g, show) {
    const by = new Map()
    for (const [id, c] of this.cars) {
      const w = this.want.get(id), f = this.from.cars.get(id) ?? { ...w, long: 0 }, T = w ?? { ...f, long: 0 }; let d = T.turn - f.turn; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI
      c.now = { x: mix(f.x, T.x, g), z: mix(f.z, T.z, g), y: mix(f.y, T.y, g), turn: f.turn + d * g, long: mix(f.long, T.long, g) }
      if (!w && g >= 1) { this.cars.delete(id); continue }
      const pale = this.board.one || !w ? 0 : this.pale.get(w.lane.id); if (c.now.long > 0.01) (by.get(c.mode) ?? by.set(c.mode, []).get(c.mode)).push([c, c.now.long * show * (1 - pale * 0.5)])
    }
    for (const o of this.fleets.values()) o.visible = false
    for (const [mode, list] of by) {
      const o = this.fleet(mode), A = o.geometry.attributes.iA, B = o.geometry.attributes.iB; o.visible = true; o.count = Math.min(MAX, list.length)
      list.slice(0, MAX).forEach(([c, s], i) => { o.setMatrixAt(i, M.compose(P.set(c.now.x, c.now.y, c.now.z), Q.setFromAxisAngle(Y, -c.now.turn), S.setScalar(s || 1e-4))); A.setXYZ(i, ...new Color(COATS[mode][c.coat]).toArray()); B.setXYZ(i, ...new Color(c.load).toArray()) }); o.instanceMatrix.needsUpdate = A.needsUpdate = B.needsUpdate = true
    }
  }
  fleet(mode) {
    let o = this.fleets.get(mode); if (o) return o
    const base = geoOf(mode, this.phone), g = new BufferGeometry(); for (const [n, a] of Object.entries(base.attributes)) g.setAttribute(n, a); for (const n of ["iA", "iB"]) g.setAttribute(n, new InstancedBufferAttribute(new Float32Array(MAX * 3), 3))
    o = new InstancedMesh(g, this.coat, MAX); o.frustumCulled = false; o.castShadow = o.receiveShadow = true; this.scene.add(o); this.fleets.set(mode, o); return o
  }
  close() {
    this.gone = true; cancelAnimationFrame(this.raf); for (const t of this.tubes) t.geo.dispose(); for (const p of this.paints.values()) p.dispose(); for (const o of [this.puck, this.dot, this.hotdot, ...this.fleets.values()]) { o.geometry.dispose(); o.dispose() }
    this.hub.geometry.dispose(); this.white.dispose(); this.extra.forEach((m) => m.dispose()); this.floor.geometry.dispose(); this.floor.material.dispose(); this.coat.dispose(); this.env.dispose(); const gl = this.gl; gl.dispose(); setTimeout(() => gl.domElement.isConnected || gl.forceContextLoss(), 0)
  }
}
