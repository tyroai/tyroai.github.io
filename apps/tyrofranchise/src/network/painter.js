// Ressam: levhayı WebGL2 ile çizer. Yalnız kendisine verilen sayıları boyar; veri ve hareket field.js ile model.js'te.
import { SHAPES } from "@/state/index.js"
import { FLOOR, PITCH, X, Y } from "./pins.js"
import { OUT } from "./field.js"
import { BASE, HALO, LAMP, PATH, PIN, SPARK } from "./shaders.js"

const SIDES = 10, SEG = 40, MAX = 96
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 2.2) }
const UNIFORMS = ["uVP", "uDark", "uFloor", "uLight", "uHot", "uInk", "uPaper", "uAsh", "uEye", "uSun", "uPx", "uR", "uLoss", "uDay", "uSize", "uBox", "uTex"]

/** Dönel gövde: halkalar [yarıçap, z seçici, z payı, normal eğimi] → köşe (vec4) + normal (vec3) */
function lathe(rings, sides) {
  const p = [], ix = []
  rings.forEach(([r, z, dz, nz]) => { for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2 + 0.2, nr = Math.sqrt(1 - nz * nz); p.push(Math.cos(a) * r, Math.sin(a) * r, z, dz, Math.cos(a) * nr, Math.sin(a) * nr, nz) } })
  for (let j = 0; j < rings.length - 1; j++) { if (rings[j + 1][4]) continue; for (let k = 0; k < sides; k++) { const a = j * sides + k, b = j * sides + ((k + 1) % sides), c = a + sides, d = b + sides; ix.push(a, b, d, a, d, c) } }
  const last = (rings.length - 1) * sides; for (let k = 1; k < sides - 1; k++) ix.push(last, last + k, last + k + 1)
  return [Float32Array.from(p), Uint16Array.from(ix)]
}

