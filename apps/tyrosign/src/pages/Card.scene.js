// 3B sahne: tek ışık altında yeni kart ve arkasında, elde kalan basılı deste (kart sayısı kadar gerçek kart). Yalnız bir şey kımıldarken çizer.
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight, DoubleSide, HemisphereLight, Group, InstancedMesh, BoxGeometry, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, NoToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, ShadowMaterial, SRGBColorSpace, Vector2, Vector3, VSMShadowMap, WebGLRenderer, Euler } from "three"
import { rng } from "@tyro/ui"

const W = 8.5, H = 5.5, SHEET = 0.035
/** Kart gövdesi: iki yüz + pahlı kenar. grup 0 ön, 1 arka, 2 kenar */
function body(t) {
  const b = 0.018, pos = [], nor = [], uv = [], idx = [[], [], []], z = t / 2, quad = (g, P, N, U) => { const o = pos.length / 3; P.forEach((p) => pos.push(...p)); N.forEach((p) => nor.push(...p)); U.forEach((p) => uv.push(...p)); idx[g].push(o, o + 1, o + 2, o, o + 2, o + 3) }
  const face = (g, s) => { const x = W / 2 - b, y = H / 2 - b, P = [[-x * s, -y], [x * s, -y], [x * s, y], [-x * s, y]]; quad(g, P.map(([a, c]) => [a, c, z * s]), P.map(() => [0, 0, s]), P.map(([a, c]) => [(a * s + W / 2) / W, (c + H / 2) / H])) }
  face(0, 1); face(1, -1)
  const R = [[z, b, 1, 0], [z - b, 0, 0.5, 1], [b - z, 0, -0.5, 1], [-z, b, -1, 0]]
  for (const [cx, cy, nx, ny, len] of [[0, 1, 0, 1, W], [0, -1, 0, -1, W], [1, 0, 1, 0, H], [-1, 0, -1, 0, H]]) for (let k = 0; k < 3; k++) {
    const A = R[k], B = R[k + 1], at = (e, r) => { const q = e * (len / 2 - r[1]); return nx ? [cx * (W / 2 - r[1]), -q * nx, r[0]] : [q * ny, cy * (H / 2 - r[1]), r[0]] }, nn = (r) => { const l = Math.hypot(r[2], r[3] || 0.4), o = (r[3] || 0.4) / l; return [nx * o, ny * o, r[2] / l] }
    quad(2, [at(-1, A), at(1, A), at(1, B), at(-1, B)], [nn(A), nn(A), nn(B), nn(B)], [[0, k / 3], [1, k / 3], [1, (k + 1) / 3], [0, (k + 1) / 3]])
  }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(idx.flat()); let o = 0; idx.forEach((l, k) => { g.addGroup(o, l.length, k); o += l.length })
  return g
}
/** Yaldızın yansıttığı stüdyo: karanlık oda, birkaç yumuşak ışık kutusu */
function studio(renderer, dark) {
  const s = new Scene(), add = (x, y, z, w, h, c, k) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  s.background = new Color(dark ? "#2a2421" : "#a89e95")
  // Dar ışık çubukları: kart kımıldadıkça yaldızın üstünden bant bant geçer
  for (let k = 0; k < 15; k++) { const a = (k / 15) * 6.283, r = 12; add(Math.sin(a) * r, 2 + Math.sin(k * 2.4) * 2.5, Math.cos(a) * r, 0.9 + (k % 3) * 0.5, 17, k % 4 ? "#fff6ec" : "#ffd6bd", 4.2 + (k % 3) * 1.6) }
  add(-8, 11, 8, 10, 6, "#fff4e6", dark ? 4 : 6); add(0, 13, 0, 14, 14, "#ffffff", dark ? 1.2 : 2.2); add(0, -9, 6, 24, 12, dark ? "#1b1614" : "#d9cfc6", 1)
  const pm = new PMREMGenerator(renderer), t = pm.fromScene(s, 0.012)
  pm.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  return t
}
/** Alfa lekesi. Tuvalden okunmaz: Safari gizli pencerede tuval okumalarına parmak izi gürültüsü katar, saydam yerde renkli benek olur. */
const stain = (w, h, c, f) => { const d = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = c; d[i * 4 + 3] = Math.round(255 * f(i % w, Math.floor(i / w))) } const t = new DataTexture(d, w, h); t.magFilter = t.minFilter = LinearFilter; t.needsUpdate = true; return t }
const glow = () => stain(256, 256, 255, (x, y) => (Math.cos(Math.min(1, Math.hypot(x - 127.5, y - 127.5) / 127.5) * Math.PI) + 1) / 2)
/** Destenin masaya değdiği yer: kenardan dışa sönen gölge */
const contact = () => stain(252, 190, 0, (x, y) => { const d = Math.hypot(Math.max(0, Math.abs(x - 125.5) - 86), Math.max(0, Math.abs(y - 94.5) - 55)); return d >= 34 ? 0 : 1 - 0.9865 ** (28 * (1 - (d / 34) ** (1 / 1.5))) })
/** Yaprağın kesim kenarı: altı gölgede, ortası aydınlık; yüz on sekiz ince çizgi böyle okunur */
const cut = () => { const c = document.createElement("canvas"); c.width = 4; c.height = 32; const x = c.getContext("2d"), g = x.createLinearGradient(0, 32, 0, 0); [[0, "#857b73"], [0.2, "#d3ccc5"], [0.5, "#ffffff"], [0.86, "#f1ece7"], [1, "#a79e96"]].forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, 4, 32); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t }
const tex = (c, color, an) => { const t = new CanvasTexture(c); if (color) t.colorSpace = SRGBColorSpace; t.anisotropy = an; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; return t }
const BASE = { rx: -0.2, ry: 0.36 }

