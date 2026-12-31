/*
 * The mark as something you could really cut: butter, cheese, wood, a jumper. Every pixel is worked
 * out from the shape of the mark, so what was inside the block shows where the knife went through.
 * Drawn once, into build/page/marks, by marks/draw.mjs.
 */
const NAMES = ['cobalt', 'butter', 'cheese', 'melon', 'wood', 'cake', 'chrome', 'knit', 'sponge', 'marble', 'chocolate', 'turf', 'jelly', 'terrazzo', 'brick'] as const;

const shader = (id: number): string => /* glsl */ `#version 300 es
precision highp float;
precision highp int;
#define ID ${id}
out vec4 color;
uniform vec2 size;
uniform vec2 shift;
uniform float yaw;
uniform float pitch;

float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
/* Distance to the nearest of scattered points, the second nearest, and a number for the nearest. */
vec3 cells(vec3 p) {
  vec3 i = floor(p), f = fract(p); vec3 best = vec3(9., 9., 0.);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(x, y, z), c = i + g;
    vec3 o = vec3(hash(c), hash(c + 31.7), hash(c + 71.3));
    float d = length(g + o - f);
    if (d < best.x) best = vec3(d, best.x, hash(c + 113.));
    else if (d < best.y) best.y = d;
  }
  return best;
}

float corner(vec2 p, vec2 b, vec4 r) { /* r: right top, right bottom, left top, left bottom */
  r.xy = p.x > 0. ? r.xy : r.zw; r.x = p.y > 0. ? r.x : r.y;
  vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x;
}
const float THICK = ${id === 5 ? '.40' : id === 7 ? '.27' : '.33'};
float slab(float d, float z, float e) { vec2 w = vec2(d + e, abs(z) - THICK + e); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - e; }
float leftPart(vec2 p) { return corner(p - vec2(-.375, 0.), vec2(.625, 1.), vec4(.1, .1, .5, .5)); }
float rightPart(vec2 p) { return corner(p - vec2(.725, 0.), vec2(.275, 1.), vec4(.275)); }
/* The block before it was cut. */
float whole(vec2 p) { return corner(p, vec2(1.), vec4(.5)); }

vec2 stitch(vec2 p) { p = p / vec2(.105, .083); p.y += abs(fract(p.x) - .5) * 1.1; return p; }

float map(vec3 p) {
  float edge = ID == 6 ? .17 : ID == 12 ? .17 : ID == 0 ? .07 : ID == 7 || ID == 11 ? .12 : ID == 2 || ID == 4 || ID == 3 ? .025 : .045;
  float d = min(slab(leftPart(p.xy), p.z, edge), slab(rightPart(p.xy), p.z, edge));
  if (d > .25) return d - .08;
#if ID == 1
  d += .012 * sin(p.y * 9. + noise(p * 3.) * 5.) * smoothstep(.1, .35, p.z) + .006 * noise(p * 14.);
#elif ID == 2
  float hole = 9.;
  for (int i = 0; i < 26; i++) {
    float f = float(i); vec3 c = vec3(hash(vec3(f, 1.3, 2.1)) * 2.1 - 1.05, hash(vec3(f, 4.7, 9.2)) * 2.1 - 1.05, hash(vec3(f, 8.1, 3.3)) * .8 - .4);
    hole = min(hole, length(p - c) - .055 - .13 * hash(vec3(f, 2.2, 7.7)));
  }
  d = max(d, -hole); d += .003 * noise(p * 30.);
#elif ID == 4
  d += .004 * sin(length(p.xy * vec2(1., .35) + vec2(2.2, .4)) * 90. + fbm(p * 3.) * 4.);
#elif ID == 5
  float top = smoothstep(.16, .2, p.z);
  float drip = .10 + .16 * noise(vec3(p.xy * 5., 1.)) ;
  float glaze = max(min(leftPart(p.xy), rightPart(p.xy)) - .03, abs(p.z - .36 + drip * .5) - .06 - drip * .5) - .03;
  d += .012 * fbm(p * 22.) * (1. - top);
  d = min(d, glaze);
#elif ID == 6
  { float mx = p.x < .35 ? (p.x + .375) / .625 : (p.x - .725) / .275; d -= .09 * smoothstep(-.1, .3, p.z) * (1. - .5 * mx * mx) * (1. - .45 * p.y * p.y); }
#elif ID == 7
  vec2 s = stitch(vec2(p.x, p.y + (THICK - p.z) * .85 * clamp(p.y * 1.6, -1., 1.))); vec2 f = fract(vec2(s.x * 2., s.y));
  float bump = pow(sin(3.1416 * f.x), .6) * pow(sin(3.1416 * f.y), .5);
  d -= .035 * bump - .02; d += .008 * noise(vec3(p.xy * 90., p.z * 60.));
#elif ID == 8
  float green = smoothstep(-.11, -.13, p.z);
  vec3 c = cells(p * 7.); vec3 e = cells(p * 15. + 3.);
  d += (1. - green) * (.07 * smoothstep(.42, .1, c.x) + .03 * smoothstep(.4, .1, e.x)) + green * .03 * fbm(p * vec3(26., 26., 26.));
#elif ID == 10
  vec2 q = abs(fract(vec2(p.x / .3125 + .0, p.y / .4 + .0)) - .5);
  d += .055 * smoothstep(.36, .49, max(q.x, q.y)) * smoothstep(.1, .3, p.z);
#elif ID == 11
  d -= .13 * pow(noise(vec3(p.xy * 46., p.z * 9.)), 1.4) * smoothstep(-.05, .3, p.z) - .02; d += .01 * noise(p * 30.);
#elif ID == 14
  vec2 g = p.xy; float lo = leftPart(p.xy) < rightPart(p.xy) ? 1. : 0.;
  vec2 stepBy = lo > .5 ? vec2(.3125, .3333) : vec2(.275, .3333);
  vec2 from = lo > .5 ? vec2(-1., -1.) : vec2(.45, -1.);
  vec2 q = (fract((g - from) / stepBy) - .5) * stepBy;
  float inside = max(leftPart(g) * lo + rightPart(g) * (1. - lo), -9.);
  float stud = max(length(q) - .098, abs(p.z - THICK) - .085) - .012;
  vec2 mid = from + (floor((g - from) / stepBy) + .5) * stepBy;
  if (min(leftPart(mid), rightPart(mid)) < -.09) d = min(d, stud);
#endif
  return d * (ID == 7 || ID == 8 || ID == 11 ? .55 : ID == 2 || ID == 5 || ID == 14 || ID == 10 ? .8 : .95);
}

vec3 normal(vec3 p) {
  float h = ID == 7 || ID == 11 ? .0022 : .0012; vec2 e = vec2(1., -1.) * h;
  return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
}
const vec3 KEY = normalize(vec3(-.62, .66, .95));
float shadow(vec3 p, vec3 dir) {
  float lit = 1., t = .02;
  for (int i = 0; i < 40; i++) { float d = map(p + dir * t); lit = min(lit, 9. * d / t); t += clamp(d, .012, .16); if (lit < .004 || t > 3.) break; }
  lit = clamp(lit, 0., 1.); return lit * lit * (3. - 2. * lit);
}
float nook(vec3 p, vec3 n) { float s = 0., k = 1.; for (int i = 1; i <= 5; i++) { float h = .045 * float(i); s += (h - map(p + n * h)) * k; k *= .72; } return clamp(1. - 2.2 * s, 0., 1.); }

/* A studio: two large soft lamps and a strip, over a dark room. */
vec3 studio(vec3 d) {
  vec3 c = mix(vec3(.10, .11, .13), vec3(.42, .45, .5), smoothstep(-.4, 1., d.y * .7 + d.z * .5));
  if (ID == 6) c = mix(vec3(.02, .025, .04), vec3(.34, .46, .78), smoothstep(-.12, .75, d.y)) + vec3(1., .62, .36) * .8 * exp(-pow((d.y + .10) * 7., 2.)) + .05;
  float a = smoothstep(.30, .22, max(abs(dot(d, normalize(vec3(.8, .55, 0.)))), abs(d.z - .62) * 1.5)) * step(0., d.z);
  float b = smoothstep(.12, .07, abs(d.x + .55 + d.y * .2)) * step(-.1, d.z);
  float s = smoothstep(.05, .02, abs(d.y + .52)) * step(0., d.z);
  return c + a * 3.6 + b * 2.4 + s * 1.6;
}

struct Skin { vec3 tone; float shine; float rough; float soft; };

vec3 ground() {
  return ID == 0 ? vec3(.98, .76, .06) : ID == 1 ? vec3(.52, .74, .90) : ID == 2 ? vec3(.72, .05, .15) : ID == 3 ? vec3(.55, .85, .70) : ID == 4 ? vec3(.90, .83, .72)
       : ID == 5 ? vec3(.62, .50, .88) : ID == 6 ? vec3(.21, .06, .50) : ID == 7 ? vec3(.86, .87, .85) : ID == 8 ? vec3(.93, .52, .66) : ID == 9 ? vec3(.03, .20, .17)
       : ID == 10 ? vec3(.93, .80, .62) : ID == 11 ? vec3(.45, .72, .95) : ID == 12 ? vec3(.80, .90, .82) : ID == 13 ? vec3(.78, .34, .20) : vec3(.05, .20, .75);
}

Skin skin(vec3 p, vec3 n) {
  float rim = whole(p.xy);
#if ID == 0
  return Skin(vec3(.045, .15, .72), .5, .35, .1);
#elif ID == 1
  float v = noise(p * vec3(2., 10., 6.));
  return Skin(mix(vec3(.96, .66, .14), vec3(1., .78, .28), v), .28, .5, .55);
#elif ID == 2
  float wax = smoothstep(-.06, -.045, rim);
  return Skin(mix(mix(vec3(.97, .66, .13), vec3(1., .76, .26), fbm(p * 5.)), vec3(.97, .56, .06), wax), .22, .55, .5);
#elif ID == 3
  float line = fbm(p * 4.) * .02;
  vec3 flesh = mix(vec3(.90, .09, .10), vec3(.98, .24, .20), fbm(p * vec3(7., 7., 7.)));
  vec2 g = p.xy * 4.2; vec2 i = floor(g); vec2 o = vec2(hash(vec3(i, 1.)), hash(vec3(i, 2.))) * .6 + .2;
  vec2 q = fract(g) - o; float turnBy = hash(vec3(i, 5.)) * 6.28; q = mat2(cos(turnBy), -sin(turnBy), sin(turnBy), cos(turnBy)) * q;
  float seed = smoothstep(.13, .11, length(q * vec2(1.6, 1.))) * step(.25, hash(vec3(i, 3.))) * step(rim, -.24);
  vec3 c = mix(flesh, vec3(.03, .015, .01), seed);
  c = mix(c, vec3(.93, .95, .78), smoothstep(-.17, -.12, rim + line));
  c = mix(c, vec3(.45, .70, .28), smoothstep(-.085, -.06, rim));
  float stripe = smoothstep(.45, .55, fbm(vec3(p.xy * 6., p.z * 1.5)));
  c = mix(c, mix(vec3(.03, .22, .07), vec3(.20, .50, .14), stripe), smoothstep(-.05, -.04, rim));
  return Skin(c, .35 + seed * .4, .35, .25);
#elif ID == 4
  float ring = length(p.xy * vec2(1., .35) + vec2(2.2, .4)) * 14. + fbm(p * 2.4) * 1.6 + p.z * .8;
  float grainLine = fract(ring); vec3 c = mix(vec3(.80, .55, .30), vec3(.55, .30, .13), smoothstep(.25, .95, grainLine) * .8);
  c *= .86 + .28 * noise(vec3(p.x * 60., p.y * 7., p.z * 60.));
  c = mix(c, vec3(.17, .10, .065) * (.6 + .8 * fbm(p * 14.)), smoothstep(-.045, -.03, rim));
  return Skin(c, .12, .6, .05);
#elif ID == 5
  float drip = .10 + .16 * noise(vec3(p.xy * 5., 1.));
  if (p.z > .36 - drip - .01 && min(leftPart(p.xy), rightPart(p.xy)) > -.08 || p.z > .34) {
    vec3 c = vec3(.96, .38, .58);
    vec2 g = p.xy * 8.5; vec2 i = floor(g); vec2 q = fract(g) - .5 - (vec2(hash(vec3(i, 1.)), hash(vec3(i, 2.))) - .5) * .4; float a = hash(vec3(i, 7.)) * 3.14;
    q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; float s = smoothstep(.10, .07, length(vec2(max(abs(q.x) - .18, 0.), q.y))) * step(.38, p.z + .02);
    float h = hash(vec3(i, 9.)); vec3 k = h < .25 ? vec3(.98, .78, .05) : h < .5 ? vec3(.10, .28, .85) : h < .75 ? vec3(.98) : vec3(.10, .62, .45);
    return Skin(mix(c, k, s), .7, .2, .2);
  }
  float layer = abs(fract(p.z * 3.6 + .1) - .5);
  vec3 c = mix(vec3(.93, .72, .40), vec3(.99, .95, .86), smoothstep(.36, .39, layer));
  return Skin(c * (.82 + .3 * fbm(p * 26.)), .06, .8, .25);
#elif ID == 6
  return Skin(vec3(.92, .94, .97), 1., 0., 0.);
#elif ID == 7
  vec2 s = floor(stitch(vec2(p.x, p.y + (THICK - p.z) * .85 * clamp(p.y * 1.6, -1., 1.)))); float r = mod(s.y + 40., 12.); float x = mod(s.x + 40., 8.);
  float d = abs(x - 4.); bool on = r < 1. || r == 2. && mod(x, 2.) < 1. || r > 3. && r < 11. && abs(d + abs(r - 7.) - 3.) < .6 || r == 7. && d < 1.;
  vec3 c = on ? vec3(.93, .92, .86) : vec3(.045, .13, .50);
  return Skin(c * (.8 + .35 * noise(p * 70.)), .03, .9, .25);
#elif ID == 8
  float green = smoothstep(-.11, -.13, p.z);
  return Skin(mix(vec3(.99, .72, .08), vec3(.05, .36, .16) * (.7 + .8 * fbm(p * 30.)), green), .04, .9, .25);
#elif ID == 9
  float v = fbm(p * 2.2 + fbm(p * 3.) * 1.8); float vein = pow(1. - abs(v * 2. - 1.), 14.); float thin = pow(1. - abs(fbm(p * 5. + 4.) * 2. - 1.), 22.);
  return Skin(mix(vec3(.93, .92, .90), vec3(.25, .27, .30), clamp(vein * .85 + thin * .5, 0., 1.)), .8, .08, .1);
#elif ID == 10
  vec3 c = vec3(.17, .065, .03); vec3 k = cells(p * 6.); float nut = smoothstep(.24, .2, k.x) * step(.55, k.z) * (1. - smoothstep(.2, .3, p.z));
  return Skin(mix(c, vec3(.85, .60, .32), nut), .6, .22, .08);
#elif ID == 11
  float soil = smoothstep(.08, -.04, p.z + .1 * noise(p * 9.));
  float tip = smoothstep(.2, .5, p.z); vec3 g = mix(vec3(.05, .22, .03), vec3(.36, .62, .10), tip * (.4 + .9 * noise(p * vec3(24., 24., 5.))));
  return Skin(mix(g, vec3(.17, .085, .04) * (.5 + fbm(p * 18.)), soil), .06, .8, .2);
#elif ID == 13
  vec3 k = cells(p * 5.2); vec3 j = cells(p * 11. + 5.); vec3 c = vec3(.94, .92, .87);
  float chip = smoothstep(.08, .10, k.y - k.x) * step(.25, k.z); float small = smoothstep(.12, .15, j.y - j.x) * step(.6, j.z);
  vec3 q = k.z < .45 ? vec3(.06, .18, .66) : k.z < .62 ? vec3(.92, .56, .08) : k.z < .8 ? vec3(.70, .08, .18) : vec3(.07, .33, .28);
  return Skin(mix(mix(c, q * 1.05, small), q, chip), .65, .12, .05);
#elif ID == 14
  bool isRight = rightPart(p.xy) < leftPart(p.xy);
  return Skin(isRight ? vec3(.98, .74, .04) : vec3(.80, .035, .05), .75, .12, .08);
#else
  return Skin(vec3(.9), .5, .3, .2);
#endif
}

vec3 table(vec3 p) {
  vec3 c = ground(); float lit = shadow(p + vec3(0., 0., .003), KEY); float near = nook(p, vec3(0., 0., 1.));
  float fall = 1.06 - .11 * dot(p.xy - vec2(-1., 1.), p.xy - vec2(-1., 1.)) * .16;
  c *= mix(vec3(.30, .31, .40), vec3(1.), lit) * mix(.62, 1., near) * fall;
  return c;
}

vec3 light(vec3 p, vec3 ray) {
  vec3 n = normal(p); Skin s = skin(p, n);
  float lit = shadow(p + n * .006, KEY), near = nook(p, n);
  float face = dot(n, KEY); float wrap = clamp((face + s.soft) / (1. + s.soft), 0., 1.);
  vec3 through = mix(vec3(1.), s.tone, .7) * s.soft;
  vec3 c = s.tone * (wrap * mix(through * .5, vec3(1.), lit) * 1.18 + near * mix(vec3(.20, .22, .28), vec3(.46, .48, .52), n.z * .5 + .5));
  c += s.tone * ground() * .22 * clamp(-n.z * .5 + .55, 0., 1.) * near;
  vec3 r = reflect(ray, n); float glance = pow(1. - clamp(dot(n, -ray), 0., 1.), 5.);
  vec3 h = normalize(KEY - ray); float gloss = pow(clamp(dot(n, h), 0., 1.), mix(420., 12., s.rough));
#if ID == 6
  vec3 seen = mix(ground() * 1.5, studio(r), smoothstep(-.12, .12, r.z));
  float hit = 0.; float t = .03; for (int i = 0; i < 24; i++) { float d = map(p + n * .01 + r * t); if (d < .003) { hit = 1.; break; } t += d; if (t > 2.2) break; }
  return mix(seen, vec3(.12, .13, .16) + .25 * s.tone * near, hit * .75) * s.tone * mix(.55, 1., near) + gloss * 1.4;
#endif
  c += s.shine * (.045 + .7 * glance) * studio(r) * near * (1. - s.rough * .8);
  c += s.shine * gloss * lit * mix(1.5, .25, s.rough);
  return c;
}

vec3 look(vec2 at) {
  vec2 uv = (at - .5 * size) / size.y;
  mat3 ry = mat3(cos(yaw), 0., -sin(yaw), 0., 1., 0., sin(yaw), 0., cos(yaw));
  mat3 rx = mat3(1., 0., 0., 0., cos(pitch), sin(pitch), 0., -sin(pitch), cos(pitch));
  mat3 cam = ry * rx; vec3 from = cam * vec3(0., 0., 5.75), ray = normalize(cam * vec3(uv, -2.05));
  float t = 3.6; bool hit = false; float flat_ = (-THICK - from.z) / ray.z;
  for (int i = 0; i < 130; i++) { float d = map(from + ray * t); if (d < .0009 * t * .4) { hit = true; break; } t += d; if (t > flat_) break; }
  if (!hit || t > flat_) return table(from + ray * flat_);
  vec3 p = from + ray * t;
#if ID == 12
  /* Jelly: the light goes in, takes on colour, and comes out on the other side. */
  vec3 n = normal(p); float glance = .04 + .96 * pow(1. - clamp(dot(n, -ray), 0., 1.), 5.);
  vec3 into = refract(ray, n, 1. / 1.33); vec3 q = p - n * .012; float went = 0.;
  for (int i = 0; i < 60; i++) { float d = -map(q); if (d < .001) break; q += into * d; went += d; }
  vec3 m = -normal(q); vec3 away = refract(into, m, 1.33); if (dot(away, away) < .01) away = reflect(into, m);
  vec3 behind = away.z < -.01 && q.z > -THICK ? ground() * (.8 + .5 * smoothstep(1.3, .2, length(q.xy + away.xy / -away.z * (q.z + THICK)))) : studio(away) * .5;
  float bubble = 0.; vec3 k = cells((p + into * .25) * 9.); bubble = smoothstep(.12, .09, k.x) * step(.72, k.z);
  vec3 tint = exp(-went * vec3(.22, 3.4, 2.3)); vec3 h = normalize(KEY - ray);
  vec3 c = behind * tint + vec3(.42, .012, .05) * (1. - tint.y) * (.55 + .6 * clamp(dot(n, KEY), 0., 1.)) + bubble * vec3(.4, .1, .12);
  return mix(c, studio(reflect(ray, n)), glance) + 1.6 * pow(clamp(dot(n, h), 0., 1.), 260.);
#endif
  return light(p, ray);
}

void main() {
  vec2 at = gl_FragCoord.xy + shift; vec3 c = look(at);
  c *= .80; c = mix(c, .72 + (1. - exp(-(c - .72) * 2.2)) * .28, step(.72, c)); c = mix(vec3(dot(c, vec3(.25, .65, .1))), c, 1.1);
  c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c += (hash(vec3(gl_FragCoord.xy, 3.)) - .5) / 255.;
  color = vec4(c, 1.);
}`;

