// Emirates Business Club: the gold particle scene.
// One set of particles morphs through: dust -> globe -> Dubai at night -> logo -> dust.
// All movement is computed on the GPU in the vertex shader.

import {
  WebGLRenderer, Scene, PerspectiveCamera, BufferGeometry, BufferAttribute, Points, ShaderMaterial,
  AdditiveBlending, Vector2, Vector3, Matrix3, Matrix4, Euler, Mesh, SphereGeometry, BackSide,
  EffectComposer, RenderPass, UnrealBloomPass,
} from '../vendor/three.bundle.min.js';

const DEG = Math.PI / 180;
const DUBAI = { lat: 25.2048, lon: 55.2708 };
const CITIES = [
  [51.5, -0.1], [40.7, -74.0], [-23.5, -46.6], [6.5, 3.4], [-26.2, 28.0], [19.1, 72.9],
  [1.35, 103.8], [35.7, 139.7], [-33.9, 151.2], [47.5, 19.0], [55.75, 37.6], [41.0, 29.0],
  [30.0, 31.2], [31.2, 121.5], [34.0, -118.2], [43.7, -79.4], [48.85, 2.35], [-1.3, 36.8],
  [22.3, 114.2], [52.5, 13.4], [-34.6, -58.4], [37.6, 127.0],
];

function latLonToVec(lat, lon, r = 1) {
  const a = lat * DEG, o = lon * DEG;
  return [r * Math.cos(a) * Math.sin(o), r * Math.sin(a), r * Math.cos(a) * Math.cos(o)];
}

function loadMask(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      const lum = new Uint8Array(c.width * c.height);
      for (let i = 0; i < lum.length; i++) lum[i] = d[i * 4];
      resolve({ w: c.width, h: c.height, lum });
    };
    img.onerror = reject;
    img.src = src;
  });
}

// Deterministic random so the scene looks the same on every load.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick n pixels from a mask, weighted by brightness (optionally only columns x0..x1).
function sampleMask(mask, n, rand, x0 = 0, x1 = 1) {
  const { w, h, lum } = mask;
  const cx0 = Math.floor(x0 * w), cx1 = Math.ceil(x1 * w);
  const idx = [], cum = [];
  let total = 0;
  for (let y = 0; y < h; y++) {
    for (let x = cx0; x < cx1; x++) {
      const v = lum[y * w + x];
      if (v > 12) { total += v; idx.push(y * w + x); cum.push(total); }
    }
  }
  const out = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const r = rand() * total;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; }
    const p = idx[lo];
    out[i * 2] = ((p % w) + rand() - cx0) / (cx1 - cx0);
    out[i * 2 + 1] = (Math.floor(p / w) + rand()) / h;
  }
  return { pts: out, aspect: (cx1 - cx0) / h };
}

const VERT = /* glsl */ `
  uniform float uStage, uIntro, uTime, uPx, uAspect, uDim, uDense;
  uniform mat3 uRot;
  uniform float uGScale;
  uniform vec3 uGOffset;
  uniform vec2 uMouse;
  uniform float uMotion;
  // Dubai at night is built at unit size and placed (turned, scaled, moved) here,
  // so it can drift slowly in 3D.
  uniform mat3 uSkyM;
  uniform float uSkyS;
  uniform vec3 uSkyO;
  attribute vec3 aGlobe, aSky, aLogo, aDust;
  attribute vec4 aRand;
  attribute float aKind, aSkyB;
  varying float vAlpha;
  varying float vHot;

  float ease(float t) { return t * t * (3.0 - 2.0 * t); }
  // Each particle leaves at a slightly different moment so a shape "flows" into the next.
  float stagger(float f) { return ease(clamp((f - aRand.x * 0.38) / 0.62, 0.0, 1.0)); }

  void main() {
    vec3 gn = uRot * aGlobe;
    vec3 globe = gn * uGScale + uGOffset;
    float facing = smoothstep(-0.05, 0.35, gn.z);
    float aG = facing * mix(0.2, 1.45, aKind); // land glows brighter, oceans a little more visible

    float ti = stagger(uIntro);
    vec3 p0 = mix(aDust, globe, ti);
    float a0 = mix(0.5, aG, ti);

    vec3 sky = uSkyM * aSky * uSkyS + uSkyO;
    float skyA = 0.9 * uDense * aSkyB;

    float s = uStage;
    vec3 pos; float alpha; float t = 0.0;
    if (s < 1.0) { pos = p0; alpha = a0; }
    else if (s < 2.0) { t = stagger(s - 1.0); pos = mix(globe, sky, t); alpha = mix(aG, skyA, t); }
    else if (s < 3.0) { t = stagger(s - 2.0); pos = mix(sky, aLogo, t); alpha = mix(skyA, 0.95 * uDense * uDense, t); }
    else { t = stagger(min(s - 3.0, 1.0)); pos = mix(aLogo, aDust, t); alpha = mix(0.95 * uDense * uDense, 0.42 * uDim, t); }

    // Mid-flight swirl: zero at both ends of a transition, widest in the middle.
    float mid = sin(3.14159 * t);
    if (s < 1.0) mid = sin(3.14159 * ti);

    vec3 swirl = vec3(
      sin(aRand.y * 6.283 + uTime * 0.35),
      cos(aRand.z * 6.283 + uTime * 0.27),
      sin(aRand.w * 6.283 - uTime * 0.31));
    pos += swirl * mid * 0.55 * uMotion;
    // Gentle life when a shape is at rest.
    pos += swirl * 0.006 * uMotion;
    // Dust drifts slowly.
    float dusty = (s >= 3.0 ? t : 0.0) + (s < 1.0 ? 1.0 - ti : 0.0);
    pos.y += dusty * sin(uTime * 0.12 + aRand.x * 6.283) * 0.18 * uMotion;

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vec4 clip = projectionMatrix * mv;

    // Particles under the cursor light up. They do not move.
    vec2 ndc = clip.xy / clip.w;
    vec2 diff = (ndc - uMouse) * vec2(uAspect, 1.0);
    float lit = smoothstep(0.26, 0.0, length(diff));
    lit *= lit;

    float sparkle = step(0.94, aRand.w);
    float twinkle = 0.75 + 0.25 * sin(uTime * 1.7 + aRand.x * 40.0);
    vHot = max(sparkle, lit * 0.85);
    vAlpha = alpha * mix(1.0, twinkle * 1.3, sparkle) * (1.0 + lit * 1.5);
    float size = mix(0.7, 1.5, aRand.z) * mix(1.0, 1.9, sparkle) * (1.0 + lit * 0.45);
    gl_PointSize = uPx * size / -mv.z;
    gl_Position = clip;
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  // With post-processing the picture is gamma-encoded at the end, so we hand over linear light.
  #ifdef LINEAR_OUT
  vec3 toOut(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
  #else
  vec3 toOut(vec3 c) { return c; }
  #endif
  varying float vAlpha;
  varying float vHot;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.05, d);
    a *= a;
    vec3 gold = vec3(0.86, 0.62, 0.26);
    vec3 pale = vec3(1.0, 0.9, 0.68);
    vec3 col = mix(gold, pale, vHot * 0.8 + a * 0.25);
    gl_FragColor = vec4(toOut(col * a * vAlpha), 1.0);
  }
`;

