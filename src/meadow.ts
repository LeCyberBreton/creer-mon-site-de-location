import { SHARED } from './drawing';

// A day in the country: the light turns from morning to afternoon as the page goes
// down, then night falls on its end, with fireflies. Lavender, wheat and poppies
// grow in front of the photos, and the wind bends them.
export const MEADOW = `${SHARED}
vec3 day(float t) {
  vec3 c = mix(rgb(226., 216., 240.), rgb(255., 238., 178.), smoothstep(.05, .5, t));
  return mix(c, rgb(252., 205., 98.), smoothstep(.6, 1., t));
}
// A row of plants: their foot, the room for each one, their height, the colour of
// the ground that they come out of, and how much light they get.
void row(inout vec4 all, vec2 p, float foot, float room, float tall, float other, vec3 ground, float light) {
  if (p.y < foot - tall * 1.5 || p.y > foot + 60.) return;
  float gust = (clouds(vec2(p.x * .003 - time * .28, other)) - .45) * 2., thick = tall / 150. + .25;
  for (int j = -3; j <= 3; j++) {
    float i = floor(p.x / room) + float(j);
    vec2 r = chances(vec2(i, other)), s = chances(vec2(i, other + 9.));
    float high = tall * (.55 + .6 * r.y), v = (foot + 18. * s.x - p.y) / high;
    if (v < 0. || v > 1.12) continue;
    float bend = (gust * .34 + (s.y - .5) * .5 + sin(time * 1.4 + i * 1.7) * .05) * high * .55;
    float middle = (i + .5 + (r.x - .5)) * room + bend * v * v, far = abs(p.x - middle);
    vec3 stem = mix(rgb(74., 112., 58.), rgb(150., 158., 76.), s.x);
    float a = smoothstep(1., -.4, far - mix(2.1, .7, v) * (thick + .15));
    vec3 k = mix(stem * .72, stem * 1.12, v);
    if (s.y < .5) {
      // Lavender.
      float q = (v - .62) / .38;
      if (q > 0. && q < 1.) {
        float bud = .55 + .45 * abs(sin(q * 22.)), wide = 5.4 * (1. - q * .7) * bud * thick, b = smoothstep(1., -.6, far - wide);
        k = mix(k, mix(rgb(92., 62., 158.), rgb(176., 138., 226.), bud * .6 + .4 * smoothstep(wide, -wide, p.x - middle)), b);
        a = max(a, b);
      }
    } else if (s.y < .82) {
      // Wheat.
      float q = (v - .72) / .3;
      if (q > 0. && q < 1.) {
        float grain = abs(sin(q * 17. + (p.x > middle ? 1.2 : 0.))), wide = 4.6 * (1. - q * q) * (.55 + .45 * grain) * thick;
        float b = smoothstep(1., -.6, far - wide);
        k = mix(k, mix(rgb(198., 140., 48.), rgb(255., 218., 128.), grain), b);
        a = max(max(a, b), smoothstep(1., 0., abs(far - wide - 3. * q) + .2) * .5 * step(.2, q));
      }
    } else {
      // Poppies.
      vec2 q = (p - vec2(middle, foot + 18. * s.x - high * .93)) / (11. * thick);
      q.y *= 1.25;
      float turn = atan(q.y, q.x), b = smoothstep(.08, -.06, length(q) - .9 - .12 * sin(turn * 4. + i) - .05 * sin(turn * 9.));
      vec3 petal = mix(rgb(196., 34., 36.), rgb(250., 96., 62.), smoothstep(.9, -.8, q.y + .3 * sin(turn * 4. + i)));
      k = mix(k, mix(petal, rgb(48., 18., 34.), smoothstep(.34, .2, length(q))), b);
      a = max(a, b);
    }
    lay(all, mix(ground, k * light, smoothstep(-.05, .4, v)), a);
  }
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio), w = p + vec2(0., scroll);
  float y = p.y / size.y;
  float night = max(look.x, smoothstep(last.x + 90., last.x + 330., p.y)), shade = 1. - .55 * look.x;
  vec3 c = mix(day(progress + (y - .5) * .16), rgb(236., 140., 104.), smoothstep(last.x - 160., last.x + 120., p.y));
  c = mix(c, mix(rgb(52., 30., 74.), rgb(74., 38., 84.), look.x * smoothstep(.2, 1., y)), night);
  float sun = length(p - vec2(size.x * .78, size.y * (.12 + .75 * progress))) / min(size.x, 900.);
  c += (rgb(255., 240., 196.) - c) * exp(-sun * 3.2) * .55 * (1. - night);
  c *= .985 + .03 * noise(w * vec2(.6, .05)) * noise(w * vec2(.05, .6));
  if (night > 0.) {
    // Fireflies.
    vec2 q = w * .011 + vec2(0., time * .03), r = chances(floor(q) + 3.);
    float far = length(fract(q) - .5 - .3 * vec2(sin(time * .6 + r.x * 30.), cos(time * .45 + r.y * 30.)));
    c += rgb(255., 214., 110.) * night * step(.45, r.y) * smoothstep(.2, 1., sin(time * 1.1 + r.x * 60.))
      * (smoothstep(.05, 0., far) + .3 * smoothstep(.19, 0., far)) * .8;
  }

  vec4 all = vec4(c, 1.);
  for (int i = 0; i < 5; i++) {
    float top = photos[i].x, under = photos[i].y, f = float(i);
    if (photos[i].z < .5 || p.y < top - 30. || p.y > under + 80.) continue;
    // The line of a hill on the upper edge.
    float hill = i == 0 ? -999. : top + 34. + sin(p.x * .0065 + f * 2.) * 26. + (clouds(vec2(p.x * .01, f)) - .5) * 22.;
    if (p.y > hill && p.y < under - 8.) all.a *= 1. - smoothstep(hill, hill + 1.8, p.y) * (1. - smoothstep(under - 10., under - 8., p.y));
    if (p.y < under - 330.) continue;
    vec3 far = mix(c, rgb(150., 140., 90.) * shade, .35);
    row(all, p, under - 26., 15., 92., f + 1., far, .98 * shade);
    lay(all, mix(far, c, smoothstep(under - 40., under + 6., p.y)), smoothstep(under - 52., under - 6., p.y + sin(p.x * .02) * 6.));
    row(all, p, under - 6., 23., 150., f + 3., c, .9 * shade);
    row(all, p, under + 18., 40., 215., f + 5., c, shade);
    lay(all, c, smoothstep(under - 6., under + 44., p.y));
  }
  // The meadow by night, at the very end.
  if (p.y > last.y - 330.) {
    vec3 k = rgb(24., 12., 42.);
    row(all, p, last.y - 36., 17., 120., 21., k, .42);
    row(all, p, last.y, 34., 200., 25., k, .26);
    lay(all, k, smoothstep(last.y - 110., last.y + 10., p.y));
  }
  show(all);
}`;
