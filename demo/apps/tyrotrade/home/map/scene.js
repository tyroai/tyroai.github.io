// Haritanın 3B tarafı, tek tuvalde iki sahne: dünya (world.js) ve olay yeri (place.js). Ayrı paket: sayfa beklemez, inince belirir.
import { NeutralToneMapping, PCFShadowMap, WebGLRenderer } from "three"
import { studio } from "./models.js"
import { Place } from "./place.js"
import { World } from "./world.js"
export { dry } from "./land.js"
export { topOf } from "./world.js"

export class Stage {
  /** ready(hata?): dünya resmi inip ilk kare çizilebilir olunca */
  constructor(canvas, { phone, ready }) {
    const gl = (this.gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.shadowMap.enabled = true; gl.shadowMap.type = PCFShadowMap; gl.toneMapping = NeutralToneMapping; gl.setClearColor("#2a87af")
    this.env = studio(gl); this.size = [0, 0]; this.phone = phone; gl.shadowMap.autoUpdate = false; this.world = new World(gl, this.env, { phone, ready })
  }
  fit(w, h) { if (this.size[0] !== w || this.size[1] !== h) { this.gl.setSize(w, h, false); this.size = [w, h] } }
  theme(dark) { this.dark = dark; this.gl.setClearColor(dark ? "#081a2c" : "#2a87af"); this.world.theme(dark); this.place?.theme(dark) }
  draw(v, w, h, set, zone) { this.fit(w, h); if (this.world.zone !== zone) this.world.place(zone); this.world.draw(v, w, h, set) }
  /** Olay yerine iner. spec: place.js › set · null: dünyaya döner */
  enter(spec, onMove) {
    this.world.off = Boolean(spec)
    if (!spec) { this.place?.stop(); return null }
    if (!this.place) { this.place = new Place(this.gl, { phone: this.phone }); this.place.theme(this.dark) }
    this.place.onMove = onMove; this.place.set(spec); this.place.start(); return this.place
  }
  close() { this.place?.close(); this.world.close(); this.env.dispose(); const gl = this.gl; gl.dispose(); setTimeout(() => gl.domElement.isConnected || gl.forceContextLoss(), 0) }
}