const ARC_VERT = /* glsl */ `
  uniform float uTime, uPx, uReveal, uOpacity;
  uniform mat3 uRot;
  uniform float uGScale;
  uniform vec3 uGOffset;
  attribute float aU, aOff;
  varying float vA;
  void main() {
    vec3 n = uRot * position;
    vec3 pos = n * uGScale + uGOffset;
    float facing = smoothstep(-0.35, 0.2, normalize(n).z);
    float size = 1.0;
    float a;
    if (aU < 0.0) {
      // Dubai beacon
      float pulse = 0.5 + 0.5 * sin(uTime * 2.2);
      a = uReveal * 0.9; size = 4.5 + pulse * 3.0;
    } else {
      float head = fract(uTime * 0.16 + aOff);
      float dd = head - aU;
      float tail = smoothstep(0.28, 0.0, dd) * step(0.0, dd);
      a = (0.13 + tail * 0.95) * step(aU, uReveal);
      size = 0.75 + tail * 0.9;
    }
    vA = a * facing * uOpacity;
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = uPx * size / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const ARC_FRAG = /* glsl */ `
  precision mediump float;
  // With post-processing the picture is gamma-encoded at the end, so we hand over linear light.
  #ifdef LINEAR_OUT
  vec3 toOut(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
  #else
  vec3 toOut(vec3 c) { return c; }
  #endif
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(toOut(vec3(1.0, 0.86, 0.58) * a * a * vA), 1.0);
  }
`;

const ATMO_VERT = /* glsl */ `
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vP = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
const ATMO_FRAG = /* glsl */ `
  precision mediump float;
  #ifdef LINEAR_OUT
  vec3 toOut(vec3 c) { return pow(max(c, vec3(0.0)), vec3(2.2)); }
  #else
  vec3 toOut(vec3 c) { return max(c, vec3(0.0)); }
  #endif
  uniform float uOpacity;
  varying vec3 vN;
  varying vec3 vP;
  void main() {
    // How far the view ray passes from the globe's centre, in globe radii (1.0 = the globe's edge).
    // Derived from the real view ray, so the glow sits on the edge at any screen width.
    float c = clamp(abs(dot(normalize(vP), normalize(vN))), 0.0, 1.0);
    float d = 1.16 * sqrt(max(0.0, 1.0 - c * c));
    float outer = pow(clamp(1.0 - (d - 1.0) / 0.16, 0.0, 1.0), 2.2);
    float inner = exp(-max(0.0, 1.0 - d) * 20.0);
    float halo = d >= 1.0 ? outer : inner;
    gl_FragColor = vec4(toOut(vec3(0.78, 0.52, 0.18) * halo * 0.55 * uOpacity), 1.0);
  }
`;

// ---------- shape builders ----------
// Every builder fills one target position per particle, in the shared shuffled order, so the
// same particles flow from shape to shape.

const gauss = (r) => (r() + r() + r() - 1.5) / 1.5;

// Pick an index from cumulative weights.
function pick(cum, r) {
  const x = r() * cum[cum.length - 1];
  let lo = 0, hi = cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
  return lo;
}
const cumulative = (ws) => { let t = 0; return ws.map((w) => (t += w)); };

