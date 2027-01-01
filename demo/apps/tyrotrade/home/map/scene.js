// Haritanın 3B tarafı, tek tuvalde iki sahne: dünya (world.js) ve olay yeri (place.js). Ayrı paket: sayfa beklemez, inince belirir.
import { NeutralToneMapping, PCFShadowMap, WebGLRenderer } from "three"
import { studio } from "./models.js"
import { Place } from "./place.js"
import { World } from "./world.js"
export { dry, high } from "./land.js"
export { climb, tallAt as tall } from "./world.js"

export class Stage {
  /** ready(hata?): dünya resmi inip ilk kare çizilebilir olunca */
  constructor(canvas, { phone, ready }) {
    const gl = (this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.debug.checkShaderErrors = import.meta.env.DEV; gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.toneMapping = NeutralToneMapping; gl.setClearColor("#2a87af")
    this.env = studio(gl); this.size = [0, 0]; this.phone = phone; gl.shadowMap.autoUpdate = false; this.world = new World(gl, this.env, { phone, ready })
  }
  fit(w, h) { if (this.size[0] !== w || this.size[1] !== h) { this.gl.setSize(w, h, false); this.size = [w, h] } }
  theme(dark) { this.dark = dark; this.gl.setClearColor(dark ? "#081a2c" : "#2a87af"); this.world.theme(dark); this.place?.theme(dark) }
  /** Her kare: bkz. world.js › frame */
  frame(v, w, h, ...rest) { this.fit(w, h); this.world.frame(v, w, h, ...rest) }
  /** Bilgisayar yetişemiyor: çizim bir basamak incelir, sonra öyle kalır */
  lighten() { const r = this.gl.getPixelRatio(); this.world.lighten(); if (r > 1) { this.gl.setPixelRatio(r > 1.5 ? 1.5 : r > 1.25 ? 1.25 : 1); this.size = [0, 0] } }
  /** Olay yerine iner. spec: place.js › set · null: dünyaya döner */
  enter(spec, onMove) {
    const was = this.world.off; this.world.off = Boolean(spec)
    if (!spec) { this.place?.stop(); if (was) this.world.redraw(); return null }
    this.open()
    this.place.onMove = onMove; this.place.set(spec); this.place.start(); return this.place
  }
  /** Boş anda: dünyanın yakın hâli, sonra en acil olay yeri parça parça kurulur */
  warm(spec) { const P = () => this.place && !this.place.on && this.place; this.world.warm(spec ? [() => this.open(), () => P() && P().set(spec), () => P() && this.gl.compile(P().scene, P().cam)] : []) }
  open() { if (!this.place) { this.place = new Place(this.gl, { phone: this.phone }); this.place.theme(this.dark) } return this.place }
  close() { this.place?.close(); this.world.close(); this.env.dispose(); const gl = this.gl; gl.dispose(); setTimeout(() => gl.domElement.isConnected || gl.forceContextLoss(), 0) }
}
