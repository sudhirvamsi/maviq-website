// The world behind everything, painted by one shader in page coordinates:
// a dawn above the clouds, the night under them, and at the foot of the page a sky full of stars.
import * as THREE from 'three'

const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uHero, uEnd, uPointer;
uniform float uTop, uTime, uDawn;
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
/** Round tops and sharp folds, like heaped clouds. */
float heap(vec2 p) { float a = 0.55, s = 0.0; for (int i = 0; i < 4; i++) { s += a * abs(noise(p) * 2.0 - 1.0); p = p * 2.1 + 3.7; a *= 0.48; } return s; }
/** One picture as high as its box; p.y runs from 0 at the foot to 1 at the top. */
vec3 picture(vec2 page, vec2 box, float night) {
  vec2 p = vec2((page.x - uRes.x * 0.5) / box.y, 1.0 - (page.y - box.x) / box.y);
  float y = p.y;
  vec3 c = mix(rgb(0xf0a08c), rgb(0xb487c4), smoothstep(0.22, 0.46, y));
  c = mix(c, rgb(0x5a66c8), smoothstep(0.4, 0.72, y));
  c = mix(c, rgb(0x21409f), smoothstep(0.66, 1.0, y));
  // High, thin streaks
  c = mix(c, rgb(0xffc9ae), smoothstep(0.52, 0.85, fbm(vec2(p.x * 1.3 + uTime * 0.01, y * 7.0))) * 0.4 * smoothstep(1.0, 0.5, y));
  vec3 n = mix(rgb(0x2c48a8), rgb(0x111a52), smoothstep(0.1, 0.5, y));
  n = mix(n, rgb(0x06071c), smoothstep(0.45, 0.9, y));
  if (night > 0.5) {
    float veil = fbm(vec2(p.x * 1.4 + uTime * 0.03, uTime * 0.05)), band = y - 0.5 - veil * 0.22;
    n += rgb(0x2be0b0) * smoothstep(0.95, 0.7, y) * exp(-abs(band) * (band > 0.0 ? 7.0 : 26.0)) * (0.35 + 0.65 * noise(vec2(p.x * 16.0 + veil * 6.0, uTime * 0.25))) * 0.4;
    n += stars(p) * smoothstep(0.25, 0.5, y);
  }
  c = mix(c, n, night);
  vec3 foot = mix(rgb(0x12296e), rgb(0x060a2c), night);
  for (int i = 0; i < 4; i++) {
    float z = float(i) / 3.0;
    float top = mix(0.3, 0.02, z) + (heap(vec2(p.x * mix(1.5, 2.1, z) + float(i) * 9.1 + uTime * mix(0.006, 0.022, z) + uPointer.x * z * 0.05, y * 1.2 + float(i) * 5.0)) - 0.3) * 0.34;
    float d = top - y, m = smoothstep(-0.004, mix(0.03, 0.012, z), d);
    float light = exp(-max(d, 0.0) * mix(16.0, 11.0, z)) * (0.65 + 0.7 * noise(vec2(p.x * 9.0 + uTime * 0.02, y * 14.0)));
    vec3 day = mix(mix(rgb(0x9a78c2), rgb(0x3a4aa6), z), rgb(0xffc3a2), clamp(light, 0.0, 1.0) * mix(0.85, 0.6, z));
    vec3 dark = mix(mix(rgb(0x1c2f80), rgb(0x0a1040), z), rgb(0x5f7fe6), clamp(light, 0.0, 1.0) * 0.45);
    c = mix(c, mix(day, dark, night), m);
  }
  // The clouds thin out into the blue of what lies below.
  return min(mix(foot, c, smoothstep(0.0, 0.26, y)), 0.94);
}
void main() {
  vec2 page = vec2(vUv.x * uRes.x, uTop + (1.0 - vUv.y) * uRes.y);
  float foot = uHero.x + uHero.y;
  vec3 night = rgb(0x06071c), c = night;
  if (page.y < foot) c = picture(page, uHero, 0.0);
  else if (page.y > uEnd.x) c = picture(page, uEnd, 1.0);
  else {
    // Below the clouds the light fades out.
    float t = (page.y - foot) / uHero.y;
    c = mix(rgb(0x12296e), night, smoothstep(0.0, 1.1, t));
    float far = smoothstep(0.8, 0.0, (uEnd.x - page.y) / uEnd.y);
    vec2 s = vec2((page.x - uRes.x * 0.5) / uEnd.y, 1.0 - (page.y - uEnd.x) / uEnd.y);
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
    uTop: { value: 0 }, uTime: { value: 0 }, uDawn: { value: 0 },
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