// Dubai at night, seen from above the Gulf looking inland: the sea and Palm Jumeirah in front,
// the coastline lit, Sheikh Zayed Road and its towers behind, the Burj Khalifa rising over downtown.
// Local units: x to the right, y up, z toward the viewer.
function buildDubai(out, bright, order, r) {
  const COUNT = order.length;
  const coastZ = (x) => 0.02 - 0.12 * x + 0.03 * Math.sin(2.6 * x);
  const creekX = (z) => -0.72 + 0.06 * Math.sin(z * 3.2);
  const tl = Math.hypot(1, 0.12), tx = 1 / tl, tz = -0.12 / tl; // along the coast
  const nx = 0.12 / tl, nz = 1 / tl;                            // out to sea
  let n = 0;
  const put = (x, y, z, b) => {
    if (n >= COUNT) return;
    const i = order[n++];
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z; bright[i] = b;
  };
  const share = (f) => Math.floor(COUNT * f);

  // Burj Khalifa: a Y-shaped tower stepping back in tiers, with a spire.
  const BX = 0.18, BZ = coastZ(0.18) - 0.42, H = 0.6;
  for (let k = 0, m = share(0.1); k < m; k++) {
    const tt = 1 - Math.sqrt(r());
    const y = tt * H;
    if (tt > 0.8) {
      const rad = 0.0015 + 0.004 * (1 - tt) / 0.2, a = r() * 6.283;
      put(BX + Math.cos(a) * rad, y, BZ + Math.sin(a) * rad, 1.15);
      continue;
    }
    const wing = Math.floor(r() * 3);
    const step = ((wing + Math.floor(tt * 14)) % 3) / 3;
    const len = 0.06 * Math.pow(1 - tt / 0.8, 0.75) * (1 - 0.3 * step) + 0.005;
    const a = wing * 2.094 + 0.5;
    const d = r() < 0.4 ? len : r() * len;
    const half = 0.01 * (1 - tt * 0.85);
    const across = r() < 0.6 ? (r() < 0.5 ? -half : half) : (r() * 2 - 1) * half;
    put(BX + Math.cos(a) * d - Math.sin(a) * across, y, BZ + Math.sin(a) * d + Math.cos(a) * across, tt > 0.74 ? 1.1 : 1.0);
  }

  // Towers: downtown around the Burj, along Sheikh Zayed Road, in the Marina and by the Creek.
  const towers = [];
  for (let k = 0; k < 20; k++) {
    const a = r() * 6.283, d = 0.06 + r() * 0.12;
    towers.push([BX + Math.cos(a) * d, BZ + Math.sin(a) * d * 0.7, 0.012 + r() * 0.012, 0.1 + r() * 0.2]);
  }
  for (let k = 0; k < 56; k++) {
    const x = -0.9 + (k / 55) * 1.9 + (r() - 0.5) * 0.02;
    const side = k % 2 ? 0.035 : -0.035;
    const tall = 0.06 + 0.16 * Math.exp(-((x - 0.3) ** 2) / 0.15) + r() * 0.1;
    towers.push([x, coastZ(x) - 0.3 + side + (r() - 0.5) * 0.02, 0.01 + r() * 0.01, tall]);
  }
  for (let k = 0; k < 16; k++) {
    const x = 0.86 + r() * 0.2;
    towers.push([x, coastZ(x) - 0.04 - r() * 0.08, 0.01 + r() * 0.008, 0.14 + r() * 0.2]);
  }
  for (let k = 0; k < 16; k++) {
    const z = coastZ(-0.72) - 0.05 - r() * 0.4, x = creekX(z) + (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.07);
    towers.push([x, z, 0.01 + r() * 0.008, 0.03 + r() * 0.09]);
  }
  const tcum = cumulative(towers.map((t) => t[3] * t[2]));
  for (let k = 0, m = share(0.28); k < m; k++) {
    const [x, z, w, h] = towers[pick(tcum, r)];
    const roll = r();
    if (roll < 0.35) { // corners
      const cx = r() < 0.5 ? -w : w, cz = r() < 0.5 ? -w : w;
      put(x + cx, r() * h, z + cz, 0.95);
    } else if (roll < 0.87) { // lit windows on the faces
      const rows = Math.max(1, Math.floor(h / 0.013));
      const y = (Math.floor(r() * rows) + 0.5) * (h / rows);
      const u = ((Math.floor(r() * 5) + 0.5) / 5) * 2 - 1;
      const face = Math.floor(r() * 4);
      const fx = face < 2 ? u * w : (face === 2 ? -w : w), fz = face < 2 ? (face ? w : -w) : u * w;
      put(x + fx, y, z + fz, r() < 0.3 ? 0.35 : 0.75);
    } else { // roof outline
      const u = r() * 2 - 1, edge = Math.floor(r() * 4);
      put(x + (edge < 2 ? u * w : (edge === 2 ? -w : w)), h, z + (edge < 2 ? (edge ? w : -w) : u * w), 0.95);
    }
  }

  // Palm Jumeirah: trunk, fronds and the crescent around them.
  const PX = 0.72, PZ = coastZ(PX);
  const at = (s, side) => [PX + nx * s + tx * side, PZ + nz * s + tz * side];
  for (let k = 0, m = share(0.15); k < m; k++) {
    const roll = r();
    let p;
    if (roll < 0.18) { // trunk
      const s = r() * 0.24, side = (r() < 0.6 ? (r() < 0.5 ? -1 : 1) : r() * 2 - 1) * 0.011;
      p = at(s, side);
    } else if (roll < 0.68) { // fronds
      const j = Math.floor(r() * 8), dir = r() < 0.5 ? -1 : 1;
      const s0 = 0.06 + j * 0.022, len = 0.12 - Math.abs(j - 3.5) * 0.008, u = r();
      const s = s0 + u * len * 0.32, side = dir * (0.011 + u * len);
      p = at(s + (r() - 0.5) * 0.006, side + (r() - 0.5) * 0.004);
    } else { // crescent
      const a = (r() * 2 - 1) * 1.85, rad = 0.2 + (r() - 0.5) * 0.012;
      p = at(0.13 + Math.cos(a) * rad, Math.sin(a) * rad);
    }
    put(p[0], 0, p[1], 0.95);
  }

  // The World islands.
  const WX = -0.15, WZ = coastZ(WX) + 0.42;
  const isles = [];
  while (isles.length < 240) {
    const x = (r() * 2 - 1), z = (r() * 2 - 1);
    if (x * x + z * z < 1) isles.push([WX + x * 0.26, WZ + z * 0.1]);
  }
  for (let k = 0, m = share(0.04); k < m; k++) {
    const [x, z] = isles[Math.floor(r() * isles.length)];
    put(x + gauss(r) * 0.006, 0, z + gauss(r) * 0.006, 0.7);
  }

  // Burj Al Arab: a small lit sail just off the beach.
  for (let k = 0, m = share(0.02); k < m; k++) {
    const u = r(), y = u * 0.13, bow = Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.03;
    const mast = r() < 0.4;
    put(0.45 + (mast ? 0 : bow), y, coastZ(0.45) + 0.05 + (mast ? 0 : bow * 0.3), 0.95);
  }

  // Coastline.
  for (let k = 0, m = share(0.06); k < m; k++) {
    const x = r() * 2.2 - 1.1;
    put(x, 0, coastZ(x) + (r() - 0.5) * 0.006, 0.9);
  }

  // Roads: Sheikh Zayed Road, Al Khail Road, the beach road and both banks of the Creek.
  for (let k = 0, m = share(0.08); k < m; k++) {
    const roll = r();
    if (roll < 0.75) {
      const x = r() * 2.2 - 1.1;
      if (roll < 0.35) put(x, 0, coastZ(x) - 0.3 + (r() < 0.5 ? -0.006 : 0.006), 0.9);
      else if (roll < 0.55) put(x, 0, coastZ(x) - 0.58, 0.6);
      else put(x, 0, coastZ(x) - 0.06, 0.7);
    } else {
      const z = coastZ(-0.72) - r() * 1.15;
      put(creekX(z) + (r() < 0.5 ? -0.028 : 0.028), 0, z, 0.75);
    }
  }

  // Faint glints on the water.
  for (let k = 0, m = share(0.01); k < m; k++) {
    const x = r() * 2.2 - 1.1;
    put(x, 0, coastZ(x) + 0.03 + r() * 0.6, 0.14);
  }

  // City lights on a street grid, densest near the coast and Sheikh Zayed Road.
  const ca = Math.cos(Math.atan(-0.12)), sa = Math.sin(Math.atan(-0.12));
  while (n < COUNT) {
    const x = r() * 2.2 - 1.1, cz = coastZ(x);
    const z = -1.15 + r() * (cz - 0.03 + 1.15);
    if (Math.abs(x - creekX(z)) < 0.03) continue;
    const dens = 0.3 + 0.7 * Math.exp(-((z - (cz - 0.3)) ** 2) / 0.05) + 0.6 * Math.exp(-((x - BX) ** 2 + (z - BZ) ** 2) / 0.03);
    if (r() * 1.6 > dens) continue;
    let a = x * ca + z * sa, b = -x * sa + z * ca;
    if (r() < 0.5) a = Math.round(a / 0.055) * 0.055; else b = Math.round(b / 0.045) * 0.045;
    const fade = Math.min(1, Math.max(0.25, (z + 1.15) / 0.35));
    put(a * ca - b * sa, 0, a * sa + b * ca, (0.3 + 0.35 * r()) * fade);
  }
}

