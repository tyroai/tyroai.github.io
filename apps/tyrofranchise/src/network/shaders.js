// Gölgelendiriciler. Renk uzayı doğrusal; açık temada ışık kâğıdı boyar (çarpma), koyu temada üstüne eklenir.
const HEAD = `#version 300 es
precision highp float;
uniform mat4 uVP; uniform float uDark, uFloor, uLoss; uniform vec3 uLight, uHot, uInk, uPaper, uAsh, uEye, uSun; uniform vec2 uPx;
`
const IO = (io, body) => `${HEAD}${io}\n${body}`

/** İğneler: her örnek bir iğne */
export const PIN = {
  vs: IO(`layout(location=0) in vec4 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 iP; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB;
uniform float uR; out vec3 vN, vW; out vec4 vA, vB; out float vRim, vTop, vR;`, `
void main(){ float z = mix(uFloor, iA.x + aP.w, aP.z); vW = vec3(iP.xy + aP.xy * uR, z); vN = aN; vA = iA; vB = iB; vRim = iP.z; vR = iP.w; vTop = aP.z; gl_Position = uVP * vec4(vW, 1.); }`),
  fs: IO(`in vec3 vN, vW; in vec4 vA, vB; in float vRim, vTop, vR; out vec4 o;`, `
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vW);
  float down = max(0., vA.x - vW.z), side = 1. - N.z;
  float occ = mix(exp(-down * 11.), .34 + .66 * exp(-down * 2.4), vRim);
  occ = mix(1., occ, step(.02, down)) * (1. - .62 * clamp(vB.y, 0., 1.)) * (1. + .1 * clamp(-vB.y, 0., 1.));
  float sun = max(0., dot(N, uSun)) * (1. - vB.x * .82), sky = .5 + .5 * N.z;
  vec2 dir = vA.zw; float far = length(dir), E = vA.y;
  float lit = E * (.3 + .35 * N.z) + max(0., dot(N.xy, dir)) * 1.25;
  lit *= mix(1., occ, .75);
  vec3 H = normalize(uSun + V); float gloss = pow(max(0., dot(N, H)), 42.) * (1. - vB.x), pit = 1. - .72 * smoothstep(.03, .5, -vA.x);
  vec3 col;
  if (uDark > .5) {
    vec3 stone = vec3(.0155, .0150, .0205) * (.86 + .28 * vR);
    col = stone * (sky * .8 + sun * 2.1) * occ * pit + vec3(.5, .52, .66) * gloss * .05 * occ * pit;
    vec3 L = uLight * lit * 1.15 + uHot * lit * lit * .5;
    col += L * (.40 + .1 * vR);
    col = col / (1. + col * .5);
    col = mix(col, uPaper * 1.05, vB.z * .72);
    col += uLight * vB.w * .04 * (.4 + N.z);
  } else {
    vec3 clay = vec3(.905, .9, .925) * (.975 + .04 * vR);
    vec3 shadeTint = mix(vec3(.60, .585, .69), vec3(1.), clamp(sky * .52 + sun * .74, 0., 1.));
    col = clay * shadeTint * mix(vec3(.30, .27, .38), vec3(1.), occ) + gloss * .10 * occ;
    col *= mix(vec3(.40, .37, .50), vec3(1.), pit);
    float k = 1. - exp(-lit * 2.5);
    col *= mix(vec3(1.), uLight * 1.05 + vec3(.20, .03, .09), k * .9);
    col += (uHot * .5 + .12) * smoothstep(.5, 2.2, lit) * .55 * N.z;
    col = mix(col, uPaper * (.90 + .10 * N.z * occ), vB.z * .74);
    col = mix(col, col * mix(vec3(1.), uLight + .5, .5), vB.w * .22);
  }
  o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
}`) }

/** Lambalar: ışık dolu cam çubuk. iL: taban x,y,z, boy · iG: yarıçap, parlaklık, sönük, vurgu */
export const LAMP = {
  vs: IO(`layout(location=0) in vec4 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 iL; layout(location=3) in vec4 iG; out vec3 vN, vW; out vec4 vG; out float vT;`, `
void main(){ float r = iG.x; vec3 p = vec3(iL.xy + aP.xy * r, iL.z + aP.z * max(iL.w, r) + aP.w * r); vW = p; vN = aN; vG = iG; vT = aP.z; gl_Position = uVP * vec4(p, 1.); }`),
  fs: IO(`in vec3 vN, vW; in vec4 vG; in float vT; out vec4 o;`, `
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vW); float face = max(0., dot(N, V)), g = vG.y, rim = pow(1. - face, 2.2);
  vec3 H = normalize(uSun + V); float gloss = pow(max(0., dot(N, H)), 60.);
  float fill = smoothstep(-.15, .7, vT);
  vec3 off = uDark > .5 ? vec3(.085, .083, .10) + vec3(.30, .29, .34) * rim : mix(vec3(.030, .028, .04), vec3(.17, .16, .22), rim);
  off *= .6 + .8 * max(0., dot(N, uSun));
  // Tüpün çeperi erguvan, içi büyüdükçe akkor: parlaklık = büyüme
  float heat = pow(face, mix(5., 1.7, g)) * mix(.25, 1., g) * (.45 + .55 * fill);
  vec3 wall = uLight * (uDark > .5 ? .42 + .75 * g : .80 + .25 * g), on = mix(wall, mix(uHot, vec3(1.), .25 + .6 * g), heat);
  vec3 col = mix(off, on, clamp(g * 3., 0., 1.));
  col = mix(col, uAsh * (.5 + .6 * max(0., dot(N, uSun))) + .12 * rim, uLoss);
  col += gloss * (uDark > .5 ? .35 : .55) + uHot * vG.w * .25;
  col = mix(col, uPaper, vG.z * .82);
  o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
}`) }

