// Olay yeri: dünyada basılan sevkiyatın beklediği yer, yakından. Dekor places.js'te; burada ışık, su, kamera, halka, önerilen yol ve kararın canlandırması.
// Yalnız açıkken ve ekrandayken işler. Etiketlerin ekrandaki yeri her karede `onMove`a verilir.
import { BackSide, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Fog, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, RepeatWrapping, Scene, ShaderMaterial, SphereGeometry, TextureLoader, Vector2, Vector3 } from "three"
import { COATS, geoOf, paintAll } from "./models.js"
import { placeOf } from "./places.js"
import su from "./yer/su.webp"

const RAD = Math.PI / 180, SUN = new Vector3(-0.62, 0.56, -0.2).normalize(), calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches, ease = (t) => 1 - (1 - t) ** 3, glide = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.min(1, Math.max(0, t))
const SKY = `varying vec3 p; uniform vec3 d; uniform float night; void main(){ vec3 n=normalize(p); float y=n.y; vec3 c=mix(vec3(.93,.95,.95),vec3(.36,.60,.86),pow(clamp(y,0.,1.),.55)); c=mix(c,vec3(.45,.58,.64),smoothstep(0.,-.2,y)); float g=max(0.,dot(n,d)); c+=vec3(1.,.82,.58)*(pow(g,7.)*.5+pow(g,300.)*16.); vec3 k=mix(vec3(.10,.17,.27),vec3(.02,.05,.11),clamp(y*1.6,0.,1.)); k+=vec3(.5,.62,.8)*(pow(g,9.)*.22+pow(g,300.)*5.); gl_FragColor=vec4(mix(c,k,night),1.); }`
function sky(gl, night) { const s = new Scene(), m = new ShaderMaterial({ side: BackSide, uniforms: { d: { value: SUN }, night: { value: night } }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: SKY }); s.add(new Mesh(new SphereGeometry(50, 32, 24), m)); const p = new PMREMGenerator(gl), t = p.fromScene(s, 0.01).texture; p.dispose(); return t }

/** Eşit kalınlıkta elips halka */
function hoop(a, b, w = 0.07, n = 160) { const P = [], I = []; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t), l = Math.hypot(b * c, a * s), nx = (b * c) / l, nz = (a * s) / l; P.push(a * c - nx * w * 0.5, 0, b * s - nz * w * 0.5, a * c + nx * w * 0.5, 0, b * s + nz * w * 0.5); if (i < n) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) } } const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setIndex(I); return g }
/** Yol boyunca akan oklar: tek örgü, t yolun payı */
function arrows(curve, size = 0.21) { const n = Math.max(3, Math.round(curve.getLength() / (size * 1.9))), P = [], A = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), p = curve.getPointAt(t), d = curve.getTangentAt(t), x = [d.x, d.z], y = [-d.z, d.x]; for (const [f, s] of [[1, 0], [-0.55, 0.72], [-0.2, 0], [1, 0], [-0.2, 0], [-0.55, -0.72]]) { P.push(p.x + (x[0] * f + y[0] * s) * size, p.y, p.z + (x[1] * f + y[1] * s) * size); A.push(t) } } const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(P, 3)); g.setAttribute("t", new Float32BufferAttribute(A, 1)); return g }

