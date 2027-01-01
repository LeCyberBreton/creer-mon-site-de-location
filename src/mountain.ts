import { SHARED } from './drawing';

// Layers of mountains at dusk, which climb as the page goes down. Firs stand in
// front of the photos, and mist hides their edges.
export const MOUNTAIN = `${SHARED}
float ridge(float x, float fine, float other) {
  float part = .5, sum = 0.;
  x = x * fine + other;
  for (int i = 0; i < 5; i++) { sum += part * (1. - abs(2. * noise(vec2(x, other)) - 1.)); x = x * 2.07 + 3.1; part *= .47; }
  return sum;
}
// A row of firs: their foot, the room for each one, and their height.
float firs(vec2 p, float foot, float room, float other, float tall) {
  float inside = -99.;
  for (int j = -1; j <= 1; j++) {
    float i = floor(p.x / room) + float(j);
    vec2 r = chances(vec2(i, other));
    float middle = (i + .5 + (r.x - .5) * .8) * room, high = tall * (.55 + .75 * r.y);
    float v = (p.y - foot - (clouds(vec2(i * room * .004, other)) - .5) * 60.) / high + 1.;
    if (v < 0. || v > 1.25) continue;
    float branch = fract(v * (8. + 3. * r.x));
    float half_width = high * .21 * (v * .85 + .03) * (.62 + .55 * branch) + (noise(p * .35) - .5) * 5. * v;
    inside = max(inside, half_width - abs(p.x - middle + sin(v * 20.) * .6));
  }
  return smoothstep(-1.2, 1.2, inside);
}
// Height of the line of a layer, from the furthest, 0, to the nearest, 4.
float line(vec2 p, float wide, float layer, float up) {
  float f = layer / 4.;
  return size.y * (.36 + layer * .13) + up * mix(.12, 1.15, f)
    - (ridge(p.x * wide + layer * 911., .0036 + layer * .0007, layer * 7.3 + 3.) - .45) * size.y * mix(.56, .24, f);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio), w = p + vec2(0., scroll);
  float clear = 0.;
  for (int i = 0; i < 5; i++) if (photos[i].z > .5) clear = max(clear, min(i == 0 ? 999. : p.y - photos[i].x, photos[i].y - p.y));
  if (clear > 260.) { gl_FragColor = vec4(0.); return; }

  float wide = size.x > 700. ? .62 : 1., up = progress * size.y, y = p.y / size.y;
  float night = max(smoothstep(.55, 1., progress), look.x);

  vec3 c = mix(rgb(22., 62., 82.), rgb(86., 104., 130.), smoothstep(0., .42, y));
  c = mix(c, rgb(226., 138., 104.), smoothstep(.3, .72, y + .1 * progress));
  vec3 dark = mix(rgb(6., 16., 36.), rgb(38., 48., 92.), smoothstep(0., 1., y));
  c = mix(c, mix(dark, rgb(150., 84., 104.), smoothstep(.75, 1.25, y) * .7), night);
  vec2 cell = floor(p * .22), spot = fract(p * .22) - .5;
  c += step(.985, chance(cell)) * smoothstep(.35, 0., length(spot)) * (.55 + .45 * sin(time * 1.5 + chance(cell + 7.) * 40.))
    * max(night, smoothstep(.35, 0., y) * .25) * 1.1;

  // What a nearer layer hides is not drawn.
  float from = 0.;
  for (int i = 4; i > 0; i--) if (p.y > line(p, wide, float(i), up) + 1.) { from = float(i); break; }
  for (int i = 0; i < 5; i++) {
    float layer = float(i), f = layer / 4., high = p.y - line(p, wide, layer, up);
    if (layer < from || high < -1.) continue;
    vec3 k = mix(rgb(122., 104., 124.), rgb(12., 44., 46.), pow(f, .7));
    k = mix(k, k * vec3(.45, .55, .95), night * .75);
    vec2 q = vec2(p.x * wide + layer * 911., (p.y - up * mix(.12, 1.15, f)) * 1.15) * (.0085 + layer * .003);
    q += .7 * vec2(noise(q * .7), noise(q * .7 + 5.));
    float edge = 1. - abs(2. * clouds(q * 1.3) - 1.), beside = 1. - abs(2. * clouds(q * 1.3 + vec2(.13, -.1)) - 1.);
    float light = mix(.45, smoothstep(-.16, .2, edge - beside), 1. - layer * .16);
    k = mix(k * .7, mix(k, rgb(255., 164., 122.), .42 * (1. - f) * (1. - night * .7)), light);
    if (i < 2) {
      float snow = smoothstep(.34, .62, edge * .7 + .2 - high / size.y * 3.2);
      k = mix(k, mix(rgb(255., 214., 196.), rgb(130., 150., 200.), night) * (.5 + .5 * light), snow * .9);
    }
    float mist = smoothstep(20., size.y * .2, high + clouds(vec2(p.x * .006 + time * .02, p.y * .012 + layer)) * 80. - 30.);
    vec3 grey = mix(rgb(188., 116., 108.), rgb(24., 72., 78.), f);
    k = mix(k, mix(grey, grey * vec3(.4, .45, .8), night), mist * .5);
    c = mix(c, k, smoothstep(-1., 1., high));
  }
  for (int i = 0; i < 2; i++) {
    float f = float(i), foot = size.y * (.93 + f * .16) + up * (1.7 + f * .9);
    float a = max(firs(p + vec2(f * 300., 0.), foot, 38. + f * 30., f + 4., 120. + f * 110.), smoothstep(foot - 20., foot + 16., p.y));
    vec3 k = mix(rgb(16., 58., 54.), rgb(7., 32., 34.), f);
    c = mix(c, mix(k, rgb(30., 82., 82.), smoothstep(-150., 10., p.y - foot) * .4 * (1. - f * .5)) * (1. - .45 * look.x), a);
  }

  vec4 all = vec4(c, 1.);
  for (int i = 0; i < 5; i++) {
    float top = photos[i].x, end = photos[i].y, f = float(i);
    if (photos[i].z < .5 || p.y < top - 270. || p.y > end + 340.) continue;
    float fog = (clouds(vec2(p.x * .0055 + time * .035 + f * 5., w.y * .009 - time * .01)) * .7
      + clouds(vec2(p.x * .012 - time * .05, w.y * .018 + f)) * .3 - .45) * 250.;
    float inside = min(i == 0 ? 999. : p.y - top - 170. + fog, end - 70. - p.y + fog * .8);
    vec3 mist = mix(rgb(214., 190., 178.), rgb(120., 142., 170.), night);
    float near = smoothstep(end + 320., end + 40., p.y) * smoothstep(top - 200., top + 60., p.y);
    all.rgb = mix(all.rgb, mist, smoothstep(-260., -20., inside) * (1. - smoothstep(-20., 90., inside)) * .5 * near);
    all.a *= 1. - smoothstep(-70., 80., inside) * near * (i == 0 ? 1. : smoothstep(top + 5., top + 70., p.y));
    if (p.y < end - 260.) continue;
    // Firs in front of the photo.
    float back = max(firs(p + vec2(70. * f, 0.), end + 6., 44., f + 11., 150.), smoothstep(end - 10., end + 40., p.y));
    float front = max(firs(p + vec2(140. * f, 0.), end + 70., 70., f + 17., 250.), smoothstep(end + 24., end + 62., p.y));
    float fade = 1. - smoothstep(end + 60., end + 330., p.y);
    lay(all, mix(mix(rgb(74., 112., 108.), rgb(38., 60., 98.), night), mist, smoothstep(end - 60., end + 30., p.y) * .35), back * fade);
    lay(all, mix(rgb(10., 40., 40.), rgb(8., 18., 42.), night), front * fade);
  }
  show(all);
}`;