/** Kıvılcımlar: her nokta bir işletme. Kendi gününde parlar, süresi bitince küle döner */
export const SPARK = {
  vs: IO(`layout(location=0) in vec4 iS; layout(location=1) in vec2 iD; uniform float uDay, uSize; out vec4 vC; `, `
void main(){
  float age = uDay - iS.z, gone = uDay - iS.w, alive = step(0., age) * step(gone, 0.), dying = step(0., gone) * exp(-gone / 24.) * step(0., age);
  float born = alive * exp(-age / 9.);
  gl_Position = uVP * vec4(iS.xy, iD.x + .012 + dying * .1 * (1. - exp(-gone / 24.)), 1.);
  float show = mix(alive, dying * 1.5 + alive * .12, uLoss);
  gl_PointSize = max(1., uSize * (1. + born * 1.9 + dying * uLoss * 1.4)) * step(.01, show + dying);
  vec3 c = mix(uDark > .5 ? mix(uLight, uHot, .75) : uLight, uHot, born * .5);
  vC = mix(vec4(c, show * (uDark > .5 ? .85 : .9)), vec4(uAsh, dying * .85), step(.001, dying) * step(alive, .5)); vC.a *= 1. - iD.y * .94;
}`),
  fs: IO(`in vec4 vC; out vec4 o;`, `
void main(){ vec2 q = gl_PointCoord * 2. - 1.; float d = dot(q, q), a = vC.a * smoothstep(1., .5, d); if (a < .01) discard; vec3 c = mix(vC.rgb, vec3(1., .96, .98), (1. - smoothstep(.0, .5, d)) * .85 * (1. - uLoss)); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); o = vec4(c * a, a * mix(1., .55, uDark)); }`) }

/** Işık yolları: merkezden bayiye kavis. iA: baş, iB: uç, iC: kalınlık px, saydamlık, darbe yeri, darbe gücü */
export const PATH = {
  vs: IO(`layout(location=0) in vec2 aT; layout(location=1) in vec3 iA; layout(location=2) in vec3 iB; layout(location=3) in vec4 iC; out float vT, vS; out vec4 vC;
vec3 at(float t){ float d = length(iB.xy - iA.xy); return mix(iA, iB, t) + vec3(0., 0., t * (1. - t) * (.5 + d * .34)); }`, `
void main(){ vec4 a = uVP * vec4(at(aT.x), 1.), b = uVP * vec4(at(aT.x + .02), 1.); vec2 d = normalize((b.xy / b.w - a.xy / a.w) / uPx + 1e-6), n = vec2(-d.y, d.x);
  gl_Position = a + vec4(n * aT.y * (iC.x * .5 + 1.) * uPx * a.w, 0., 0.); vT = aT.x; vS = aT.y; vC = iC; }`),
  fs: IO(`in float vT, vS; in vec4 vC; out vec4 o;`, `
void main(){ float w = vC.x * .5 + 1., e = smoothstep(w, w - 1.2, abs(vS) * w), wave = exp(-pow((vT - vC.z) * 9., 2.)) * vC.w, tail = vC.w * .5 * smoothstep(vC.z - .55, vC.z, vT) * step(vT, vC.z);
  float a = e * (vC.y * (.25 + .75 * vT * vT) + wave + tail); vec3 c = mix(uLight, uHot, uDark > .5 ? .35 + wave : wave * .5); a = min(a, 1.);
  o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) * a, a * mix(1., .3, uDark)); }`) }

/** Hale: lambanın havaya yayılan ışığı */
export const HALO = {
  vs: IO(`layout(location=0) in vec2 aQ; layout(location=1) in vec4 iH; layout(location=2) in vec2 iK; out vec2 vQ; out vec2 vK;`, `
void main(){ vec4 p = uVP * vec4(iH.xyz, 1.); gl_Position = p + vec4(aQ * iH.w * uPx * p.w, 0., 0.); vQ = aQ; vK = iK; }`),
  fs: IO(`in vec2 vQ; in vec2 vK; out vec4 o;`, `
void main(){ float d = length(vQ); if (d > 1.) discard; float a = (pow(1. - d, 2.4) * .85 + exp(-d * d * 40.) * .4) * vK.x; vec3 c = mix(uLight, uHot, uDark > .5 ? .2 : .30); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); a = min(a, 1.); o = vec4(c * a, a * mix(1., .25, uDark)); }`) }

/** Zemin: levhanın kâğıda düşen gölgesi */
export const BASE = {
  vs: IO(`layout(location=0) in vec2 aQ; uniform vec4 uBox; out vec2 vU;`, `void main(){ vU = aQ * .5 + .5; gl_Position = uVP * vec4(mix(uBox.xy, uBox.zw, vU), uFloor, 1.); }`),
  fs: IO(`in vec2 vU; uniform sampler2D uTex; out vec4 o;`, `void main(){ float a = texture(uTex, vU).a; o = vec4(mix(vec3(.10, .08, .16), vec3(0.), uDark) * a, a) * mix(.5, .85, uDark); }`) }