// ---------- background: gold scanner lines ----------
// Fine gold lines that ripple slowly across the whole page. A soft beam sweeps down the
// screen and lights each line as it passes, leaving a fading gold trail. The lines drift
// with the scroll. Drawn behind the particles.
const BG_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;
const BG_FRAG = /* glsl */ `
  precision highp float;
  uniform vec2 uRes;
  uniform float uTime, uScroll, uIntensity, uDpr, uDensity;
  uniform sampler2D uMask;
  uniform vec2 uMaskTexel, uGlobeC;
  uniform float uGlobeR, uGlobeVis, uMaskOn;
  varying vec2 vUv;

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

  void main() {
    float aspect = uRes.x / uRes.y;
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);

    float t = uTime;
    float y = p.y + uScroll * 0.1;
    float wave = sin(p.x * 2.1 + t * 0.21 + y * 0.9) * 0.055
               + sin(p.x * 4.3 - t * 0.14 + y * 2.4) * 0.02
               + sin(p.x * 1.05 + t * 0.07) * 0.045;
    float v = (y + wave) * uDensity;

    // Distance to the nearest line, in screen pixels: crisp at any size.
    float px = abs(fract(v) - 0.5) / max(fwidth(v), 1e-4);
    float core = 1.0 - smoothstep(0.55 * uDpr, 1.6 * uDpr, px);
    float glow = exp(-px / (7.0 * uDpr));
    float line = core * 0.85 + glow * 0.3;

    // Each line shimmers a little differently along its length.
    float id = floor(v + 0.5);
    float r = hash(vec2(id, 7.0));
    float shimmer = 0.45 + 0.55 * (0.5 + 0.5 * sin(p.x * (2.0 + 3.0 * r) + t * (0.25 + 0.3 * r) + r * 6.283));

    // The beam travels down the screen (slightly tilted) and leaves a trail above it.
    float sweep = 1.3 - fract(t * 0.075 + 0.35) * 1.75;
    float d = (vUv.y + p.x * 0.06) - sweep;
    float trail = d > 0.0 ? exp(-d * 4.5) : exp(d * 70.0);
    float head = exp(-d * d * 1400.0);

    vec3 bronze = vec3(0.34, 0.25, 0.11);
    vec3 gold = vec3(0.88, 0.66, 0.31);
    vec3 pale = vec3(1.0, 0.93, 0.76);

    vec3 col = bronze * line * 0.8 * shimmer;
    col += gold * line * trail * (0.55 + 0.45 * shimmer) * 0.5;
    col += pale * head * (line * 0.9 + 0.03);

    // The shapes are solid: the lines stop behind the globe...
    float gd = length((vUv - 0.5) * vec2(aspect, 1.0) - uGlobeC);
    float globeMask = (1.0 - smoothstep(uGlobeR * 0.99, uGlobeR * 1.035, gd)) * uGlobeVis;
    // ...and behind whatever shape the particles are holding right now (skyline, people, logo, icons).
    float m = 0.0;
    for (int ix = -2; ix <= 2; ix++) {
      for (int iy = -2; iy <= 2; iy++) m += texture2D(uMask, vUv + vec2(float(ix), float(iy)) * uMaskTexel).r;
    }
    float shapeMask = smoothstep(0.07, 0.2, m / 25.0) * uMaskOn;
    col *= 1.0 - max(globeMask, shapeMask);

    // Soft fade toward the corners, plus a touch of film grain.
    vec2 c = (vUv - 0.5) * vec2(aspect * 0.7, 1.0);
    col *= mix(0.65, 1.0, smoothstep(0.95, 0.2, length(c)));
    col *= uIntensity;
    col += (hash(vUv * uRes + fract(t) * 91.0) - 0.5) * 0.01;
    gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
  }
`;