export function createScene(canvas, { onSide, onHover, calm }) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" }), scene = new Scene(), cam = new PerspectiveCamera(24, 1, 1, 200), an = Math.min(12, renderer.capabilities.getMaxAnisotropy())
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = VSMShadowMap
  const key = new DirectionalLight("#fffaf5", 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -12, near: 2, far: 60 }); key.shadow.radius = 26; key.shadow.blurSamples = 25; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02
  const fill = new HemisphereLight("#ffffff", "#c9b8aa", 1); scene.add(key, key.target, fill)
  const floor = new Mesh(new PlaneGeometry(120, 120), new ShadowMaterial({ opacity: 0.2 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.renderOrder = 1; scene.add(floor)
  // Lambanın masaya düşen ışığı: gölge bunun içinde görünür
  const pool = new Mesh(new PlaneGeometry(46, 30), new MeshBasicMaterial({ map: glow(), transparent: true, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.set(1, -0.02, -1); scene.add(pool)
  // Yeni kart
  const tilt = new Group(), hero = new Mesh(body(0.085), [0, 1, 2].map(() => new MeshPhysicalMaterial({ roughness: 0.92, metalness: 0 }))); hero.castShadow = hero.receiveShadow = true; tilt.add(hero); scene.add(tilt)
  // Yaldız: kâğıdın üstünde ayrı, metal bir zar; yalnız kalıbın bastığı yerde
  const leaf = [1, -1].map((s) => { const m = new Mesh(new PlaneGeometry(W - 0.04, H - 0.04), new MeshPhysicalMaterial({ metalness: 1, roughness: 0.17, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.userData.side = s; if (s < 0) m.rotation.y = Math.PI; m.visible = false; hero.add(m); return m })
  const lit = (m, k) => { m.envMap = env; m.envMapIntensity = k; m.envMapRotation = turn }
  // Deste
  const deck = new Group(), sheets = new InstancedMesh(new BoxGeometry(W, SHEET, H), new MeshPhysicalMaterial({ roughness: 0.95, map: cut() }), 260), top = new Mesh(body(SHEET), [0, 1, 2].map(() => new MeshPhysicalMaterial({ roughness: 0.92 }))); sheets.receiveShadow = top.castShadow = top.receiveShadow = true; const core = new Mesh(new BoxGeometry(W - 0.16, 1, H - 0.16), new MeshBasicMaterial({ colorWrite: false, depthWrite: false })); core.castShadow = true // gölgeyi yapraklar değil, içteki sade kutu düşürür
  const seat = new Mesh(new PlaneGeometry(W + 4, H + 4), new MeshBasicMaterial({ map: contact(), transparent: true, depthWrite: false })); seat.rotation.x = -Math.PI / 2; seat.position.y = 0.012; seat.renderOrder = 2; deck.add(sheets, core, top, seat); deck.visible = false; scene.add(deck)
  // Yayla süzülen değerler: x şimdi, v hız, t hedef
  const S = {}, spring = (k, x, st = 120, d = 17) => (S[k] = { x, v: 0, t: x, st, d })
  spring("rx", BASE.rx); spring("ry", BASE.ry); spring("lift", 0, 90, 15); spring("lx", -0.35, 60, 14); spring("ly", 0.45, 60, 14); spring("zoom", 1, 90, 18); spring("pick", 0, 160, 18); spring("px", 0, 70, 14); spring("py", 0, 70, 14); spring("lens", 0, 110, 19)
  let env = null, room = null, lamp = 4; const turn = new Euler()
  let half = 0, raf = 0, last = 0, w = 1, h = 1, narrow = false, drag = null, focus = new Vector3(), base = null, swap = null, dead = false, topY = 0
  const ray = new Raycaster(), v2 = new Vector2(), aim = new Vector3(), eye = new Vector3(), nrm = new Vector3()

  function layout() {
    narrow = w < 760
    const heroX = narrow ? -0.1 : -2.9
    base = { at: new Vector3(narrow ? 0 : 0.7, narrow ? 2.6 : 2.75, 0), dir: new Vector3(0, 0.42, 1).normalize(), hero: new Vector3(heroX, narrow ? 3.6 : 4.1, 2.4), deck: narrow ? [2.2, -8.4, -0.5] : [6.3, -3.4, -0.52] }
    deck.position.set(base.deck[0], 0, base.deck[1]); deck.rotation.y = base.deck[2]
      }
  function draw() {
    const { rx, ry, lift, lx, ly, zoom, pick, px, py } = S, z = zoom.x, q = Math.min(1, (z - 1) / 0.9)
    tilt.position.copy(base.hero); tilt.position.y += lift.x * 0.5; tilt.rotation.set(rx.x + py.x * 0.07, 0, 0.035); hero.rotation.y = ry.x + px.x * 0.1
    top.position.y = topY + SHEET / 2 + pick.x * 0.55; top.rotation.set(-Math.PI / 2 + pick.x * 0.05, 0, 0.012 + pick.x * 0.07)
    pool.position.x = 1 + lx.x * 5; key.position.set(lx.x * 13 - 3, 11 + ly.x * 9, 13 - Math.abs(lx.x) * 3); key.target.position.set(1.5, 1.5, 0)
    // Lamba karta dikleşince kısılır: kâğıt hiçbir açıda patlamaz
    nrm.set(0, 0, 1).applyEuler(hero.rotation).applyEuler(tilt.rotation); key.intensity = lamp * Math.min(1, 0.6 / Math.max(0.1, Math.abs(nrm.dot(aim.copy(key.position).sub(key.target.position).normalize()))))
    turn.set(-ly.x * 0.5, lx.x * 1.15, 0)
    // Mercek açılınca sahne kalan yere çekilir
    const free = w - S.lens.x, a = free / h, dist = narrow ? 56 : 33.5 * Math.max(1, Math.min(1.55, 1.3 / a))
    cam.aspect = a; cam.setViewOffset(free, h, 0, 0, w, h)
    aim.lerpVectors(base.at, focus, q); eye.copy(base.dir).multiplyScalar(dist / z).add(aim); cam.position.copy(eye); cam.lookAt(aim)
    renderer.render(scene, cam)
  }
  function loop(t) {
    raf = 0; const dt = Math.min(0.032, last ? (t - last) / 1000 : 0.016); last = t; let live = false
    for (const s of Object.values(S)) { const n = 3; for (let k = 0; k < n; k++) { s.v += (s.st * (s.t - s.x) - s.d * s.v) * (dt / n); s.x += s.v * (dt / n) } if (Math.abs(s.t - s.x) > 4e-4 || Math.abs(s.v) > 4e-3) live = true; else { s.x = s.t; s.v = 0 } }
    if (swap && Math.abs(Math.cos(S.ry.x)) < 0.22) { swap(); swap = null }
    draw(); if (live || swap) raf = requestAnimationFrame(loop); else last = 0
  }
  const wake = () => { if (!raf && !dead && base) raf = requestAnimationFrame(loop) }
  const jump = () => { for (const s of Object.values(S)) { s.x = s.t; s.v = 0 } }
  const settle = (to) => { half = to; S.ry.t = BASE.ry + to * Math.PI; if (calm) jump(); onSide(((to % 2) + 2) % 2 ? "back" : "front"); wake() }
  const cast = (x, y) => { v2.set((x / w) * 2 - 1, 1 - (y / h) * 2); ray.setFromCamera(v2, cam); const hit = ray.intersectObjects([hero, ...(deck.visible ? [top, sheets] : [])], false)[0]; return hit ? { what: hit.object === hero ? "card" : "deck", at: hit.point } : null }
  const dress = (mats, m, edge) => {
    m.forEach((f, k) => { const M = mats[k]; [M.map, M.normalMap, M.roughnessMap].forEach((t) => t?.dispose()); M.map = tex(f.color, true, an); M.normalMap = f.normal ? tex(f.normal, false, an) : null; M.needsUpdate = true })
    if (edge) { const E = mats[2]; E.map?.dispose(); E.map = tex(edge.canvas, true, 1); E.metalness = edge.metal ? 1 : 0; E.roughness = edge.metal ? 0.24 : 0.7; lit(E, edge.metal ? 1.1 : 0.12); E.needsUpdate = true }
  }
  return {
    size(nw, nh) { if (!nw || !nh) return; w = nw; h = nh; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false); layout(); S.lift.t ||= 0; draw(); wake() },
    theme(dark) { room?.dispose(); room = studio(renderer, dark); env = room.texture; leaf.forEach((m) => lit(m.material, 1.15)); lit(hero.material[2], hero.material[2].metalness ? 1.1 : 0.12); fill.intensity = dark ? 0.8 : 1.15; lamp = dark ? 3.6 : 4.05; floor.material.opacity = dark ? 0.8 : 0.34; floor.material.color.set(dark ? "#050203" : "#4a2412"); pool.material.color.set(dark ? "#ffdccb" : "#ffffff"); pool.material.opacity = dark ? 0.13 : 0.34; wake() },
    /** maps: [ön, arka]; how: "spin" (tasarım değişti, kart dönerken yüz değişir) · "sweep" (kâğıt değişti, ışık üstünden geçer) */
    card(maps, edge, how) {
      const put = () => { dress(hero.material, maps, edge); leaf.forEach((m, k) => { const L = m.material, f = maps[k]; L.alphaMap?.dispose(); m.visible = !!f.metal; m.position.z = m.userData.side * (edge.thick / 2 + 0.002); if (f.metal) { L.color.set(f.foil ?? edge.foil); L.alphaMap = tex(f.metal, false, an); L.normalMap = hero.material[k].normalMap; L.normalScale.set(0.55, 0.55); lit(L, 1.15); L.needsUpdate = true } }); const g = hero.geometry; hero.geometry = body(edge.thick); g.dispose() }
      if (how === "spin" && !calm) { swap = put; S.ry.v += 5; S.ry.t += Math.PI * 2; half += 2 } else put()
      if (how === "sweep" && !calm) { S.lx.v = 9; S.ly.v = -2 }
      wake()
    },
    deck(count, maps) {
      const r = rng("deste"), M = new Matrix4(), Q = new Quaternion(), c = new Color(), one = new Vector3(1, 1, 1); let x = 0, z = 0
      sheets.count = count - 1
      for (let k = 0; k < count - 1; k++) { x = x * 0.9 + r.gauss(0, 0.012); z = z * 0.9 + r.gauss(0, 0.012); M.compose(new Vector3(x, SHEET * (k + 0.5), z), Q.setFromEuler(new Euler(0, r.gauss(0, 0.0035), 0)), one); sheets.setMatrixAt(k, M); sheets.setColorAt(k, c.set("#f0ebe5").multiplyScalar(r.between(0.86, 1))) }
      sheets.instanceMatrix.needsUpdate = true; if (sheets.instanceColor) sheets.instanceColor.needsUpdate = true; sheets.computeBoundingSphere()
      topY = SHEET * (count - 1); core.scale.y = Math.max(0.01, topY); core.position.y = topY / 2; dress(top.material, maps); top.material[0].color.set("#e4e2df"); top.material[2].color.set("#efe8df"); deck.visible = count > 0; wake()
    },
    pick(on) { S.pick.t = on ? 1 : 0; wake() },
    enter() { if (calm) return; S.ry.x = BASE.ry - Math.PI * 0.92; S.rx.x = -1.1; S.lift.x = -5; wake() },
    down(x, y) { const hit = cast(x, y); drag = { x, y, ry: S.ry.x, rx: S.rx.x, hit, moved: 0, t: performance.now(), lx: x, v: 0 }; if (hit?.what !== "deck") S.lift.t = 1; wake(); return hit?.what ?? null },
    move(x, y) {
      S.lx.t = (x / w) * 2 - 1; S.ly.t = 1 - (y / h) * 2 + 0.2
      if (drag) {
        const now = performance.now(), dt = Math.max(1, now - drag.t), nx = (x - drag.lx) * 0.0105; drag.v = drag.v * 0.6 + (nx / dt) * 1000 * 0.4; drag.t = now; drag.lx = x; drag.moved = Math.max(drag.moved, Math.hypot(x - drag.x, y - drag.y))
        if (drag.moved > 4 && drag.hit?.what !== "deck") { S.ry.t = drag.ry + (x - drag.x) * 0.0105; S.rx.t = Math.max(-1.15, Math.min(0.75, drag.rx + (y - drag.y) * 0.007)); S.ry.st = S.rx.st = 700; S.ry.d = S.rx.d = 46 }
      } else { S.px.t = S.lx.t; S.py.t = -S.ly.t; const hit = cast(x, y)?.what ?? null; S.pick.t = hit === "deck" ? 1 : 0; onHover(hit) }
      wake()
    },
    /** Bırakınca hız sürer, kart en yakın yüzüne oturur. Kımıldamadıysa → dokunulan nesne */
    up() {
      if (!drag) return null
      const d = drag; drag = null; S.lift.t = 0; S.ry.st = S.rx.st = 120; S.ry.d = S.rx.d = 17; S.rx.t = BASE.rx
      if (d.moved <= 4) { wake(); return d.hit?.what ?? "empty" }
      if (d.hit?.what !== "deck") { const v = performance.now() - d.t > 90 ? 0 : d.v; S.ry.v = v; settle(Math.round((S.ry.x + v * 0.24 - BASE.ry) / Math.PI)) }
      return null
    },
    flip(to) { if (to && ((half % 2 !== 0) === (to === "back"))) return; settle(half + 1) },
    nudge(dx, dy) { S.ry.v += dx * 3; S.rx.v += dy * 3; wake() },
    zoom(f, x, y, abs) { const hit = x == null ? null : cast(x, y); if (S.zoom.t < 1.05 && (hit || base)) focus.copy(hit?.at ?? base.hero); S.zoom.t = Math.max(1, Math.min(4, abs ? f : S.zoom.t * f)); wake(); return S.zoom.t },
    lens(px) { S.lens.t = narrow ? 0 : px; wake() },
    leave() { S.px.t = S.py.t = 0; S.pick.t = 0; S.lx.t = -0.35; S.ly.t = 0.45; onHover(null); wake() },
    /** Ekrandaki yeri (ışık hedefi ve deneme için) */
    where(what) { const p = (what === "deck" ? deck.position.clone().setY(topY / 2) : base.hero.clone()).project(cam); return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h } },
    /** Yeni kartın ekrandaki kutusu (tuvale göre): TYRO ışığı bütün sahneye değil karta tutar */
    box() {
      if (!base || !hero.material[0].map) return null
      const p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const q = hero.localToWorld(new Vector3((a * W) / 2, (b * H) / 2, 0)).project(cam); return [((q.x + 1) / 2) * w, ((1 - q.y) / 2) * h] }), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys)
      return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
    },
    // dfgLUT: three bu dokuyu sayfa boyunca saklar ve her sahneyi bellekte tutardı
    dispose() { dead = true; cancelAnimationFrame(raf); scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (m) { renderer.properties.get(m).uniforms?.dfgLUT?.value?.dispose(); ["map", "normalMap", "roughnessMap", "alphaMap"].forEach((k) => m[k]?.dispose()); m.dispose() } }) }); room?.dispose(); sheets.dispose(); key.dispose(); scene.clear(); renderer.dispose(); setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss() }) }, // sayfadan çıkınca bağlam hemen kapanır, yenileri birikmez
  }
}