const [W, H] = [1920, 1080];
const canvas = document.querySelector<HTMLCanvasElement>('#c')!;
canvas.width = W;
canvas.height = H;
const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false })!;
const sum = document.createElement('canvas');
sum.width = W;
sum.height = H;
const total = sum.getContext('2d', { willReadFrequently: true })!;

const compile = (type: number, source: string): WebGLShader => {
  const part = gl.createShader(type)!;
  gl.shaderSource(part, source);
  gl.compileShader(part);
  if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part) ?? 'The shader did not compile');
  return part;
};
const programs = new Map<number, WebGLProgram>();
const program = (id: number): WebGLProgram => {
  const made = programs.get(id);
  if (made) return made;
  const whole = gl.createProgram();
  gl.attachShader(whole, compile(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}'));
  gl.attachShader(whole, compile(gl.FRAGMENT_SHADER, shader(id)));
  gl.linkProgram(whole);
  if (!gl.getProgramParameter(whole, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(whole) ?? 'The program did not link');
  programs.set(id, whole);
  return whole;
};
const pause = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

Object.assign(window, {
  names: NAMES,
  /** One picture, `samples` by `samples` looks for each dot, in strips so that nothing waits too long. */
  async draw(name: (typeof NAMES)[number], yaw: number, pitch: number, samples = 2, small = 1): Promise<string> {
    const [w, h] = [Math.round(W / small), Math.round(H / small)];
    const made = program(NAMES.indexOf(name));
    gl.useProgram(made);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.SCISSOR_TEST);
    const put = (key: string, ...values: number[]): void => {
      const spot = gl.getUniformLocation(made, key);
      if (values.length === 2) gl.uniform2f(spot, values[0]!, values[1]!);
      else gl.uniform1f(spot, values[0]!);
    };
    put('size', w, h);
    put('yaw', yaw);
    put('pitch', pitch);
    sum.width = w;
    sum.height = h;
    const looks = samples * samples;
    for (let look = 0; look < looks; look += 1) {
      put('shift', ((look % samples) + 0.5) / samples - 0.5, (Math.floor(look / samples) + 0.5) / samples - 0.5);
      for (let y = 0; y < h; y += 135) {
        gl.scissor(0, y, w, 135);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.finish();
        await pause();
      }
      total.globalAlpha = 1 / (look + 1);
      total.drawImage(canvas, 0, H - h, w, h, 0, 0, w, h);
    }
    return sum.toDataURL('image/jpeg', 0.96);
  },
});
