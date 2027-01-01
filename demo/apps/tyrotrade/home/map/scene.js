// 3B sahne: geniş bir deniz levhası, üstünde kalın kara parçaları ve küçük taşıt modelleri. İki geçiş: önce levha, kara ve yollar,
// sonra (derinlik silinip) limanlar ve taşıtlar; taşıt hiçbir dağın ya da kıyının arkasında kaybolmaz. Gölge: gövdenin yere izdüşümü, düz ton.
// Etiket ve tıklama burada değil: SeaMap aynı kamerayla (look.js) yerlerini kendi hesaplar. Yalnız bir şey değişince çizilir.
import { AdditiveBlending, BufferGeometry, CustomBlending, CylinderGeometry, DoubleSide, Float32BufferAttribute, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, NotEqualStencilFunc, PerspectiveCamera, PlaneGeometry, ReplaceStencilOp, Scene, ShaderMaterial, Vector3, WebGLRenderer } from "three"
import { Line2 } from "three/examples/jsm/lines/Line2.js"
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js"
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js"
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js"
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js"
import { BOARD, FOV } from "./look.js"
import { coastLines, landBody, peaks, Pins, softMask, stones } from "./land3d.js"
import { LONG, modelOf } from "./models.js"
import { fitOf } from "./relief.js"

const RAD = Math.PI / 180, SUN = new Vector3(-0.5, 1, -0.34).normalize(), CAST = [0.5, 0.34] // güneş sol arkadan; gölge birim yükseklik başına (x, z) kayar
const rgb = (c) => new Vector3(...[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255))
// Düz aydınlatma: yukarı bakan yüz rengin kendisi, yanlar koyulaşır. Renkler ekranda verildiği gibi çıkar (renk uzayı dönüşümü yok).
const VERT = "attribute vec3 color; varying vec3 vC; varying float vL; uniform vec3 sun; uniform float amb; void main(){ vC=color; vec3 n=normalize(mat3(modelMatrix)*normal); vL=clamp(amb+(1.-amb)*max(dot(n,sun),0.)/sun.y,0.,1.08); gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }"
const lit = (amb, frag, uniforms = {}) => new ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: { sun: { value: SUN }, amb: { value: amb }, ...uniforms } })
const PLAIN = "varying vec3 vC; varying float vL; void main(){ gl_FragColor=vec4(vC*vL,1.); }"
const TINTED = "varying vec3 vC; varying float vL; uniform vec3 land[6]; uniform vec3 cliff; void main(){ int i=int(vC.r+.5); vec3 c=land[0]; for(int k=1;k<6;k++) if(k==i) c=land[k]; gl_FragColor=vec4(mix(c,cliff,vC.g)*vL,1.); }"

