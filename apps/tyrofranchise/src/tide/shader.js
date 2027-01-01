// Su: kıyının havadan görünüşü ve ön kesiti. Her gün bir dalga; boyu o günün tutarı, boyası kaçma riski.
// Kürenin soluna geçen dalga ıslak kumda göl olur (hoşgörü süresince kurtarılabilir), sonra çukur kalır (kayıp).
import { GRACE } from "@/state/index.js"

export const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`

export const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uDpr, uNow, uPd, uShore, uTop, uLow, uBot, uFace, uGain, uDark, uFlood, uPhone, uSel;
uniform vec3 uPaper, uInk, uLight, uHi;
uniform sampler2D uT, uD;
out vec4 o;
const float FROM = -21., DAYS = 67., GRACE = ${GRACE}.; // GRACE: kumun ıslak kaldığı gün sayısı

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
// field.js'teki warp ile aynı
float warp(vec2 p) { return .3 * sin(p.y * .0105 + .6) + .17 * sin(p.y * .027 + p.x * .0045 + 2.1) + .08 * sin(p.y * .061 - p.x * .008); }
vec4 T(float k, float v) { return k < FROM || k > FROM + DAYS - 1. ? vec4(0.) : texture(uT, vec2((k - FROM + .5) / DAYS, clamp(v, .002, .998))) * smoothstep(-.045, .02, v) * smoothstep(1.06, .99, v); }
vec4 D(float u) { // günlük toplam, güne yumuşak otururur
  vec4 s = vec4(0.); float k0 = floor(u + .5), w = 0.;
  for (int i = -1; i <= 1; i++) { float k = k0 + float(i), g = exp(-3.6 * (u - k) * (u - k)); s += g * (k < FROM || k > FROM + DAYS - 1. ? vec4(0.) : texelFetch(uD, ivec2(int(k - FROM), 0), 0)); w += g; }
  return s / max(w, .6);
}
// Dalganın kesiti: kıyıya bakan yüzü dik, sırtı uzun
float crest(float s) { return s < 0. ? exp(-s * s * 9.) : exp(-s * s * 3.); }
struct Sea { float h; float a; float dye; float sel; float ln; };
Sea sea(vec2 p) {
  float u = (p.x - uNow) / uPd + warp(p), v = (p.y - uTop) / (uLow - uTop), k0 = floor(u + .5);
  Sea r = Sea(0., 0., 0., 0., 0.);
  for (int i = -1; i <= 1; i++) {
    float k = k0 + float(i), s = u - k, w = crest(s), wide = exp(-s * s * .95);
    vec4 t = T(k, v) * smoothstep(uShore - .8, uShore + .2, k) * uFlood;
    float calm = (uDark > .5 ? .26 : .2) * smoothstep(.2, .85, noise(vec2(k * 3.17 + 2.4, p.y * .0085 + k * .6))) * smoothstep(uShore - .2, uShore + 2.4, k);
    r.h += (t.r * .95 + calm) * w; r.a += t.r * w; r.ln += (t.r * 1.1 + calm * .55) * exp(-(s + .05) * (s + .05) * 420.); r.dye += t.g * wide; r.sel += t.a * wide;
  }
  return r;
}
// Islak kum: açık kalanlar göl (r: derinlik, g: boya), kaçanlar çukur (b)
vec4 shoreMarks(vec2 p) {
  float u = (p.x - uNow) / uPd + warp(p), v = (p.y - uTop) / (uLow - uTop), k0 = floor(u + .5); vec4 r = vec4(0.);
  for (int i = -1; i <= 1; i++) {
    float k = k0 + float(i), s = u - k, w = exp(-s * s * 4.2), dry = 1. - smoothstep(uShore - .8, uShore + .2, k), old = 1. - smoothstep(uShore - GRACE - 1.4, uShore - GRACE - .4, k);
    vec4 t = T(k, v) * dry * uFlood;
    r += vec4(t.r * (1. - old), t.g * (1. - old), t.b + t.g * old, t.a) * w;
  }
  return r;
}
vec3 lightDir() { vec3 L = normalize(vec3(-.62, -.5, .62)); return uPhone > .5 ? L.yxz : L; }

void main() {
  vec2 q = gl_FragCoord.xy / uDpr; q.y = uRes.y - q.y;
  vec2 p = uPhone > .5 ? q.yx : q;                              // telefonda kum üstte, deniz aşağıda
  float u = (p.x - uNow) / uPd + warp(p), d = u - uShore;       // d: kıyıdan kaç gün
  vec3 L = lightDir(); vec3 H = normalize(L + vec3(0, 0, 1));
  float grain = noise(q * 1.7) * .6 + noise(q * .8 + 9.) * .4;
  vec3 col = uPaper; float alpha = 0.;                           // kuru kum = kâğıdın kendisi
  float Z = uPd * .62;                                           // kabartının yüksekliği

  if (d > -.02) {
    // ── Deniz ──
    Sea c = sea(p), cx = sea(p + vec2(1.2, 0)), cy = sea(p + vec2(0, 2.));
    vec2 g = vec2(cx.h - c.h, (cy.h - c.h) * .5) / vec2(1.2, 2.) * Z;
    vec2 k1 = p * vec2(.045, .016), k2 = p * vec2(.17, .06) + 40.;     // rüzgârın ince izi
    g += vec2(noise(k1 + vec2(.08, 0)) - noise(k1 - vec2(.08, 0)), 0.) * .34 * smoothstep(0., 4., d) + vec2(noise(k2 + vec2(.1, 0)) - noise(k2 - vec2(.1, 0)), 0.) * .1;
    vec3 n = normalize(vec3(-g, 1.));
    float lit = dot(n, L), spec = pow(max(dot(n, H), 0.), 130.), depth = smoothstep(0., 36., d), dyeC = clamp(c.dye * .86, 0., 1.);
    if (uDark < .5) {
      vec3 water = mix(mix(uPaper, vec3(.972, .953, .966), smoothstep(0., 2.5, d)), vec3(.893, .85, .89), depth);
      float s = clamp((lit - L.z) * .95, -.55, .4);
      col = s < 0. ? mix(water, vec3(.56, .43, .53), -s * (.5 + .5 * dyeC)) : mix(water, vec3(1.), s * 1.9);
      vec3 pig = mix(uLight, uLight * .5, clamp(-s * 1.7 + dyeC * .12, 0., 1.)); pig = mix(pig, uHi, clamp(s * 2.2 + (1. - dyeC) * .28, 0., .9));
      col = mix(col, pig, pow(dyeC, .98) * .96);
      col += vec3(1.) * spec * .55;
    } else {
      vec3 water = mix(uPaper * .92, vec3(.064, .053, .078), smoothstep(-.2, 5., d)) + uLight * .085 * exp(-max(d, 0.) * .42);
      float s = clamp((lit - L.z) * 1.1, -.5, .6);
      col = water + vec3(.34, .29, .36) * max(s, 0.) * (.62 + c.a) - .05 * max(-s, 0.);
      vec3 glow = mix(uLight * .42, uLight, smoothstep(.05, .7, dyeC)); glow = mix(glow, uHi, clamp(s * 1.7 + c.a * dyeC * .3, 0., .9));
      col = mix(col, glow, pow(dyeC, 1.15) * (.55 + .45 * clamp(s * 1.6 + .5, 0., 1.)));
      float spark = smoothstep(.8, .92, noise(p * vec2(.7, .46))) * smoothstep(.3, .85, dyeC) * clamp(.3 + s * 2.4, 0., 1.);
      col += uHi * spark * .5 + vec3(1., .95, .98) * spec * .3;
    }
    // Köpük: dalganın tepesinde ve kıyıda dantel
    float lace = fbm(p * vec2(.12, .085)), top = smoothstep(.62, 1., c.a) * smoothstep(.5, .74, lace + .14 * c.a);
    vec3 foam = uDark > .5 ? mix(vec3(.8), uHi, .3) : vec3(1.);
    col = mix(col, foam, top * (uDark > .5 ? .22 : .5));
    float px = d * uPd, run = 4. + 15. * noise(vec2(p.y * .021, 3.)) + 3. * noise(vec2(p.y * .13, 8.)), edge = smoothstep(run + 5., run * .25, px) * smoothstep(.36, .66, lace + .34 * (1. - px / run)), rim = smoothstep(2.2, .5, abs(px - .8));
    float run2 = run + 9. + 12. * noise(vec2(p.y * .017, 23.)), arc = smoothstep(1.7, .2, abs(px - run2)) * smoothstep(.36, .6, noise(vec2(p.y * .03, 31.)));
    col = mix(col, foam, max(max(edge, arc * .7) * (uDark > .5 ? .22 : .95), rim * (uDark > .5 ? .8 : 1.)) * uFlood);
    float line = c.ln * smoothstep(.3, .62, noise(p * vec2(.03, .045) + 71.)); // tepedeki ince ışık
    col = mix(col, foam, clamp(line * (uDark > .5 ? .5 : .42 + .5 * clamp(c.dye, 0., 1.)), 0., .92));
    if (uSel > .01) { float m = clamp(c.sel * 1.6, 0., 1.); col = mix(mix(col, uPaper, uSel * (uDark > .5 ? .5 : .46)), col + (uDark > .5 ? uLight * .1 : vec3(0.)), m); }
    alpha = smoothstep(-.02, .06, d);
  } else {
    // ── Kum ──
    float hi7 = d + GRACE + .22 * sin(p.y * .045) + .12 * sin(p.y * .11 + 1.), wet = smoothstep(-.12, .55, hi7), near = smoothstep(-2.6, 0., d);
    float rip = sin((p.x + 6. * noise(p * .02) * 3.) * .62 + noise(p * vec2(.03, .012)) * 9.) * .5 + .5;
    vec4 m = shoreMarks(p), mx = shoreMarks(p + vec2(1.5, 0)), my = shoreMarks(p + vec2(0, 1.5));
    vec2 gc = vec2(mx.b - m.b, my.b - m.b) / 1.5 * uPd * .8;
    float shade = 0.;
    // kurumuş kumun ince dalgası ve çukurların gölgesi
    float soak = smoothstep(-GRACE - .2, 0., d), sheen = wet * smoothstep(.46, .78, noise(vec2(p.x * .03 + 7., p.y * .011)) * .55 + noise(vec2(p.x * .012, p.y * .05)) * .45) * (.35 + .65 * soak);
    vec3 nn = normalize(vec3(gc, 1.)); float cl = dot(nn, L) - L.z;
    float ink = (1. - wet) * (.012 * rip + .02 * grain * grain) + wet * (.03 + .135 * soak * soak + .03 * near + .02 * grain);
    float pit = smoothstep(.15, .27, m.b), brim = smoothstep(.07, .15, m.b) - pit; ink += max(-cl, 0.) * .3 + pit * (.07 + .1 * smoothstep(.6, .2, m.b)); float white = max(cl, 0.) * (uDark > .5 ? .16 : .8) + brim * (uDark > .5 ? .07 : .9) * clamp(.5 + cl * 6., 0., 1.) + sheen * (uDark > .5 ? .09 : .24);
    ink *= uFlood;
    // köpüğün bıraktığı çizgi: suyun en son çıktığı yer
    float tide = smoothstep(.13, .0, abs(hi7 - .1 - .12 * noise(p * vec2(.1, .09)))) * smoothstep(.36, .62, noise(p * vec2(.3, .22)) + .12);
    ink += tide * .13 * uFlood;
    col = uDark > .5 ? mix(uPaper, vec3(0.), min(.9, ink * 2.2)) : mix(uInk, vec3(.30, .15, .26), wet); alpha = uDark > .5 ? 1. : ink;
    if (uDark > .5) { col += mix(vec3(.05, .046, .058), uLight * .2, soak * .5) * wet * (.35 + soak) * uFlood + white * vec3(.5) + vec3(.014) * rip * (1. - wet) + tide * .07; col = mix(uPaper, col, max(wet, .55)); }
    else if (white > .001) { float w2 = clamp(white, 0., 1.); col = mix(col, vec3(1.), w2 / max(w2 + alpha, .001)); alpha = max(alpha, w2 * .9); }
    // göller: hâlâ su var
    float P = m.r, gx = mx.r - P, gy = my.r - P, pool = smoothstep(.17, .235, P + .035 * (noise(p * .16) - .5)), lip = smoothstep(.11, .19, P) - pool;
    if (pool > .001 || lip > .001) {
      float q2 = clamp(m.g / max(P, .02), 0., 1.), rimL = clamp(dot(normalize(vec2(gx, gy) + 1e-5), -L.xy) , -1., 1.), wall = smoothstep(.5, .2, P);
      vec3 body = uDark > .5 ? mix(vec3(.10, .085, .115), uLight * .95, .22 + .78 * q2) : mix(vec3(.83, .79, .825), uLight, .1 + .86 * q2);
      body = mix(body, uHi, wall * max(rimL, 0.) * .55); body *= 1. - wall * max(-rimL, 0.) * .42;
      body += vec3(1.) * smoothstep(.63, .72, noise(p * vec2(.07, .05) + 3.) ) * .3 * smoothstep(.3, .5, P);
      float a2 = max(pool, lip * .22) * uFlood; vec3 pc = mix(uDark > .5 ? vec3(0.) : uInk, body, pool);
      if (uSel > .01) pc = mix(mix(pc, uPaper, uSel * .5), pc, clamp(m.a * 2.4, 0., 1.));
      col = mix(col, pc, a2 / max(a2 + alpha * (1. - a2), .001)); alpha = a2 + alpha * (1. - a2);
    }
  }

  // ── Ön kesit: kumun üstündeki su sütunu, günün tutarı kadar yüksek ──
  vec4 day = D(u) * uFlood; float ground = uBot + 12.;
  float bed = d < 0. ? ground : mix(ground, uFace - 9., 1. - exp(-d / 8.));
  float open = day.r * uGain, risk = day.g * uGain * 1.25, late = d < 0. && d > -GRACE - .6 ? 1. : 0.;
  float gone = d < -GRACE - .4 ? day.g * uGain * .7 : 0.;
  float level = d < 0. ? ground : ground - 3. - open;
  if (d < 0.) bed += late * min(open * .95, uFace - ground - 12.) + min((day.b * uGain * .55 + gone) , uFace - ground - 12.);
  float surf = min(level, bed), y = p.y;
  if (y > surf - 1. && y < uFace) {
    float cover = smoothstep(surf - 1., surf, y);
    vec3 f; float down = (y - surf) / max(uFace - surf, 1.);
    if (y < bed) {
      if (d < 0. && late < .5) { cover = 0.; f = col; } else {
        float ratio = clamp(day.g / max(day.r, .015), 0., 1.), body = clamp(ratio * 2.6, 0., 1.), inRisk = d < 0. ? 1. : smoothstep(1.2, -1.2, (ground - 3. - risk) - y);
        float streak = noise(vec2(p.x * .09 + y * .05, y * .012)) * .5 + noise(vec2(p.x * .33, y * .02)) * .5;
        vec3 clear = uDark > .5 ? mix(vec3(.17, .15, .19), vec3(.055, .048, .066), down) : mix(vec3(.955, .935, .95), vec3(.80, .765, .81), down);
        vec3 tint = uDark > .5 ? mix(uLight * 1.02, uLight * .34, down) : mix(mix(uLight, uHi, .3), uLight * .78, down);
        float fall = d < 0. ? 1. : mix(1., .16, smoothstep(0., 1., (y - (ground - 3. - risk)) / max(uFace - ground, 1.)));
        f = mix(clear, tint, inRisk * (.06 + .94 * body) * fall) * (1. + (streak - .5) * (uDark > .5 ? .42 : .16));
        f = mix(f, uDark > .5 ? mix(vec3(.8), uHi, .5) : vec3(1.), smoothstep(2.6, .6, y - surf) * .92);
        f = mix(f, uDark > .5 ? vec3(0.) : uLight * .4, smoothstep(5., 0., bed - y) * .16);
        if (uSel > .01) f = mix(mix(f, uPaper, uSel * .5), f, clamp(day.a / max(day.r, .01) * 2.5, 0., 1.));
      }
    } else {
      float in2 = y - bed, strata = noise(vec2(p.x * .012, y * .32 + p.x * .002)) , wetF = smoothstep(-GRACE - .4, -GRACE + 1.5, d);
      vec3 s1 = uDark > .5 ? vec3(.135, .128, .145) : vec3(.918, .906, .914), s2 = uDark > .5 ? vec3(.082, .078, .092) : vec3(.845, .828, .842);
      f = mix(s1, s2, wetF) + (strata - .5) * (uDark > .5 ? .035 : .05) + (grain - .5) * .035;
      f = mix(f, uDark > .5 ? vec3(.3, .28, .31) : vec3(1.), smoothstep(2., .4, in2) * (d < 0. ? .85 : .2)); f *= 1. - .1 * smoothstep(uFace - 26., uFace, y);
    }
    if (cover > .001) { col = mix(col, f, cover / max(cover + alpha * (1. - cover), .001)); alpha = cover + alpha * (1. - cover); }
  } else if (y >= uFace) {
    float t = y - uFace; col = uDark > .5 ? vec3(0.) : uInk; alpha = (uDark > .5 ? .55 : .15) * exp(-t / 7.) * uFlood + .05 * exp(-t / 24.) * uFlood;
  }
  o = vec4(clamp(col, 0., 1.) * alpha, alpha);
}`
