import { SHARED } from './drawing';

// A winter night: northern lights, hills, and snow that gathers on the edges of the
// photos.
export const SNOW = `${SHARED}
float flakes(vec2 p, float room, float speed, float other) {
  p.x += sin(p.y * .008 + time * .4 + other) * 22. + time * 8.;
  p.y -= time * speed;
  vec2 r = chances(floor(p / room) + other);
  if (r.x > .62) return 0.;
  float wide = .035 + .075 * r.y;
  return smoothstep(wide, wide * .25, length(fract(p / room) - .5 - (r - .5) * .6)) * (.45 + .55 * r.y);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x / ratio, size.y - gl_FragCoord.y / ratio), w = p + vec2(0., scroll);
  float y = p.y / size.y, x = p.x / min(size.x, 900.);
  vec3 c = mix(rgb(7., 17., 42.), rgb(32., 68., 112.), smoothstep(0., .95, y));
  // The northern lights, in three curtains.
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    float under = y - clouds(vec2(x * 1.5 + f * 4. + time * .03, time * .035 + f)) * .62 - .02 - f * .07 - progress * .1;
    float light = smoothstep(.03, 0., under) * exp(under * mix(5., 8., f * .5))
      * (.55 + .45 * noise(vec2(x * 34. + clouds(vec2(x * 5., time * .1)) * 9., time * .25 + f)));
    c += mix(rgb(60., 214., 170.), rgb(120., 96., 214.), smoothstep(0., -.34, under) + f * .12) * light * .4;
  }
  vec2 cell = floor(p * .24);
  c += step(.99, chance(cell)) * smoothstep(.4, 0., length(fract(p * .24) - .5)) * (.4 + .6 * chance(cell + 3.)) * max(0., 1. - y);
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    float d = p.y - size.y * (.72 + f * .1) - progress * size.y * (.04 + f * .05)
      + (clouds(vec2(p.x * (.0045 - f * .0008) + f * 20. + scroll * .0002, f)) - .45) * size.y * .3;
    vec3 k = mix(rgb(62., 98., 150.), rgb(24., 52., 96.), smoothstep(0., size.y * .22, d)) * (1. - .13 * f);
    k += .07 * (clouds(p * .02 + f) - .5) + rgb(90., 190., 170.) * .25 * smoothstep(14., 0., d);
    c = mix(c, k, smoothstep(-1., 1.5, d));
  }
  float dim = 1. - .38 * look.x;
  vec4 all = vec4(c * dim, 1.);

  for (int i = 0; i < 5; i++) {
    float top = photos[i].x, end = photos[i].y, f = float(i);
    if (photos[i].z < .5 || p.y < top - 200. || p.y > end + 420.) continue;
    // Ice on the upper edge.
    float ice = (clouds(w * .018) - .5) * 90. + (1. - abs(2. * noise(w * .05 + f) - 1.)) * 26.;
    float inside = i == 0 ? 999. : p.y - top - 40. - ice, near = step(p.y, end + 20.);
    all.a *= 1. - smoothstep(-26., 30., inside) * near;
    lay(all, rgb(214., 236., 250.) * dim, smoothstep(-46., 0., inside) * (1. - smoothstep(0., 60., inside)) * near * .75 * (.5 + clouds(w * .07)));
    // Two drifts of snow on the lower edge.
    float back = p.y - end + 60. + sin(p.x * .006 + f * 2. + 1.) * 34. + (clouds(vec2(p.x * .009, f * 3.)) - .5) * 60.;
    float front = p.y - end - 8. + sin(p.x * .0045 + f * 2. + 3.6) * 30. + (clouds(vec2(p.x * .007 + 9., f * 3.)) - .5) * 50.;
    if (back < -3.) continue;
    vec3 k = mix(rgb(238., 244., 252.), rgb(128., 166., 212.), smoothstep(0., 120., back)) - .05 * clouds(w * vec2(.012, .05));
    lay(all, k * dim, smoothstep(-2., 2., back) * (1. - smoothstep(end + 60., end + 330., p.y)));
    k = mix(rgb(250., 252., 255.), rgb(96., 138., 192.), smoothstep(0., 190., front));
    k = mix(k, rgb(30., 62., 108.), smoothstep(120., 330., front)) - .06 * clouds(w * vec2(.01, .04) + 7.);
    k += step(.996, chance(floor(w * .5))) * (.5 + .5 * sin(time * 2. + chance(floor(w * .5) + 2.) * 50.)) * .3;
    lay(all, k * dim, smoothstep(-2., 2., front) * (1. - smoothstep(end + 150., end + 410., p.y)));
  }
  lay(all, vec3(1.), flakes(p, 34., 38., 1.) * .38 + flakes(p, 58., 62., 5.) * .64 + flakes(p, 120., 105., 9.) * .68);
  show(all);
}`;
