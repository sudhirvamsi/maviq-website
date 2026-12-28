// The world behind everything, painted by one shader in page coordinates:
// a lake at dawn, the deep below it, and at the foot of the page the same lake by night.
import * as THREE from 'three'

/** How far down a landscape its waterline lies. */
export const SHORE = 0.66

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uHero, uEnd, uPointer;
uniform float uTop, uTime, uDawn, uShore, uMirror;
uniform sampler2D uTwin;
uniform vec4 uGlow[3];
uniform vec3 uHue[3];

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
vec3 rgb(int h) { return vec3(float((h >> 16) & 255), float((h >> 8) & 255), float(h & 255)) / 255.0; }

float stars(vec2 p) {
  vec2 c = floor(p * 26.0), f = fract(p * 26.0) - 0.5;
  float h = hash(c);
  vec2 o = (vec2(hash(c + 3.1), hash(c + 9.7)) - 0.5) * 0.7;
  return smoothstep(0.09 * h, 0.0, length(f - o)) * step(0.62, h) * (0.55 + 0.45 * sin(uTime * (0.6 + h * 2.0) + h * 40.0));
}
/** Sky, hills and meadow; p.y = 0 is the waterline, one unit is the height of the picture. */
vec3 land(vec2 p, float night, float px) {
  float y = p.y;
  vec3 c = mix(rgb(0xffdca8), rgb(0xf9b9a4), smoothstep(0.0, 0.2, y));
  c = mix(c, rgb(0x9aa9ea), smoothstep(0.14, 0.42, y));
  c = mix(c, rgb(0x3f68cf), smoothstep(0.36, 0.72, y));
  float cloud = smoothstep(0.5, 0.85, fbm(vec2(p.x * 1.6 + uTime * 0.012, y * 6.5)));
  c = mix(c, rgb(0xfff0dc), cloud * 0.55 * smoothstep(0.7, 0.2, y));
  vec3 n = mix(rgb(0x3557b8), rgb(0x14205e), smoothstep(0.0, 0.34, y));
  n = mix(n, rgb(0x06071c), smoothstep(0.3, 0.68, y));
  float veil = fbm(vec2(p.x * 1.4 + uTime * 0.03, uTime * 0.05)), band = y - 0.3 - veil * 0.22;
  n += rgb(0x2be0b0) * smoothstep(0.64, 0.42, y) * exp(-abs(band) * (band > 0.0 ? 7.0 : 26.0)) * (0.35 + 0.65 * noise(vec2(p.x * 16.0 + veil * 6.0, uTime * 0.25))) * 0.5;
  n += stars(p) * smoothstep(0.05, 0.3, y);
  c = mix(c, n, night);
  // The light rises behind the logo.
  float d = length((p - vec2(0.0, 0.3)) * vec2(0.8, 1.0));
  c += mix(rgb(0xffc56a), rgb(0x4f6bff) * 0.6, night) * exp(-d * 5.0) * 0.42 * uDawn;
  for (int i = 0; i < 4; i++) {
    float k = float(i), z = k / 3.0;
    float h = mix(0.2, 0.035, z) + (noise(vec2(p.x * mix(1.5, 2.6, z) + k * 13.7 + uPointer.x * z * 0.06, k)) - 0.42) * mix(0.26, 0.1, z);
    float grass = i == 3 ? (noise(vec2(p.x * 190.0, 1.0)) * 0.016 + noise(vec2(p.x * 70.0, 5.0)) * 0.012) : 0.0;
    float m = smoothstep(px, -px, y - h - grass);
    float grain = noise(p * vec2(300.0, 260.0)) - 0.5, up = clamp(y / max(h, 0.02), 0.0, 1.0);
    vec3 day = mix(mix(rgb(0xb9b4ea), rgb(0x6f86d8), z), mix(rgb(0xf7c4b4), rgb(0x9a86d8), z), up) + grain * 0.07;
    if (i == 3) day = mix(rgb(0x4a4fae), rgb(0xffb878), up * 0.85) + (noise(vec2(p.x * 260.0, y * 34.0)) - 0.5) * 0.24;
    vec3 dark = mix(rgb(0x24398c), rgb(0x0a1040), z) + rgb(0x3c63d8) * up * 0.3 * (1.0 - z) + grain * 0.03;
    c = mix(c, mix(day, dark, night), m);
    // Mist lies between the hills.
    c = mix(c, mix(rgb(0xffe3c4), rgb(0x3a5bc4), night), m * exp(-y * 26.0) * 0.4 * (1.0 - z * 0.6));
  }
  // Low sun: colours stay deep, so that glass and words stand out.
  return min(c * mix(vec3(0.7, 0.62, 0.72), vec3(1.0), night), 0.95);
}
vec3 picture(vec2 page, vec2 box, float night) {
  float px = 1.5 / box.y;
  vec2 p = vec2((page.x - uRes.x * 0.5) / box.y, uShore - (page.y - box.x) / box.y);
  if (p.y > 0.0) return land(p, night, px);
  float depth = -p.y / (1.0 - uShore);
  float wave = (noise(vec2(p.x * 7.0, p.y * 90.0 / (0.35 + depth) + uTime * 0.7)) - 0.5) + 0.5 * (noise(vec2(p.x * 22.0 + uTime * 0.3, p.y * 210.0 / (0.3 + depth))) - 0.5);
  float bend = wave * (0.008 + depth * 0.045);
  vec3 c = land(vec2(p.x + bend, -p.y * 1.05 + abs(bend) * 0.4), night, px * 3.0);
  if (uMirror > 0.5) {
    vec2 twin = vec2(page.x + bend * box.y * 0.45, 2.0 * (box.x + uShore * box.y) - page.y + bend * box.y * 0.5);
    vec4 t = texture2D(uTwin, vec2(twin.x / uRes.x, 1.0 - (twin.y - uTop) / uRes.y)) * (1.0 - smoothstep(0.45, 0.95, depth));
    c = c * (1.0 - t.a) + t.rgb;
  }
  vec3 deep = mix(rgb(0x12296e), rgb(0x060a2c), night);
  c = mix(c, deep, 0.2 + 0.72 * smoothstep(0.0, 0.75, depth));
  c += mix(rgb(0xffd9a0), rgb(0x7f9bff), night) * smoothstep(0.42, 0.7, wave) * exp(-abs(p.x) * 2.4) * (1.0 - depth) * 0.6 * uDawn;
  return c;
}
void main() {
  vec2 page = vec2(vUv.x * uRes.x, uTop + (1.0 - vUv.y) * uRes.y);
  float foot = uHero.x + uHero.y;
  vec3 night = rgb(0x06071c), c = night;
  if (page.y < foot) c = picture(page, uHero, 0.0);
  else if (page.y > uEnd.x) c = picture(page, uEnd, 1.0);
  else {
    // Down into the lake: light from above fades out.
    float t = (page.y - foot) / uHero.y;
    c = mix(rgb(0x12296e), night, smoothstep(0.0, 1.1, t));
    if (t < 1.4) {
      float x = page.x / uRes.y - t * 0.35, ray = noise(vec2(x * 5.0, uTime * 0.12)) * noise(vec2(x * 13.0 + 4.0, uTime * 0.2));
      c += rgb(0x5c8dff) * pow(ray, 1.6) * 0.8 * exp(-t * 2.4) * smoothstep(0.0, 0.25, t);
    }
    float far = smoothstep(0.8, 0.0, (uEnd.x - page.y) / uEnd.y);
    vec2 s = vec2((page.x - uRes.x * 0.5) / uEnd.y, uShore - (page.y - uEnd.x) / uEnd.y);
    c += stars(s) * far;
    // Dust in the light
    vec2 q = page / 62.0 + vec2(sin(uTime * 0.1), -uTime * 0.12);
    vec2 cell = floor(q);
    float h = hash(cell), dot_ = length(fract(q) - 0.5 - (vec2(hash(cell + 1.7), hash(cell + 5.3)) - 0.5) * 0.7);
    c += rgb(0x9db8ff) * smoothstep(0.045 * h, 0.0, dot_) * step(0.7, h) * 0.55 * (0.5 + 0.5 * sin(uTime * h * 2.0 + h * 30.0));
  }
  for (int i = 0; i < 3; i++) {
    float d = length(page - uGlow[i].xy) / uGlow[i].z;
    c += uHue[i] * exp(-d * d * 2.6) * uGlow[i].w;
  }
  c *= mix(0.12, 1.0, uDawn);
  c += (hash(page + fract(uTime)) - 0.5) / 170.0;
  gl_FragColor = vec4(pow(max(c, 0.0), vec3(2.2)), 1.0);
  #include <colorspace_fragment>
}`

export function buildSky() {
  const uniforms = {
    uRes: { value: new THREE.Vector2() }, uHero: { value: new THREE.Vector2() }, uEnd: { value: new THREE.Vector2() }, uPointer: { value: new THREE.Vector2() },
    uTop: { value: 0 }, uTime: { value: 0 }, uDawn: { value: 0 }, uShore: { value: SHORE }, uMirror: { value: 0 }, uTwin: { value: null },
    uGlow: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uHue: { value: [0, 1, 2].map(() => new THREE.Color()) },
  }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms, fragmentShader: fragment, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }',
  }))
  sky.frustumCulled = false
  sky.renderOrder = -10
  return sky
}
