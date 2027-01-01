import { SHARED } from './drawing';

// A street at night, after the rain: lights out of focus, drops, and the first photo
// mirrored on wet cobbles.
export const CITY = `${SHARED}
vec3 lamp(float r) {
  return r < .45 ? rgb(255., 176., 92.) : r < .7 ? rgb(255., 112., 128.) : r < .86 ? rgb(255., 214., 160.) : rgb(120., 190., 210.);
}
vec3 lights(vec2 w, float room, float other, float soft) {
  vec3 c = vec3(0.);
  vec2 q = w / room;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = floor(q) + vec2(x, y), r = chances(g + other), s = chances(g + other + 5.);
    if (s.x > .55) continue;
    float wide = .16 + .26 * s.y;
    float far = length(q - g - .5 - (r - .5) * .9 - .06 * vec2(sin(time * .3 + r.x * 9.), cos(time * .25 + r.y * 9.)));
    c += lamp(r.y) * smoothstep(wide, wide - soft, far) * (.5 + .65 * smoothstep(wide * .55, wide, far))
      * (.65 + .35 * sin(time * (.4 + r.x) + r.y * 40.));
  }
  return c;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio), w = p + vec2(0., scroll);
  float dim = 1. - .45 * look.x;
  vec3 c = mix(rgb(44., 18., 52.), rgb(22., 10., 34.), p.y / size.y);
  c = mix(c, rgb(84., 26., 58.), .55 * clouds(w * .0022 + 3.));
  c += lights(w - vec2(0., scroll * .55), 150., 3., .03) * .17 + lights(w - vec2(0., scroll * .3), 82., 11., .05) * .12;
  c *= dim;
  vec4 all = vec4(c, 1.);

  for (int i = 0; i < 5; i++) {
    float top = photos[i].x, under = photos[i].y, f = float(i), reach = size.y * .62;
    if (photos[i].z < .5 || p.y < top - 140. || p.y > under + reach) continue;
    if (p.y < under) {
      // The photo comes out of the night, as through a wet window.
      float drip = (clouds(vec2(p.x * .02, f + 2.)) - .4) * 52.;
      all.a *= i == 0 ? 0. : 1. - smoothstep(-90., 60., p.y - top - drip);
      continue;
    }
    // Cobbles, smaller and smaller towards the photo.
    float v = (p.y - under) / reach, near = 1. / (v * 1.25 + .16);
    vec2 q = vec2((p.x - size.x * .5) * near * .0105, near * 7.5);
    q.x += .5 * mod(floor(q.y), 2.);
    vec2 cell = floor(q), spot = fract(q) - .5 + (chances(cell) - .5) * .1;
    float other = chance(cell + f), sharp = clamp(v * 3.2, 0., 1.);
    float edge = mix(max(abs(spot.x) * 1.02, abs(spot.y) * 1.04), length(spot) * .93, .38);
    float stone = mix(.72, smoothstep(.47, .36, edge), sharp);
    vec3 k = mix(rgb(18., 9., 26.), rgb(74., 44., 72.) * (.7 + .5 * other), stone * (.6 + .5 * (spot.y + .5)));
    k += rgb(255., 170., 110.) * .17 * stone * smoothstep(.05, -.42, spot.y) * sharp;
    // Drops in the puddles.
    vec2 pool = vec2((p.x - size.x * .5) * near * .004, near * 2.), r = chances(floor(pool) + 4.);
    float age = fract(time * .55 + r.x * 7.);
    float ring = smoothstep(.05, 0., abs(length(fract(pool) - .5 - (r - .5) * .4) - age * .42)) * (1. - age) * step(.35, r.y);
    float puddle = smoothstep(.52, .6, clouds(vec2(p.x * near * .004, near * 2.2) + f));
    float cover = mix(mix(.96, .5 + .25 * other, stone), .3, puddle * .8);
    cover = mix(max(cover, ring * .5), .04, smoothstep(.05, 0., v));
    k = mix(k, rgb(255., 196., 170.), ring * .8) * dim;
    float fade = smoothstep(.42, 1., v);
    // Only the first photo has its mirror.
    all = vec4(mix(k, c, fade), i == 0 ? max(cover, fade) : 1.);
  }
  float lane = floor(p.x * .45 + p.y * .045);
  float rain = step(.988, chance(vec2(lane, 3.))) * smoothstep(.82, 1., fract(p.y * .0013 - time * .95 + chance(vec2(lane, 8.))));
  lay(all, rgb(255., 220., 214.) * dim, rain * .3);
  show(all);
}`;