export async function createScene(canvas, { reducedMotion = false } = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(innerWidth, innerHeight) < 700;
  const forced = new URLSearchParams(location.search).get('quality'); // ?quality=high or ?quality=low to test
  const lowPower = forced ? forced === 'low' : coarse || small || (navigator.hardwareConcurrency || 8) <= 4;
  const COUNT = lowPower ? 26000 : 60000;

  const defines = lowPower ? {} : { LINEAR_OUT: 1 };
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(lowPower ? 0x0a0908 : 0x010101, 1);
  const maxDpr = lowPower ? 1.5 : 1.75;

  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 50);
  camera.position.set(0, 0, 5.2);

  const [land, logo] = await Promise.all([
    loadMask('assets/data/land.png'),
    loadMask('assets/data/logo-mask.png'),
  ]);

  const rand = rng(20261111);

  // ---------- particle targets ----------
  const aGlobe = new Float32Array(COUNT * 3);
  const aSky = new Float32Array(COUNT * 3);
  const aLogo = new Float32Array(COUNT * 3);
  const aDust = new Float32Array(COUNT * 3);
  const aRand = new Float32Array(COUNT * 4);
  const aKind = new Float32Array(COUNT);

  // Globe: evenly spread points on a sphere, kept where the real-world map says "land".
  {
    const landCount = Math.floor(COUNT * 0.8);
    let i = 0, k = 0;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const candidates = Math.floor(landCount / 0.285);
    while (i < landCount && k < candidates * 3) {
      const y = 1 - (2 * ((k % candidates) + 0.5 + (k >= candidates ? rand() : 0))) / candidates;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const th = golden * k;
      const x = Math.sin(th) * r, z = Math.cos(th) * r;
      k++;
      const lat = Math.asin(y) / DEG, lon = Math.atan2(x, z) / DEG;
      const px = Math.min(land.w - 1, Math.floor(((lon + 180) / 360) * land.w));
      const py = Math.min(land.h - 1, Math.floor(((90 - lat) / 180) * land.h));
      if (land.lum[py * land.w + px] < 128) continue;
      aGlobe[i * 3] = x; aGlobe[i * 3 + 1] = y; aGlobe[i * 3 + 2] = z;
      aKind[i] = 1; i++;
    }
    // Remaining points: faint ocean, so the sphere reads as a solid body.
    for (; i < COUNT; i++) {
      const y = rand() * 2 - 1, th = rand() * Math.PI * 2, r = Math.sqrt(1 - y * y);
      aGlobe[i * 3] = Math.sin(th) * r; aGlobe[i * 3 + 1] = y; aGlobe[i * 3 + 2] = Math.cos(th) * r;
      aKind[i] = 0;
    }
  }

  // Shuffle order so land/ocean particles are mixed across the other shapes.
  const order = new Uint32Array(COUNT);
  for (let i = 0; i < COUNT; i++) order[i] = i;
  for (let i = COUNT - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }

  // Dubai at night (3D, placed and turned in the shader).
  const aSkyB = new Float32Array(COUNT);
  buildDubai(aSky, aSkyB, order, rand);

  // Logo
  {
    const s = sampleMask(logo, COUNT, rand);
    const halfW = 1, halfH = halfW / s.aspect;
    for (let n = 0; n < COUNT; n++) {
      const i = order[n];
      aLogo[i * 3] = (s.pts[n * 2] * 2 - 1) * halfW;
      aLogo[i * 3 + 1] = (1 - s.pts[n * 2 + 1] * 2) * halfH;
      aLogo[i * 3 + 2] = (rand() - 0.5) * 0.02;
    }
  }

  for (let i = 0; i < COUNT; i++) {
    aDust[i * 3] = (rand() - 0.5) * 13;
    aDust[i * 3 + 1] = (rand() - 0.5) * 8;
    aDust[i * 3 + 2] = -5 + rand() * 8.5;
    aRand[i * 4] = rand(); aRand[i * 4 + 1] = rand(); aRand[i * 4 + 2] = rand(); aRand[i * 4 + 3] = rand();
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(aDust, 3)); // only used for bounds
  geo.setAttribute('aDust', new BufferAttribute(aDust, 3));
  geo.setAttribute('aGlobe', new BufferAttribute(aGlobe, 3));
  geo.setAttribute('aSky', new BufferAttribute(aSky, 3));
  geo.setAttribute('aLogo', new BufferAttribute(aLogo, 3));
  geo.setAttribute('aRand', new BufferAttribute(aRand, 4));
  geo.setAttribute('aKind', new BufferAttribute(aKind, 1));
  geo.setAttribute('aSkyB', new BufferAttribute(aSkyB, 1));

  const shared = {
    uTime: { value: 0 },
    uPx: { value: 1 },
    uRot: { value: new Matrix3() },
    uGScale: { value: 1 },
    uGOffset: { value: new Vector3() },
  };
  const placed = {
    uSkyM: { value: new Matrix3() }, uSkyS: { value: 1 }, uSkyO: { value: new Vector3() },
  };
  const mat = new ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, defines,
    uniforms: {
      ...shared, ...placed,
      uStage: { value: 0 }, uIntro: { value: reducedMotion ? 1 : 0 }, uAspect: { value: 1 }, uDim: { value: 1 },
      uMouse: { value: new Vector2(9, 9) }, uDense: { value: 1 }, uMotion: { value: reducedMotion ? 0 : 1 },
    },
    blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;

  // The skyline, network and logo are authored at half-width 1 and scaled to fit the screen.
  // We bake the fit into the attributes on resize-free terms by scaling in JS per stage below.
  scene.add(points);

  // ---------- flight arcs into Dubai ----------
  const arcPts = [], arcU = [], arcOff = [];
  const dub = new Vector3(...latLonToVec(DUBAI.lat, DUBAI.lon));
  CITIES.forEach(([lat, lon], ci) => {
    const a = new Vector3(...latLonToVec(lat, lon));
    const ang = a.angleTo(dub);
    const steps = Math.floor(90 + ang * 110);
    const off = rand();
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const sinA = Math.sin(ang);
      const w1 = Math.sin((1 - u) * ang) / sinA, w2 = Math.sin(u * ang) / sinA;
      const lift = 1 + Math.sin(Math.PI * u) * (0.06 + ang * 0.11);
      arcPts.push((a.x * w1 + dub.x * w2) * lift, (a.y * w1 + dub.y * w2) * lift, (a.z * w1 + dub.z * w2) * lift);
      arcU.push(u); arcOff.push(off + ci * 0.137);
    }
  });
  arcPts.push(dub.x * 1.005, dub.y * 1.005, dub.z * 1.005); arcU.push(-1); arcOff.push(0);
  const arcGeo = new BufferGeometry();
  arcGeo.setAttribute('position', new BufferAttribute(new Float32Array(arcPts), 3));
  arcGeo.setAttribute('aU', new BufferAttribute(new Float32Array(arcU), 1));
  arcGeo.setAttribute('aOff', new BufferAttribute(new Float32Array(arcOff), 1));
  const arcMat = new ShaderMaterial({
    vertexShader: ARC_VERT, fragmentShader: ARC_FRAG, defines,
    uniforms: { ...shared, uReveal: { value: 0 }, uOpacity: { value: 0 } },
    blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  const arcs = new Points(arcGeo, arcMat);
  arcs.frustumCulled = false;
  scene.add(arcs);

  // ---------- atmosphere glow ----------
  const atmoMat = new ShaderMaterial({
    vertexShader: ATMO_VERT, fragmentShader: ATMO_FRAG, defines, uniforms: { uOpacity: { value: 0 } },
    side: BackSide, blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  const atmo = new Mesh(new SphereGeometry(1.16, 48, 48), atmoMat);
  scene.add(atmo);

  // ---------- background scanner (its own scene, drawn after the particles and added on top,
  // so the bloom only touches the particles and the lines stay crisp) ----------
  const bgScene = new Scene();
  const bgGeo = new BufferGeometry();
  bgGeo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const bgMat = new ShaderMaterial({
    vertexShader: BG_VERT, fragmentShader: BG_FRAG,
    uniforms: {
      uRes: { value: new Vector2(1, 1) }, uTime: { value: 9 }, uScroll: { value: 0 }, uIntensity: { value: 1 },
      uDpr: { value: 1 }, uDensity: { value: 14 },
      uMask: { value: null }, uMaskTexel: { value: new Vector2(1, 1) }, uMaskOn: { value: 1 },
      uGlobeC: { value: new Vector2() }, uGlobeR: { value: 0 }, uGlobeVis: { value: 0 },
    },
    blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true,
  });
  const bgMesh = new Mesh(bgGeo, bgMat);
  bgMesh.frustumCulled = false;
  bgScene.add(bgMesh);

  // ---------- post-processing (desktop only) ----------
  let composer = null, bloom = null;
  if (!lowPower) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new Vector2(256, 256), 0.5, 0.55, 0.05);
    composer.addPass(bloom);
  }

  // ---------- shape mask: a small, soft picture of where the particles are, so the
  // background lines can stop behind the shapes and they read as solid objects ----------
  const MASK_DIV = 4;
  let RenderTargetClass;
  if (composer) RenderTargetClass = composer.renderTarget1.constructor;
  else {
    const tmp = new EffectComposer(renderer);
    RenderTargetClass = tmp.renderTarget1.constructor;
    tmp.renderTarget1.dispose(); tmp.renderTarget2.dispose();
  }
  const maskRT = new RenderTargetClass(1, 1);
  bgMat.uniforms.uMask.value = maskRT.texture;
  const globeC = new Vector3(), globeE = new Vector3();

  // ---------- layout-dependent values ----------
  const fit = { halfW: 1, halfH: 1, logo: 1 };
  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    const dpr = Math.min(devicePixelRatio || 1, maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
    fit.halfH = Math.tan((camera.fov * DEG) / 2) * camera.position.z;
    fit.halfW = fit.halfH * camera.aspect;
    // where the text of the globe chapter starts, so the zoomed globe can stay clear of it
    const rc = document.querySelector('.chapter--right .chapter__copy');
    const tl = rc ? rc.getBoundingClientRect().left : w * 0.58;
    fit.textL = Math.min(0.9, Math.max(0.3, tl / Math.max(1, w)));
    mat.uniforms.uAspect.value = camera.aspect;
    bgMat.uniforms.uRes.value.set(w * dpr, h * dpr);
    bgMat.uniforms.uDpr.value = dpr;
    const mw = Math.max(1, Math.floor((w * dpr) / MASK_DIV)), mh = Math.max(1, Math.floor((h * dpr) / MASK_DIV));
    maskRT.setSize(mw, mh);
    bgMat.uniforms.uMaskTexel.value.set(1 / mw, 1 / mh);
    // fewer lines on small screens so they stay fine and airy
    bgMat.uniforms.uDensity.value = h < 700 || w < 700 ? 11 : 14;
    // point size in device pixels, scaled with viewport height so density looks the same everywhere
    shared.uPx.value = Math.min(h, w * 1.3) * dpr * (lowPower ? 0.0125 : 0.0105);
    // small, dense shapes (phone screens) get dimmer particles so they don't burn out to white
    mat.uniforms.uDense.value = Math.min(1, 0.35 + 0.65 * Math.min(1, fit.halfW / 1.6));
    fit.logo = Math.min(fit.halfW * 0.8, 1.9);
    applyFit();
  }

  // Scale the unit-sized shapes to the viewport. Cheap: runs only on resize.
  const base = { logo: aLogo.slice() };
  function applyFit() {
    const wide = camera.aspect > 1.05;
    const logoY = fit.halfH * 0.12;
    for (let i = 0; i < COUNT * 3; i += 3) {
      aLogo[i] = base.logo[i] * fit.logo; aLogo[i + 1] = base.logo[i + 1] * fit.logo + logoY; aLogo[i + 2] = base.logo[i + 2];
    }
    geo.attributes.aLogo.needsUpdate = true;
    // Dubai: on wide screens to the right of the heading, on phones below the text
    if (wide) {
      placed.uSkyS.value = Math.min(fit.halfW * 0.5, fit.halfH * 0.85);
      placed.uSkyO.value.set(fit.halfW * 0.05, -fit.halfH * 0.24, 1.4);
    } else {
      placed.uSkyS.value = fit.halfW * 1.15;
      placed.uSkyO.value.set(-fit.halfW * 0.28, -fit.halfH * 0.4, 1.4);
    }
  }

  // ---------- animation state ----------
  const state = { stage: 0, target: 0, intro: reducedMotion ? 1 : 0, dim: 1, mouseX: 0, mouseY: 0, mx: 0, my: 0, hasMouse: false, running: true, bg: 0.6 };
  const euler = new Euler(0, 0, 0, 'XYZ');
  const m4 = new Matrix4(), m4b = new Matrix4();
  const skyE = new Euler(0, 0, 0, 'XYZ');
  let spin = -0.35, last = performance.now(), time = 0;
  const dubaiYaw = -DUBAI.lon * DEG;
  const dubaiTilt = DUBAI.lat * DEG;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function frame(now) {
    if (!state.running) return;
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    time += dt;
    // smooth the scroll-driven stage so fast scrolling still flows
    state.stage += (state.target - state.stage) * Math.min(1, dt * (reducedMotion ? 30 : 5.5));
    const s = state.stage;

    // globe: hero pose (0) -> zoomed on Dubai (1)
    const g = sm(0.05, 0.95, Math.min(s, 1));
    if (!reducedMotion) spin += dt * 0.07 * (1 - g);
    // shortest way round from the idle spin to Dubai-facing
    let dy = dubaiYaw - spin; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    const yaw = spin + dy * g + state.mx * 0.12;
    const tilt = lerp(0.32, dubaiTilt, g) + state.my * -0.08;
    euler.set(tilt, yaw, 0);
    m4.makeRotationFromEuler(euler);
    shared.uRot.value.setFromMatrix4(m4);

    const wide = camera.aspect > 1.05;
    const heroScale = wide ? Math.min(1.45, fit.halfH * 0.74) : Math.min(fit.halfW * 0.8, fit.halfH * 0.42);
    const heroX = wide ? fit.halfW * 0.48 : 0;
    const heroY = wide ? -0.02 : -fit.halfH * 0.52;
    let zoomScale = wide ? Math.min(fit.halfH * 0.98, fit.halfW * 0.66) : fit.halfW * 1.0;
    // on wide screens the zoomed globe sits left of the chapter text: its right edge stops short of where the text begins
    let zoomX = -fit.halfW * 0.2;
    if (wide) {
      const limit = fit.halfW * (2 * fit.textL - 1) - fit.halfW * 0.15;
      zoomScale = Math.min(zoomScale, (limit + fit.halfW) / 2);
      zoomX = Math.min(zoomX, limit - zoomScale);
    }
    const zoomY = wide ? -fit.halfH * 0.2 : -fit.halfH * 0.4;
    const gs = lerp(heroScale, zoomScale, g);
    shared.uGScale.value = gs;
    shared.uGOffset.value.set(lerp(heroX, wide ? zoomX : 0, g), lerp(heroY, zoomY, g), 0);

    const globeVis = state.intro * (1 - sm(1.0, 1.45, s));
    atmo.position.copy(shared.uGOffset.value);
    atmo.scale.setScalar(gs);
    atmoMat.uniforms.uOpacity.value = globeVis * 0.9;
    arcMat.uniforms.uReveal.value = sm(0.3, 0.95, s);
    arcMat.uniforms.uOpacity.value = sm(0.2, 0.5, s) * (1 - sm(1.0, 1.3, s));
    arcs.visible = arcMat.uniforms.uOpacity.value > 0.001;
    atmo.visible = globeVis > 0.001;

    state.mx += (state.mouseX - state.mx) * Math.min(1, dt * 3);
    state.my += (state.mouseY - state.my) * Math.min(1, dt * 3);
    camera.position.x = state.mx * 0.12;
    camera.position.y = state.my * 0.08;
    camera.lookAt(0, 0, 0);

    // slow drift: Dubai turns a little
    const drift = reducedMotion ? 0 : time;
    skyE.set(0.62 + state.my * -0.04, -0.12 + 0.16 * Math.sin(drift * 0.06) + state.mx * 0.06, 0);
    placed.uSkyM.value.setFromMatrix4(m4b.makeRotationFromEuler(skyE));

    shared.uTime.value = time;
    mat.uniforms.uStage.value = Math.min(s, 4);
    mat.uniforms.uIntro.value = state.intro;
    mat.uniforms.uDim.value = state.dim;
    if (state.hasMouse) mat.uniforms.uMouse.value.set(state.mouseX, state.mouseY);
    if (bloom) bloom.strength = lerp(0.5, 0.32, sm(2.2, 3, s)) * lerp(1, 0.7, sm(3.2, 4, s));

    // background scanner
    const bu = bgMat.uniforms;
    if (!reducedMotion) bu.uTime.value = time;
    bu.uScroll.value = (window.scrollY || 0) / Math.max(1, innerHeight);
    // the logo chapter sits on plain black: the lines fade out while the logo is on screen
    bu.uIntensity.value = state.bg * (1 - sm(2.35, 2.9, s) * (1 - sm(3.45, 3.95, s)));
    // where the globe sits on screen, so the lines stop at its edge
    globeC.copy(shared.uGOffset.value).project(camera);
    globeE.set(shared.uGOffset.value.x + gs, shared.uGOffset.value.y, shared.uGOffset.value.z).project(camera);
    bu.uGlobeC.value.set(globeC.x * 0.5 * camera.aspect, globeC.y * 0.5);
    bu.uGlobeR.value = Math.abs(globeE.x - globeC.x) * 0.5 * camera.aspect;
    bu.uGlobeVis.value = globeVis;

    // draw the particles alone into the small mask picture
    const arcsOn = arcs.visible, atmoOn = atmo.visible;
    arcs.visible = false; atmo.visible = false;
    renderer.setRenderTarget(maskRT);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    arcs.visible = arcsOn; atmo.visible = atmoOn;

    if (composer) composer.render(); else renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.setRenderTarget(null);
    renderer.render(bgScene, camera);
    renderer.autoClear = true;
  }

  function setRunning(on) {
    if (on === state.running) return;
    state.running = on;
    if (on) { last = performance.now(); requestAnimationFrame(frame); }
  }
  document.addEventListener('visibilitychange', () => setRunning(!document.hidden));
  if (!coarse) {
    addEventListener('pointermove', (e) => {
      state.hasMouse = true;
      state.mouseX = (e.clientX / innerWidth) * 2 - 1;
      state.mouseY = -((e.clientY / innerHeight) * 2 - 1);
    }, { passive: true });
  }
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });
  resize();
  requestAnimationFrame(frame);

  return {
    /** 0 globe · 1 globe on Dubai · 2 Dubai at night · 3 logo · 4 dust */
    setStage(v) { state.target = v; },
    /** 0..1: dust gathering into the globe on first load */
    setIntro(v) { state.intro = v; },
    /** how bright the background dust is once the story is over */
    setDim(v) { state.dim = v; },
    jump(v) { state.target = v; state.stage = v; },
    /** brightness of the gold scanner lines behind everything (0..1) */
    setBackground(v) { state.bg = v; },
    /** stop drawing while something covers the whole screen */
    pause(on) { setRunning(!on && !document.hidden); },
    state,
    particleCount: COUNT,
  };
}