// İğneler: her örnek bir iğne. iP: yer (x, y), boy (px), kenar + rastgele · iL: mavi, kırmızı, gölge, oyuk · iW: açılışta yükselme gecikmesi
const PIN_VERT = "attribute float cap; attribute vec4 iP; attribute vec4 iL; attribute float iW; uniform float uR, uPx, uT; varying vec3 vN, vW; varying vec4 vL; varying float vDown, vRim, vR, vUp; void main(){ float g=smoothstep(0.,1.,(uT-iW)*2.2), h=max(.6,iP.z*g), y=position.y*h+cap*uR/uPx; vec3 w=vec3(iP.x+position.x*uR, y*uPx, iP.y+position.z*uR); vN=normal; vW=w; vL=iL; vDown=max(0.,h-y); vUp=y; vRim=step(1.,iP.w); vR=fract(iP.w)*2.; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }"
const PIN_FRAG = `varying vec3 vN, vW; varying vec4 vL; varying float vDown, vRim, vR, vUp; uniform vec3 uClay, uBlue, uRed, uEye, uSun, uVoid; uniform float uMode;
void main(){
  vec3 N=normalize(vN), V=normalize(uEye-vW), H=normalize(uSun+V); float down=vDown/24., blue=vL.x, red=vL.y, sun=max(0.,dot(N,uSun))*(1.-vL.z*.8), sky=.5+.5*N.y, gloss=pow(max(0.,dot(N,H)),42.)*(1.-vL.z), rim=pow(1.-max(0.,dot(N,V)),2.);
  float occ=mix(exp(-down*11.),.36+.64*exp(-down*2.4),vRim); occ=mix(1.,occ,step(.02,down))*(1.-.6*clamp(vL.w,0.,1.))*(1.+.1*clamp(-vL.w,0.,1.));
  vec3 col; vec3 hot=mix(uBlue,uRed,clamp(red*1.6,0.,1.)); float lit=max(blue*.95,red*1.25);
  if(uMode>1.5){ // hologram: her iğnenin ucunda bir ışık noktası, kıyıda aşağı doğru sönen ışık perdesi, ince tarama çizgileri
    float scan=.55+.45*step(.5,fract(vUp*.3)), tip=pow(max(0.,N.y),5.), high=clamp((vUp-17.)*.06,0.,1.), curtain=vRim*exp(-down*2.1)*scan*(.45+.8*rim);
    vec3 glow=mix(uClay,hot,clamp(lit*1.5,0.,1.)); float top=.1+.1*vR*vR+.42*vRim+.55*high+1.5*lit;
    col=uVoid+glow*(tip*top+.05)*step(.02,N.y)+glow*curtain*(1.-step(.3,N.y))*(.6+lit)+uClay*.035*exp(-down*6.);
  } else if(uMode>.5){ // koyu porselen
    col=uClay*(.9+.22*vR)*(sky*.5+sun*1.5)*mix(1.,occ,.8)+gloss*.05*occ; col+=hot*lit*(.3+.5*N.y)*mix(1.,occ,.7); col=col/(1.+col*.3);
  } else {
    occ=mix(1.,occ,.72); vec3 tint=mix(vec3(.68,.695,.82),vec3(1.06,1.065,1.07),clamp(sky*.5+sun*.95-.06,0.,1.)); col=vec3(1.,1.005,1.02)*(.97+.05*vR)*tint*mix(vec3(.40,.40,.54),vec3(1.),occ)+gloss*.12*occ;
    float k=1.-exp(-lit*3.4); col*=mix(vec3(1.),hot*1.15+vec3(.10,.09,.10),k*.96); col+=hot*smoothstep(.35,1.,lit)*.2*N.y;
  }
  gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
}`
// Zemin: levhanın yumuşak gölgesi; hologramda aşağıdan vuran ışık
const SOFT_FRAG = "varying vec2 vU; uniform sampler2D map; uniform vec3 tone; uniform float power; void main(){ gl_FragColor=vec4(tone,smoothstep(0.02,1.,texture2D(map,vU).r)*power); }"
// Liman çubuğu: boyu o limandaki sevkiyat sayısı
const ROD_VERT = "varying float vT; varying vec3 vN, vW; void main(){ vT=position.y+.5; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }"
const ROD_FRAG = "varying float vT; varying vec3 vN, vW; uniform vec3 tone, uEye; uniform float beam; void main(){ float f=max(0.,dot(normalize(vN),normalize(uEye-vW))); if(beam>.5) gl_FragColor=vec4(mix(tone,vec3(1.),.35*f*(1.-vT)),pow(1.-vT,1.4)*(.25+.75*f)); else gl_FragColor=vec4(mix(tone*.62,mix(tone,vec3(1.),.42),pow(f,2.)*(.35+.65*vT)),1.); }"
const lin = (c) => { const v = rgb(c); return v.set(v.x ** 2.2, v.y ** 2.2, v.z ** 2.2) }
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