export class Place {
  constructor(gl, { phone }) {
    this.gl = gl; this.phone = phone; this.scene = new Scene(); this.cam = new PerspectiveCamera(25, 1, 0.5, 260); this.skies = []; this.cars = []; this.look = new Vector2(); this.aim = new Vector2(); this.time = 0
    const sun = (this.sun = new DirectionalLight("#ffe9c9", 3.3)); sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -19, right: 21, top: 16, bottom: -13, near: 1, far: 80 }); sun.shadow.radius = 3.2; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; sun.position.copy(SUN).multiplyScalar(34); this.scene.add(sun)
    this.lamps = [new PointLight("#ffd9a0", 0, 16, 1.6), new PointLight("#ffd9a0", 0, 20, 1.6)]; this.scene.add(...this.lamps)
    this.paint = paintAll(); this.flow = { value: 0 }; this.night = { value: 0 }
    const t = new TextureLoader().load(su, () => this.kick()); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.setScalar(26); t.anisotropy = 8
    const m = new MeshPhysicalMaterial({ color: "#1f7f95", roughness: 0.13, normalMap: t, normalScale: new Vector2(0.5, 0.5), ior: 1.33 })
    // İki dalga katmanı ayrı yöne kayar: yüzey akar, desen tekrar etmez
    m.onBeforeCompile = (h) => { h.uniforms.flow = this.flow; h.fragmentShader = h.fragmentShader.replace("void main() {", "uniform float flow; void main() {").replace("#include <normal_fragment_maps>", "{ vec2 u = vNormalMapUv; vec3 q = texture2D(normalMap, u + vec2(flow, flow * .6)).xyz * 2. - 1. + texture2D(normalMap, u * .71 + vec2(-flow * .8, flow * .5)).xyz * 2. - 1.; q.xy *= normalScale * .8; normal = normalize(tbn * vec3(q.xy, q.z)); }") }
    this.sea = new Mesh(new PlaneGeometry(320, 320).rotateX(-Math.PI / 2), m); this.sea.receiveShadow = true; this.scene.add(this.sea)
    this.ring = new Mesh(new BufferGeometry(), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { c: { value: new Vector3() }, flow: this.flow, a: { value: 1 } }, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform vec3 c;uniform float a;void main(){gl_FragColor=vec4(c,a);}" }))
    this.glow = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false, side: DoubleSide }))
    this.way = new Mesh(new BufferGeometry(), new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { flow: this.flow, show: { value: 0 } }, vertexShader: "attribute float t;varying float v;void main(){v=t;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float v;uniform float flow,show;void main(){float w=.45+.55*smoothstep(.55,1.,sin(v*9.-flow*260.)*.5+.5);gl_FragColor=vec4(.03,.86,.56,w*show*smoothstep(0.,.12,show*1.15-v+.15));}" }))
    this.note = new Mesh(new BufferGeometry().setAttribute("position", new Float32BufferAttribute([0.5, 0, 0, -0.4, 0.05, 0.34, -0.26, 0, 0, 0.5, 0, 0, -0.26, 0, 0, -0.4, 0.05, -0.34, 0.5, 0, 0, -0.26, 0, 0, -0.34, -0.17, 0], 3)), new MeshBasicMaterial({ color: "#ffffff", side: DoubleSide, toneMapped: false })); this.note.visible = false
    this.scene.add(this.glow, this.ring, this.way, this.note)
  }
  theme(dark) {
    this.dark = dark; const k = dark ? 1 : 0, c = dark ? "#0d1a28" : "#dbe8ef"; this.skies[k] ??= sky(this.gl, k); this.scene.environment = this.skies[k]; this.scene.environmentIntensity = dark ? 0.9 : 0.78; this.scene.background = new Color(c); this.scene.fog = new Fog(c, 30, 74)
    this.sun.color.set(dark ? "#a9c6ee" : "#ffe9c9"); this.sun.intensity = dark ? 1 : 3.3; this.sea.material.color.set(dark ? "#0d3a4c" : "#1f7f95"); this.lamps.forEach((l) => (l.intensity = dark ? 34 : 0)); this.kick(true)
  }
  /** spec: { key, mode, us: { mode, coat, load }, others, why, n } · tone: burn | wait | asked */
  set(spec) {
    if (this.key === spec.key) return
    this.key = spec.key; for (const o of this.cars) this.scene.remove(o.mesh); this.still?.geometry.dispose(); if (this.still) this.scene.remove(this.still)
    const P = (this.place = placeOf(spec)), us = { coat: 0, load: "#a9b3ba", ...spec.us }
    this.still = new Mesh(P.still.done(1, 0), this.paint); this.still.castShadow = this.still.receiveShadow = true; this.scene.add(this.still)
    this.sea.visible = Boolean(P.water); this.sea.position.set(0, P.water === "far" ? -0.6 : 0, P.water === "far" ? -174 : 0)
    this.cars = P.cars.map((c) => { const q = c.id === "us" ? { ...c, coat: us.coat, load: us.load } : c, base = geoOf(q.mode, this.phone || q.lite), g = new BufferGeometry(); for (const [n, a] of Object.entries(base.attributes)) g.setAttribute(n, a); const one = (v) => new InstancedBufferAttribute(new Float32Array(new Color(v).toArray()), 3); g.setAttribute("iA", one(COATS[q.mode][(q.coat ?? 0) % COATS[q.mode].length])); g.setAttribute("iB", one(q.load)); const mesh = new InstancedMesh(g, this.paint, 1); mesh.setMatrixAt(0, new Matrix4()); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.scale.setScalar(q.L); this.scene.add(mesh); return { ...q, y: q.y ?? 0, mesh } })
    const r = P.ring; for (const [m, g] of [[this.ring, hoop(r.a, r.b)], [this.glow, hoop(r.a / 2, r.b / 2, 1)]]) { m.geometry.dispose(); m.geometry = g; m.position.set(r.x, P.water === "all" ? 0.06 : 0.035, r.z); m.rotation.y = -r.turn * RAD }
    { const a = r.a, b = r.b, S = [0, 0, 0], I = []; for (let i = 0; i <= 96; i++) { const t = (i / 96) * 2 * Math.PI; S.push(Math.cos(t) * a, 0, Math.sin(t) * b); if (i) I.push(0, i, i + 1) } const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(S, 3)); g.setIndex(I); this.glow.geometry.dispose(); this.glow.geometry = g }
    const h = P.water === "all" ? 0.07 : 0.045; this.curve = new CatmullRomCurve3(P.path.map(([x, z]) => new Vector3(x, h, z))); this.way.geometry.dispose(); this.way.geometry = arrows(this.curve)
    const u = P.cars.find((c) => c.id === "us") ?? { x: r.x, z: r.z }; this.lamps[0].position.set(u.x - 1.5, 4.2, u.z + 1.5); this.lamps[1].position.set((P.marks.why?.[0] ?? 2), 5, (P.marks.why?.[2] ?? -5) + 2.5)
    this.born = this.time; this.act = null; this.way.material.uniforms.show.value = 0; this.pose(0); this.kick(true)
  }
  /** Halkanın rengi */
  mark(tone) { const c = { burn: "#ff4130", wait: "#ffb224", asked: "#ffb224", good: "#12c98a" }[tone]; this.ring.material.uniforms.c.value.set(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)); this.glow.material.color.set(c); this.kick() }
  /** Önerilen yol görünsün mü */
  hint(on) { this.hinted = on; this.kick() }
  /** Karar: "go" gemi rıhtıma yanaşır, "ask" mektup uçar */
  play(kind) { this.act = { kind, from: this.time }; this.hinted = kind === "go"; if (calm()) this.act.from -= 99; this.kick() }
  undo() { this.act = null; this.pose(0); this.kick(true) }
  /** left, foot: panelin ve şeridin örttüğü pay (px) */
  fit(w, h, left, foot) { this.w = w; this.h = h; this.left = left; this.foot = foot; this.kick() }
  lean(x, y) { this.aim.set(x, y) }
  /** Taşıtların o anki yeri */
  pose(t) {
    const a = this.act, go = a?.kind === "go" ? t - a.from : -1, P = this.place, dock = P.dock
    for (const c of this.cars) {
      let { x, y, z, turn } = c; const sea = (c.mode === "ship" || c.mode === "box") && y === 0, i = c.x * 1.7 + c.z
      if (c.go) { const [A, B] = c.go, span = Math.abs(B - A), f = ((this.time * 0.052 * (30 / span) + (c.lag ?? 0) + Math.abs(c.x - A) / span) % 1); x = A + (B - A) * f }
      if (go >= 0 && c.id === "busy") { const f = glide(clamp(go / 3.4)); x += f * f * 30; z += f * 2.4; turn += Math.sin(f * 3.14) * 9 }
      if (go >= 0 && c.id === "us" && dock) {
        const f = glide(clamp((go - 1.3) / 4.2)); this.sail ??= new CatmullRomCurve3([new Vector3(c.x, 0, c.z), new Vector3(c.x + 3.4, 0, c.z - 0.9), ...P.path.slice(1).map(([a1, b1]) => new Vector3(a1, 0, b1)), new Vector3(dock.x + 0.9, 0, dock.z + 0.25), new Vector3(dock.x, 0, dock.z)], false, "centripetal")
        const p = this.sail.getPointAt(f), face = turn + (dock.turn - turn) * glide(f) - Math.sin(clamp(f * 1.15) * 3.14) * 26; x = p.x; z = p.z; turn = face
      }
      const bob = sea && !calm() ? 1 : 0; c.mesh.position.set(x, y + bob * Math.sin(this.time * 0.9 + i) * 0.018, z); c.mesh.rotation.set(bob * Math.sin(this.time * 0.7 + i) * 0.006, -turn * RAD, bob * Math.sin(this.time * 0.55 + i) * 0.004); c.mesh.visible = x < 40
    }
  }
  kick(shade) { if (shade) this.shade = true; if (this.on && !this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame((n) => this.step(n)) } }
  start() { this.on = true; this.shade = true; this.kick() }
  stop() { this.on = false; cancelAnimationFrame(this.raf); this.raf = 0 }
  step(n) {
    this.raf = 0; if (!this.on || !this.place || !this.w) return
    const dt = Math.min(0.05, (n - this.last) / 1000); this.last = n; this.time += dt; this.flow.value = (this.time * 0.006) % 1000
    this.slow = (this.slow ?? 0.016) * 0.95 + dt * 0.05
    const a = this.act, age = a ? this.time - a.from : 0, born = calm() ? 1 : ease(clamp((this.time - this.born) / 1.5)), show = this.way.material.uniforms.show
    if (a?.kind !== "go") this.sail = null
    this.pose(this.time)
    show.value += ((this.hinted && !(a?.kind === "go" && age > 2.4) ? 1 : 0) - show.value) * (calm() ? 1 : 0.07); this.way.visible = show.value > 0.01
    { const gone = a?.kind === "go" ? 1 - clamp((age - 0.9) / 0.9) : 1, beat = calm() ? 0 : Math.sin(this.time * 2.4) * 0.5 + 0.5; this.ring.material.uniforms.a.value = gone * (0.78 + beat * 0.22); this.glow.material.opacity = gone * (0.07 + beat * 0.07); this.ring.visible = this.glow.visible = gone > 0.01 }
    { const f = a?.kind === "ask" ? clamp(age / 1.7) : 1; this.note.visible = f < 1; if (f < 1) { const [x, y, z] = this.place.marks.us, [X, Y, Z] = this.place.marks.why ?? [x + 8, 4, z - 10], g = glide(f), at = (q) => new Vector3(x + (X - x) * q, y + (Y - y) * q + Math.sin(q * Math.PI) * 2.6, z + (Z - z) * q); this.note.position.copy(at(g)); this.note.up.set(0, 1, 0); this.note.lookAt(at(Math.min(1, g + 0.02))); this.note.rotateY(-Math.PI / 2); this.note.scale.setScalar(1.15 - f * 0.45) } }
    // Kamera: yukarıdan iner, sonra fareyle hafifçe kayar
    this.look.lerp(this.aim, 0.05)
    const C = this.place.cam, at = new Vector3(...C.at), to = new Vector3(...C.to), far = (1 + (1 - born) * 0.55) * Math.max(1, (this.phone ? 1.2 : 1) * Math.sqrt(1.62 / Math.min(1.62, this.w / this.h)) * (this.left ? 1.06 : 1)), d = at.sub(to).multiplyScalar(far); d.applyAxisAngle(new Vector3(0, 1, 0), this.look.x * 0.07); d.y += this.look.y * 0.9 + (1 - born) * 9
    const cam = this.cam; cam.aspect = this.w / this.h; cam.position.copy(to).add(d); cam.lookAt(to); cam.setViewOffset(this.w, this.h, -this.left / 2, this.foot / 2, this.w, this.h); cam.updateMatrixWorld(); this.scene.fog.near = 30 * far; this.scene.fog.far = 74 * far
    const moving = a?.kind === "go" && age < 6; this.gl.shadowMap.needsUpdate = Boolean(this.shade || moving || this.place.cars.some((c) => c.go)); this.shade = false
    this.gl.render(this.scene, cam); this.onMove?.(this.marks(age))
    if (!calm() || moving) this.kick()
  }
  marks(age) {
    const P = this.place, v = new Vector3(), px = ([x, y, z]) => { v.set(x, y, z).project(this.cam); return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h] }, out = {}
    for (const [k, p] of Object.entries(P.marks)) if (p) out[k] = px(p)
    const us = this.cars.find((c) => c.id === "us"); if (us && this.act?.kind === "go") out.us = px([us.mesh.position.x + (P.marks.us[0] - us.x), P.marks.us[1], us.mesh.position.z])
    out.gone = this.act?.kind === "go" && age > 0.8; return out
  }
  close() { this.stop(); this.still?.geometry.dispose(); for (const c of this.cars) c.mesh.dispose(); this.sea.material.normalMap?.dispose(); for (const s of this.skies) s?.dispose() }
}
