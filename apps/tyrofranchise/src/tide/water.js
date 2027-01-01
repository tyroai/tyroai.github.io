// Suyun motoru: WebGL2, yalnız bir şey değişince çizer (boşta dönmez). WebGL yoksa aynı veriyi sade 2B lekelerle gösterir.
import { GRACE } from "@/state/index.js"
import { DAYS, FROM, ROWS } from "./field.js"
import { FRAG, VERT } from "./shader.js"

export const rgb = (c) => { if (c.startsWith("#")) { const n = parseInt(c.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255] } const m = c.match(/[\d.]+/g) ?? [0, 0, 0]; return m.slice(0, 3).map((x) => x / 255) }

export function createWater(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "high-performance" })
  if (!gl) return plain(canvas)
  let U, tT, tD, dead = false, sentTex = null, sentVer = -1
  const build = () => {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s }
    const p = gl.createProgram()
    gl.attachShader(p, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(p); gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(p, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    U = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(p, k)) })
    const tex = (unit, filter) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t }
    tT = tex(0, gl.LINEAR); tD = tex(1, gl.NEAREST); sentTex = null
    gl.uniform1i(U.uT, 0); gl.uniform1i(U.uD, 1)
  }
  build()
  let last = null
  const lost = (e) => { e.preventDefault(); dead = true }, back = () => { dead = false; build(); if (last) draw(last) }
  canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", back)

  /** s: { w, h, dpr, now, pd, shore, top, bot, face, gain, dark, flood, phone, sel, colors, tex, day, ver } */
  function draw(s) {
    last = s
    if (dead || !s.w || !s.h) return
    const W = Math.round(s.w * s.dpr), H = Math.round(s.h * s.dpr)
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H }
    gl.viewport(0, 0, W, H)
    if (sentTex !== s.tex || sentVer !== s.ver) {
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, DAYS, ROWS, 0, gl.RGBA, gl.FLOAT, s.tex)
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tD); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, DAYS, 1, 0, gl.RGBA, gl.FLOAT, s.day)
      sentTex = s.tex; sentVer = s.ver
    }
    gl.uniform2f(U.uRes, s.w, s.h)
    for (const [k, v] of [["uDpr", W / s.w], ["uNow", s.now], ["uPd", s.pd], ["uShore", s.shore], ["uTop", s.top], ["uLow", s.low], ["uBot", s.bot], ["uFace", s.face], ["uGain", s.gain], ["uDark", s.dark ? 1 : 0], ["uFlood", s.flood], ["uPhone", s.phone ? 1 : 0], ["uSel", s.sel]]) gl.uniform1f(U[k], v)
    for (const [k, v] of [["uPaper", s.colors.paper], ["uInk", s.colors.ink], ["uLight", s.colors.light], ["uHi", s.colors.hi]]) gl.uniform3f(U[k], ...v)
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  return { draw, free() { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back) } }
}

/** Yedek çizim: her gün × kıyı hücresi bir leke, altta günlük kesit */
function plain(canvas) {
  const g = canvas.getContext("2d"), css = (c, a) => `rgba(${c.map((x) => Math.round(x * 255)).join()},${a})`
  return {
    free() {},
    draw(s) {
      canvas.width = Math.round(s.w * s.dpr); canvas.height = Math.round(s.h * s.dpr)
      g.setTransform(s.dpr, 0, 0, s.dpr, 0, 0); if (s.phone) g.transform(0, 1, 1, 0, 0, 0)
      const L = s.phone ? s.h : s.w, x0 = s.now + s.shore * s.pd, sea = g.createLinearGradient(x0, 0, L, 0)
      sea.addColorStop(0, css(s.colors.ink, 0.03)); sea.addColorStop(1, css(s.colors.ink, 0.15)); g.fillStyle = sea; g.fillRect(x0, 0, L - x0, s.face)
      g.fillStyle = css(s.colors.ink, 0.06); g.fillRect(x0 - GRACE * s.pd, 0, GRACE * s.pd, s.face)
      for (let c = 0; c < DAYS; c++) for (let y = 2; y < ROWS; y += 4) { // riskli öbek renkli ve dolgun, gerisi suyun hafif kabarığı
        const k = (y * DAYS + c) * 4, a = s.tex[k], v = a > 0.05 ? Math.min(1, (s.tex[k + 1] / a) * 1.6) : 0; if (a <= 0.05) continue
        const x = s.now + (c + FROM) * s.pd, yy = s.top + ((s.low - s.top) * y) / ROWS, R = s.pd * (0.55 + v * 0.35), q = g.createRadialGradient(x, yy, 0, x, yy, R), ink = v > 0.34 ? s.colors.light : s.colors.ink, o = v > 0.34 ? 0.16 + v * a * 0.5 : 0.07 + a * 0.08
        q.addColorStop(0, css(ink, o)); q.addColorStop(1, css(ink, 0)); g.fillStyle = q; g.fillRect(x - R, yy - R, R * 2, R * 2)
      }
      for (let c = 0; c < DAYS; c++) { const h = s.day[c * 4] * s.gain, r = s.day[c * 4 + 1] * s.gain, x = s.now + (c + FROM - 0.4) * s.pd; g.fillStyle = css(s.colors.ink, 0.25); g.fillRect(x, s.face - h, s.pd * 0.8, h); g.fillStyle = css(s.colors.light, 0.9); g.fillRect(x, s.face - r, s.pd * 0.8, r) }
    },
  }
}