export class SeaScene {
  constructor(canvas) {
    this.gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true }); this.gl.autoClear = false; this.gl.setPixelRatio(Math.min(2, devicePixelRatio || 1))
    this.cam = new PerspectiveCamera(FOV / RAD, 1, 1, 1000); this.ground = new Scene(); this.fleet = new Scene(); this.cars = new Map(); this.ways = new Map(); this.ports = new Map(); this.size = [0, 0]
    const [x0, y0, x1, y1] = BOARD, W = x1 - x0, D = y1 - y0, g = this.ground, add = (o, order) => { o.renderOrder = order; o.frustumCulled = false; g.add(o); return o }
    this.sea = add(new Mesh(new PlaneGeometry(W, D).rotateX(-Math.PI / 2), new MeshBasicMaterial()), 1); this.sea.position.set((x0 + x1) / 2, 0, (y0 + y1) / 2)
    const grid = []; for (let x = -260; x <= 280; x += 20) grid.push(x, 0, y0, x, 0, y1); for (let y = -120; y <= 120; y += 20) grid.push(x0, 0, y, x1, 0, y)
    const gg = new BufferGeometry(); gg.setAttribute("position", new Float32BufferAttribute(grid, 3)); this.grid = add(new LineSegments(gg, new LineBasicMaterial({ depthTest: false })), 2)
    const tone = { land: { value: Array.from({ length: 6 }, () => new Vector3()) }, cliff: { value: new Vector3() } }, ground = (amb) => Object.assign(lit(amb, TINTED, tone), { side: DoubleSide }), v3 = () => ({ value: new Vector3() })
    this.tone = tone; this.stuff = { body: ground(0.86), hill: ground(0.8), stone: ground(0.8), shade: new MeshBasicMaterial({ depthTest: false, side: DoubleSide }), edge: new LineMaterial({ linewidth: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), shoal: [0, 1, 2].map(() => new LineMaterial({ depthTest: false })), trace: new LineMaterial({ depthTest: false, linewidth: 1 }) }
    this.pinMat = new ShaderMaterial({ vertexShader: PIN_VERT, fragmentShader: PIN_FRAG, uniforms: { uR: { value: 1 }, uPx: { value: 1 }, uT: { value: 9 }, uMode: { value: 0 }, uVoid: v3(), uClay: v3(), uBlue: v3(), uRed: v3(), uEye: v3(), uSun: { value: new Vector3(-0.66, 0.6, -0.46).normalize() } } })
    // Saydam işaretlenirse karadan sonra çizilir ve karayı karartır; bu yüzden karışım elle verilir
    this.softMat = new ShaderMaterial({ blending: CustomBlending, depthTest: false, depthWrite: false, vertexShader: "varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: SOFT_FRAG, uniforms: { map: { value: null }, tone: v3(), power: { value: 0.3 } } })
    this.rodTone = new Map(); this.eye = this.pinMat.uniforms.uEye; this.lands = new Map(); this.up = 9
    // Taşıtların gölgesi: üst üste binince koyulaşmasın diye her nokta bir kez boyanır
    this.dark = new MeshBasicMaterial({ transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 2, stencilFunc: NotEqualStencilFunc, stencilZPass: ReplaceStencilOp })
    this.paint = lit(0.6, PLAIN); this.pin = new CylinderGeometry(1, 1, 1, 20); this.rod = new CylinderGeometry(1, 1, 1, 14, 1); this.pinRim = new MeshBasicMaterial(); this.pinTop = new MeshBasicMaterial()
  }
  /** c: renkler (#rrggbb), dark: koyu tema, holo: iğneler ışıktan */
  theme(c, dark, holo) {
    this.c = c; this.isDark = dark; this.holo = Boolean(holo)
    c.land.forEach((t, i) => this.tone.land.value[i].copy(rgb(t))); this.tone.cliff.value.copy(rgb(c.cliff ?? c.deep)); this.sea.material.color.set(c.deep); this.grid.material.color.set(c.grid)
    if (c.coast) this.stuff.edge.color.set(c.coast); this.stuff.shade.color.set(c.shade); this.stuff.shoal.forEach((m, i) => m.color.set([c.s1, c.s2, c.s3][i] ?? c.deep))
    const u = this.pinMat.uniforms; u.uMode.value = holo ? 2 : dark ? 1 : 0; u.uClay.value.copy(lin(c.land[0])); u.uVoid.value.copy(lin(c.deep)); if (c.blue) { u.uBlue.value.copy(lin(c.blue)); u.uRed.value.copy(lin(c.red)) }
    this.stuff.trace.color.set(c.trace ?? c.deep); this.softMat.uniforms.tone.value.copy(rgb(c.shade)); this.softMat.uniforms.power.value = holo ? 0.3 : dark ? 0.8 : 0.62; this.softMat.blending = holo ? AdditiveBlending : CustomBlending
    for (const m of this.rodTone.values()) m.dispose(); this.rodTone.clear(); for (const o of this.ports.values()) this.fleet.remove(...o); this.ports.clear()
    this.dark.color.set("#06121f"); this.dark.opacity = dark ? 0.5 : 0.2
    this.pinRim.color.set(c.pin ?? c.body); this.pinTop.color.set(c.paper)
    this.tones = { body: c.body, deck: c.deck, mark: c.mark, paper: c.paper, keel: c.keel }
    for (const o of this.cars.values()) this.drop(o); this.cars.clear()
  }
  drop(o) { this.fleet.remove(o.body, o.cast) }
  /** Karayı takar: biçim (kind) ve bölge (zone, box: bakılan kutu, k: birim başına px) başına bir kez kurulur. spots: kabaran yerler (yalnız iğneler) */
  lay(kind, zone, box, k, spots, phone) {
    const key = `${kind}|${zone}`, fresh = this.kind !== kind
    if (this.key !== key) {
      this.key = key; this.kind = kind
      if (!this.lands.has(key)) {
        const far = zone === "dunya", wide = box[2] - box[0], deep = box[3] - box[1], view = far ? [-182, -125, 196, 112] : [box[0] - wide * 0.55, box[1] - deep * 0.95, box[2] + wide * 0.55, box[3] + deep * 0.5]
        const S = this.stuff, own = [], put = (o, order, role) => { o.role = role; o.renderOrder = order; o.frustumCulled = false; own.push(o); return o }
        if (kind === "igne") {
          const p = (phone ? (far ? 4.2 : 6.4) : far ? 5.4 : 8.2) / k, pins = new Pins(view, p, k)
                    this.softs ??= {}; const soft = (this.softs[far ? "far" : "near"] ??= far ? softMask(0.9, 5) : softMask(0.45, 1.5)), g = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = 1 - v }); const o = put(new Mesh(g, this.softMat), 2.5, "soft"); o.soft = soft; o.scale.set(soft.w, 1, soft.h); put(new Mesh(pins.geo, this.pinMat), 7, "pins").pins = pins; own[1].p = p; this.shore ??= new LineSegmentsGeometry().setPositions(coastLines(0)); put(new LineSegments2(this.shore, S.trace), 3, "trace")
        } else if (kind === "tas") { const g = stones(view, far ? 2.3 : Math.max(0.55, wide / 72)); put(new Mesh(g, S.shade), 6, "shade"); put(new Mesh(g, S.stone), 7, "land") }
        else {
          const body = landBody(); for (const g of [body.top, body.wall]) { put(new Mesh(g, S.shade), 6, "shade"); put(new Mesh(g, S.body), 7, "land") }
          put(new LineSegments2(new LineSegmentsGeometry().setPositions(coastLines(1)), S.edge), 8, "land"); put(new Mesh(peaks(!far), S.hill), 9, "hill")
        }
        if (kind !== "igne") { this.shore ??= new LineSegmentsGeometry().setPositions(coastLines(0)); S.shoal.forEach((m, i) => put(new LineSegments2(this.shore, m), 3 + i, "shoal")) }
        this.lands.set(key, own)
      }
      for (const o of this.laid ?? []) this.ground.remove(o)
      this.laid = this.lands.get(key); this.ground.add(...this.laid)
      if (fresh) { this.up = kind === "igne" && !calm() ? 0 : 9; this.since = performance.now() }
    }
    for (const o of this.laid) { if (o.pins) { o.pins.set(spots); this.pinMat.uniforms.uR.value = o.p * 0.47 } if (o.soft) this.softMat.uniforms.map.value = o.soft.map }
  }
  /** v: look.js'in eğik bakışı · cars: [{ id, mode, load, ghost, x, y, z, base, turn, px }] · ways: [{ id, done, left, tone, wide, fade }] · rings: [{ x, y, z, r, tone, wide }] · ports: [{ id, x, y, z, r }] */
  draw(v, w, h, { cars, ways, rings, ports }) {
    if (!w || !h) return
    if (this.size[0] !== w || this.size[1] !== h) { this.gl.setSize(w, h, false); this.size = [w, h] }
    const { k, tilt, cx, cy, dist, oy } = v, cam = this.cam, S = Math.sin(tilt), C = Math.cos(tilt), px = 1 / k
    cam.aspect = w / h; cam.near = dist * 0.2; cam.far = dist * 3; cam.position.set(cx, dist * C, cy + dist * S); cam.up.set(0, S, -C); cam.lookAt(cx, 0, cy); cam.setViewOffset(w, h, 0, -oy, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
    const high = (this.high = 7 * px), z = Math.sqrt(k / 3.6); this.eye.value.copy(cam.position); this.pinMat.uniforms.uPx.value = px; this.fine = k > 9
    for (const o of this.laid ?? []) {
      if (o.role === "trace") o.visible = this.holo
      if (o.role === "pins" || o.role === "shoal" || o.role === "trace") continue
      o.scale.y = high; o.position.set(0, 0, 0)
      if (o.role === "shade") { o.scale.y = 1e-4; o.position.set(CAST[0] * high, 0, CAST[1] * high) }
      else if (o.role === "soft") { const d = this.holo ? 0 : 12 * px; o.scale.y = 1; o.position.set((BOARD[0] + o.soft.w / 2) + d * 0.7, 0, (BOARD[1] + o.soft.h / 2) + d) }
      else if (o.role === "hill") { o.scale.y = 1.35; o.position.y = high }
    }
    ;[22, 13, 6].forEach((n, i) => { this.stuff.shoal[i].linewidth = n * z })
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
    if (this.up < 1.6) { this.up = (performance.now() - this.since) / 900; more = true }
    this.pinMat.uniforms.uT.value = this.up
    const gl = this.gl; gl.clear(); gl.render(this.ground, this.cam); gl.clearDepth(); gl.render(this.fleet, this.cam)
    if (more) this.raf = requestAnimationFrame(() => this.show())
  }
  line(key, pts, set) {
    let o = this.ways.get(key)
    if (!o) { o = new Line2(new LineGeometry(), new LineMaterial({ transparent: true, depthTest: false })); o.renderOrder = 30; o.frustumCulled = false; this.ground.add(o); this.ways.set(key, o) }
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
  /** Limanlar: iğneli stillerde boyu sevkiyat sayısı kadar bir çubuk, ötekilerde küçük düğme */
  pins(ports, px) {
    const seen = new Set(), rods = this.kind === "igne"
    for (const p of ports) {
      const id = `${rods ? "r" : "d"}${p.id}`; seen.add(id); let o = this.ports.get(id)
      if (!o) { o = [new Mesh(rods ? this.rod : this.pin, this.pinRim), new Mesh(this.pin, this.pinTop)]; o.forEach((m, i) => { m.renderOrder = i; m.frustumCulled = false; this.fleet.add(m) }); this.ports.set(id, o) }
      if (rods) {
        const tall = ((this.holo ? 26 : 9) + Math.min(6, p.n) * (this.holo ? 9 : 6)) * fitOf(1 / px), w = p.r * (this.holo ? 0.55 : 0.62)
        o[0].material = this.rodOf(p.hot ? this.c.burn : this.c.way); o[0].scale.set(w * px, tall * px, w * px); o[0].position.set(p.x, p.z + (tall / 2) * px, p.y); o[1].visible = false
      } else { o[0].scale.set(p.r * px, 1.6 * px, p.r * px); o[0].position.set(p.x, p.z + 0.8 * px, p.y); o[1].scale.set((p.r - 1.3) * px, 0.5 * px, (p.r - 1.3) * px); o[1].position.set(p.x, p.z + 1.7 * px, p.y) }
    }
    for (const [id, o] of this.ports) if (!seen.has(id)) { this.fleet.remove(...o); this.ports.delete(id) }
  }
  rodOf(tone) {
    if (!this.rodTone.has(tone)) this.rodTone.set(tone, new ShaderMaterial({ vertexShader: ROD_VERT, fragmentShader: ROD_FRAG, transparent: this.holo, depthWrite: !this.holo, blending: this.holo ? AdditiveBlending : 1, uniforms: { tone: { value: rgb(tone) }, beam: { value: this.holo ? 1 : 0 }, uEye: this.eye } }))
    return this.rodTone.get(tone)
  }
  close() {
    for (const own of this.lands.values()) for (const o of own) o.geometry.dispose()
    for (const m of Object.values(this.softs ?? {})) m.map.dispose()
    cancelAnimationFrame(this.raf); const gl = this.gl; gl.dispose(); setTimeout(() => gl.domElement.isConnected || gl.forceContextLoss(), 0)
  }
}
const FLAT = new Matrix4(), CIRCLE = Array.from({ length: 41 }, (_, i) => [Math.cos((i / 40) * 6.2832), Math.sin((i / 40) * 6.2832)])
