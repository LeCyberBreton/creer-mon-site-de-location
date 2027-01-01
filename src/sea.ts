// The sea seen from above, in the language of the graphics chip (GLSL). Called
// once for each point: it gives a colour, and lets the photos show through.
// Distances are in pixels of the page, so that the water follows the words.
export const SEA = `
precision highp float;
uniform vec2 size, bank, look;
uniform float time, scroll, ratio, origin, rate;
// Top, bottom, and 1 when it is near.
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

// Light dancing on the bottom.
float caustics(vec2 p) {
  vec2 i = p;
  float c = 1.;
  for (int n = 0; n < 4; n++) {
    float t = time * .55 * (1. - 3.2 / float(n + 1));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1. / length(vec2(p.x / (sin(i.x + t) / .005), p.y / (cos(i.y + t) / .005)));
  }
  return clamp(pow(abs(1.17 - pow(c / 4., 1.4)), 8.), 0., 1.6);
}
// Distance to the nearest thread of foam.
float threads(vec2 p) {
  float a = 9., b = 9.;
  vec2 i = floor(p), f = fract(p);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(x, y), q = g + .5 + .42 * sin(time * .5 + 6.28 * chances(i + g)) - f;
    float d = dot(q, q);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return sqrt(b) - sqrt(a);
}
// How far a wave has come, at this place along the shore.
float tide(float x, float other) {
  return sin(time * .75 + other) * 17. + (clouds(vec2(x * .006 + other, time * .09 + other)) - .5) * 130.
    + (noise(vec2(x * .035, time * .3 + other)) - .5) * 16.;
}
vec3 water(vec2 p, vec2 w, float depth) {
  vec3 c = mix(rgb(118., 218., 205.), rgb(34., 170., 178.), smoothstep(0., .3, depth));
  c = mix(c, rgb(8., 92., 122.), smoothstep(.2, .75, depth));
  c = mix(c, rgb(4., 48., 84.), smoothstep(1., 2.3, depth));
  c = mix(c, rgb(3., 26., 54.), smoothstep(2.3, 4., depth));
  float shine = mix(.42, 0., smoothstep(.12, 1.6, depth));
  if (shine > .004) c += vec3(.75, 1., .9) * shine * caustics(mod(w * .0135 + vec2(clouds(w * .004) * 2.), 6.2831) - 250.);
  c *= .93 + .14 * clouds(w * .005 + time * .03);
  if (depth > 1.1) c += vec3(.12, .4, .46) * pow(clouds(vec2(p.x * .008 + p.y * .0025 + time * .05, time * .06)), 3.)
    * smoothstep(1.1, 2.2, depth) * (1. - p.y / size.y) * 1.3;
  return c;
}
vec3 sand(vec2 w, float wet) {
  float grain = noise(w * 1.1) * .5 + noise(w * .45) * .5, ripple = sin(w.y * .11 + clouds(w * .011) * 15.);
  vec3 c = mix(rgb(236., 214., 172.), rgb(250., 234., 200.), clouds(w * .012)) * (.955 + .075 * grain + .018 * ripple);
  return mix(c, c * rgb(197., 179., 168.), wet);
}
// By night, or with quieter colours.
vec3 tint(vec3 c) {
  c = mix(mix(vec3(dot(c, vec3(.3, .59, .11))), c, .6), c, look.y);
  // The foam keeps the light of the moon.
  vec3 night = c * c * mix(vec3(.3, .38, .44), vec3(.24, .36, .52), look.y) + vec3(.01, .02, .04);
  return mix(c, night + vec3(.42, .42, .38) * smoothstep(.78, 1., min(c.r, c.b)), look.x);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio), w = p + vec2(0., scroll);
  // Above zero in the water, below on the sand under the words.
  float above = bank.x + 75. + tide(w.x, 5.) - p.y, below = p.y - bank.y - tide(w.x, 2.), sea = max(above, below);

  float edge = 999., open = 0.;
  for (int i = 0; i < 5; i++) {
    if (photos[i].z < .5 || p.y < photos[i].x - 80. || p.y > photos[i].y + 220.) continue;
    float other = float(i) * 3.1;
    float a = i == 0 ? 999. : p.y - photos[i].x - 100. - tide(w.x, other + 1.);
    edge = min(a, photos[i].y - 34. + tide(w.x, other) - p.y);
    open = smoothstep(0., 3., edge);
  }
  if (edge > 46. && open > 0.) { gl_FragColor = vec4(0.); return; }

  // The foam costs the most: only where there is some.
  float foam = 0.;
  if (abs(sea) < 150. || edge > -150. && edge < 46.) {
    vec2 bend = (vec2(clouds(w * .02 + time * .05), clouds(w * .02 + 9. - time * .04)) - .5) * 62.
      + (vec2(noise(w * .09), noise(w * .09 + 7.)) - .5) * 11.;
    float thick = .05 + .2 * clouds(w * .022 + 4.);
    foam = max(1. - smoothstep(thick * .25, thick, threads((w + bend) * .03 + vec2(0., time * .08))),
      (1. - smoothstep(.02, .2, threads((w - bend) * .075 + 3.))) * .55) * (.45 + .75 * clouds(w * .03 + time * .06));
  }

  float depth = below > above
    ? (p.y - bank.y) / size.y * rate
    : min((p.y - origin) / size.y * 1.25, (bank.x + 75. - p.y) / size.y * 3.);
  vec3 c = vec3(0.);
  if (sea < 70.) c = sand(w, smoothstep(-85., -6., sea) * .8);
  if (sea > -4.) c = mix(c, water(p, w, clamp(depth, 0., 6.5)), sea < 0. ? smoothstep(-4., 0., sea) : max(.02, smoothstep(-10., 70., sea)));
  float crest = smoothstep(-3., 1., sea) * (1. - smoothstep(3., 16., sea));
  float trail = smoothstep(0., 8., sea) * (1. - smoothstep(20., 150., sea)) * foam;
  vec3 white = vec3(1., 1., .985);
  c = mix(c, white, clamp(crest * .95 + trail * .85, 0., 1.));
  c *= 1. - .16 * smoothstep(-14., -2., sea) * (1. - smoothstep(-2., 0., sea));
  float alpha = 1.;
  if (edge < 999.) {
    crest = smoothstep(-26., 0., edge) * (1. - smoothstep(0., 4., edge));
    trail = smoothstep(-150., -10., edge) * foam * (1. - open);
    c = mix(c, white, clamp(crest + trail * .9, 0., 1.) * (1. - open));
    alpha = 1. - open;
    // A film of water, still on the photo.
    float film = open * (1. - smoothstep(4., 46., edge));
    if (film > 0.) { c = mix(rgb(150., 226., 216.), vec3(1.), foam); alpha = max(alpha, film * (.35 + .65 * foam) * .8); }
  }
  c = tint(c) + (chance(gl_FragCoord.xy) - .5) * .012;
  gl_FragColor = vec4(c * alpha, alpha);
}`;