export class Painter {
  static open(canvas) { const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" }); return gl && new Painter(gl, canvas) }
  constructor(gl, canvas) { this.fences = []; this.gl = gl; this.canvas = canvas; this.build() }
  build() {
    this.fences = []
    const { gl } = this, make = ({ vs, fs }) => {
      const p = gl.createProgram()
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s) }
      gl.linkProgram(p); return { p, u: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p, n)])) }
    }
    this.sparkVao = null // bağlam geri gelince eski tampon geçersiz
    this.prog = { pin: make(PIN), lamp: make(LAMP), spark: make(SPARK), path: make(PATH), halo: make(HALO), base: make(BASE) }
    this.pinMesh = this.mesh(lathe([[1, 0, 0, 0], [1, 1, -0.012, 0], [1, 1, -0.012, 0.55, 1], [0.8, 1, 0, 0.94], [0.8, 1, 0, 1, 1]], SIDES), [4, 3])
    this.pinLite = this.mesh(lathe([[1, 0, 0, 0], [1, 1, 0, 0.1], [1, 1, 0, 1, 1]], 6), [4, 3]) // yavaş makinede, hareket sürerken
    this.lampMesh = this.mesh(lathe([[1, 0, 0, 0], [1, 1, 0, 0], [0.9, 1, 0.42, 0.42], [0.62, 1, 0.76, 0.78], [0.26, 1, 0.95, 0.96]], 18), [4, 3])
    const strip = []; for (let k = 0; k <= SEG; k++) strip.push((k / SEG) * 0.98, -1, (k / SEG) * 0.98, 1)
    this.stripMesh = this.mesh([Float32Array.from(strip)], [2]); this.quadMesh = this.mesh([Float32Array.from([-1, -1, 1, -1, -1, 1, 1, 1])], [2])
    this.lampData = this.live(this.lampMesh, [4, 4], MAX); this.pathData = this.live(this.stripMesh, [3, 3, 4], MAX); this.haloData = this.live(this.quadMesh, [4, 2], MAX)
    this.shadow()
  }
  buffer(data, use) { const { gl } = this, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use ?? gl.STATIC_DRAW); return b }
  /** Köşe düzeni: sizes sırasıyla; first konumundan başlar */
  layout(sizes, first, div) { const { gl } = this, step = sizes.reduce((a, b) => a + b) * 4; let o = 0; sizes.forEach((s, k) => { gl.enableVertexAttribArray(first + k); gl.vertexAttribPointer(first + k, s, gl.FLOAT, false, step, o); if (div) gl.vertexAttribDivisor(first + k, 1); o += s * 4 }) }
  mesh([verts, index], sizes) {
    const { gl } = this, vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.buffer(verts); this.layout(sizes, 0)
    if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW) }
    return { vao, slots: sizes.length, count: index?.length ?? verts.length / sizes.reduce((a, b) => a + b) }
  }
  live(mesh, sizes, max) { const { gl } = this, data = new Float32Array(max * sizes.reduce((a, b) => a + b)); gl.bindVertexArray(mesh.vao); const b = this.buffer(data, gl.DYNAMIC_DRAW); this.layout(sizes, mesh.slots, true); return { b, data, n: 0 } }
  setPins(b) {
    const { gl } = this, s = new Float32Array(b.n * 4)
    for (let i = 0; i < b.n; i++) { s[i * 4] = b.px[i]; s[i * 4 + 1] = b.py[i]; s[i * 4 + 2] = b.rim[i]; s[i * 4 + 3] = ((i * 2654435761) >>> 0) / 4294967296 }
    const seat = this.buffer(s); this.pinLive = this.buffer(b.n * OUT * 4, gl.DYNAMIC_DRAW); this.pinN = b.n
    for (const m of [this.pinMesh, this.pinLite]) { gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, seat); this.layout([4], 2, true); gl.bindBuffer(gl.ARRAY_BUFFER, this.pinLive); this.layout([4, 4], 3, true) }
  }
  setSparks(s) {
    const { gl } = this, d = new Float32Array(s.n * 4); for (let i = 0; i < s.n; i++) d.set([s.x[i], s.y[i], s.start[i], s.end[i]], i * 4)
    this.sparkVao ??= gl.createVertexArray(); gl.bindVertexArray(this.sparkVao); this.buffer(d); this.layout([4], 0); this.sparkData = new Float32Array(s.n * 2); this.sparkLive = this.buffer(this.sparkData, gl.DYNAMIC_DRAW); this.layout([2], 1); this.sparkN = s.n
  }
  /** Levhanın kâğıttaki gölgesi: sınırlardan bir kez bulanık basılır */
  shadow() {
    const { gl } = this, box = (this.box = [X(24.6), Y(34.4), X(46.4), Y(42.9)]), W = 1024, H = Math.round((W * (box[3] - box[1])) / (box[2] - box[0])), c = document.createElement("canvas"), q = c.getContext("2d"), k = W / (box[2] - box[0])
    c.width = W; c.height = H
    for (const [blur, dx, dy, a] of [[7, 3, 5, 0.5], [26, 12, 20, 0.5], [60, 22, 38, 0.4]]) {
      q.shadowColor = `rgba(0,0,0,${a})`; q.shadowBlur = blur; q.shadowOffsetX = dx + 4000; q.shadowOffsetY = dy; q.beginPath()
      for (const s of SHAPES) for (const [ring] of s.polys) ring.forEach(([lon, lat], i) => q[i ? "lineTo" : "moveTo"]((X(lon) - box[0]) * k - 4000, (box[3] - Y(lat)) * k))
      q.fill()
    }
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    this.tex = t
  }
  theme(c, dark) { this.c = Object.fromEntries(Object.entries(c).map(([k, v]) => [k, rgb(v)])); this.dark = dark ? 1 : 0 }
  resize(w, h, dpr) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); this.w = w; this.h = h; this.dpr = dpr }

  /** f: { cam, sun, field, day, loss, paths: [[…10]], halo, spark (px), lite } */
  draw(f) {
    const { gl, c } = this, use = (n) => {
      const { p, u } = this.prog[n]; gl.useProgram(p)
      gl.uniformMatrix4fv(u.uVP, false, f.cam.m); gl.uniform1f(u.uDark, this.dark); gl.uniform1f(u.uFloor, FLOOR); gl.uniform3fv(u.uLight, c.light); gl.uniform3fv(u.uHot, c.hot); gl.uniform3fv(u.uInk, c.ink); gl.uniform3fv(u.uPaper, c.paper); gl.uniform3fv(u.uAsh, c.ash); gl.uniform3fv(u.uEye, f.cam.eye); gl.uniform3fv(u.uSun, f.sun); gl.uniform2f(u.uPx, 2 / this.w, 2 / this.h); gl.uniform1f(u.uLoss, f.loss)
      return u
    }
    const fill = (d, rows) => { d.n = Math.min(MAX, rows.length); for (let i = 0; i < d.n; i++) d.data.set(rows[i], i * rows[i].length); if (d.n) { gl.bindBuffer(gl.ARRAY_BUFFER, d.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.data, 0, d.n * rows[0].length) } return d.n }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST)
    let u = use("base"); gl.uniform4fv(u.uBox, this.box); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.uniform1i(u.uTex, 0); gl.bindVertexArray(this.quadMesh.vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true)
    const mesh = f.lite ? this.pinLite : this.pinMesh
    u = use("pin"); gl.uniform1f(u.uR, PITCH * 0.468); gl.bindVertexArray(mesh.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.pinLive); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.field.out)
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, this.pinN)
    const L = f.field.L, tall = L.filter((l) => l.h > 0.004)
    // Hale lambanın arkasında: ışık yayılır, tüp keskin kalır
    gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.depthMask(false)
    use("halo"); gl.bindVertexArray(this.quadMesh.vao)
    const k = fill(this.haloData, tall.filter((l) => l.lit > 0.02).map((l) => [l.cx, l.cy, l.base + l.tall, f.halo * (0.5 + 0.8 * l.h) * (1 + l.flash * 1.4), Math.min(1, l.lit * (this.dark ? 0.55 : 0.62)), 0]))
    if (k) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k)
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthMask(true)
    u = use("lamp"); gl.bindVertexArray(this.lampMesh.vao)
    const n = fill(this.lampData, tall.map((l) => [l.cx, l.cy, l.base - 0.02, l.tall, l.rad, l.g + l.flash, Math.max(l.dim, l.off), l.hot]))
    if (n) gl.drawElementsInstanced(gl.TRIANGLES, this.lampMesh.count, gl.UNSIGNED_SHORT, 0, n)

    gl.enable(gl.BLEND); gl.depthMask(false); gl.disable(gl.CULL_FACE)
    if (f.paths.length) { use("path"); gl.bindVertexArray(this.stripMesh.vao); const k = fill(this.pathData, f.paths); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, this.stripMesh.count, k) }
    if (this.sparkN) { u = use("spark"); gl.uniform1f(u.uDay, f.day); gl.uniform1f(u.uSize, f.spark * this.dpr); gl.bindVertexArray(this.sparkVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.sparkLive); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.sparkData); gl.drawArrays(gl.POINTS, 0, this.sparkN) }
    gl.depthMask(true); this.fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)); gl.flush()
  }
  /** Ekran kartı geride mi: iki kare birikmişse yenisi sıraya konmaz (hareket sürer, kare atlanır) */
  behind() { const { gl } = this; while (this.fences.length && (gl.isContextLost() || gl.getSyncParameter(this.fences[0], gl.SYNC_STATUS) === gl.SIGNALED)) gl.deleteSync(this.fences.shift()); return this.fences.length >= 2 }
  /** Sayfadan çıkınca ekran kartını hemen bırak (tuval yerindeyse yeni sahne aynı bağlamı kullanır) */
  close() { setTimeout(() => { if (!this.canvas.isConnected) this.gl.getExtension("WEBGL_lose_context")?.loseContext() }, 50) }
}
