// Shared by every scenery, in the language of the graphics chip (GLSL). "main" is
// called once for each point: it gives a colour, and lets the photos show through.
// Distances are in pixels of the page, so that the scenery follows the words.
export const SHARED = `
precision highp float;
uniform vec2 size;
uniform float time, scroll, ratio;
// From 0, at the top of the page, to 1.
uniform float progress;
// The end of the page, with the name again: top, bottom.
uniform vec2 last;
// 1 or 0: by night, then with full colours.
uniform vec2 look;
// Each photo that fills the screen: top, bottom, and 1 when it is near.
uniform vec3 photos[5];

float chance(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 chances(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(chance(i), chance(i + vec2(1, 0)), f.x), mix(chance(i + vec2(0, 1)), chance(i + vec2(1, 1)), f.x), f.y);
}
float clouds(vec2 p) {
  float size = .5, sum = 0.;
  for (int i = 0; i < 4; i++) { sum += size * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; size *= .5; }
  return sum;
}
vec3 rgb(float r, float g, float b) { return vec3(r, g, b) / 255.; }
// Paint laid over the drawing: a plain colour, and how opaque it is.
void lay(inout vec4 under, vec3 c, float a) {
  a = clamp(a, 0., 1.);
  float all = a + (1. - a) * under.a;
  under = vec4((c * a + under.rgb * under.a * (1. - a)) / max(all, .001), all);
}
// The end of each drawing: quieter colours if asked, and a fine grain.
void show(vec4 c) {
  c.rgb = mix(mix(vec3(dot(c.rgb, vec3(.3, .59, .11))), c.rgb, .55), c.rgb, look.y) + (chance(gl_FragCoord.xy) - .5) * .012;
  gl_FragColor = vec4(c.rgb * c.a, c.a);
}
`;
