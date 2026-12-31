p='src/marks.ts'; s=open(p,encoding='utf8').read()
def r(a,b,n=1):
    global s
    assert a in s, a
    s=s.replace(a,b,n)
r("float edge = ID == 0 || ID == 6 || ID == 12 ? .07 :","float edge = ID == 6 ? .30 : ID == 12 ? .17 : ID == 0 ? .07 :")
r("vec3(0., 0., 7.4)","vec3(0., 0., 5.75)"); r("float t = 5.2;","float t = 3.6;")
r("""  c = (c * (2.51 * c * .62 + .03)) / (c * .62 * (2.43 * c * .62 + .59) + .14) * .62 * 1.18;""","""  c *= .80; c = mix(c, .72 + (1. - exp(-(c - .72) * 2.2)) * .28, step(.72, c)); c = mix(vec3(dot(c, vec3(.25, .65, .1))), c, 1.1);""")
r("""  float green = smoothstep(.13, .15, p.z);
  vec3 c = cells(p * 7.);""","""  float green = smoothstep(-.11, -.13, p.z);
  vec3 c = cells(p * 7.);""")
r("""  float green = smoothstep(.13, .15, p.z);
  return Skin(mix(vec3(.99, .80, .16)""","""  float green = smoothstep(-.11, -.13, p.z);
  return Skin(mix(vec3(.99, .72, .08)""")
r("ID == 12 ? vec3(.93, .33, .05)","ID == 12 ? vec3(.80, .90, .82)")
r("""  vec3 tint = exp(-went * vec3(1.5, .55, .32)); vec3 h = normalize(KEY - ray);
  vec3 c = behind * tint + vec3(.10, .30, .42) * (1. - tint.x) * (.7 + .5 * clamp(dot(n, KEY), 0., 1.)) + bubble * .18;""","""  vec3 tint = exp(-went * vec3(.22, 3.4, 2.3)); vec3 h = normalize(KEY - ray);
  vec3 c = behind * tint + vec3(.42, .012, .05) * (1. - tint.y) * (.55 + .6 * clamp(dot(n, KEY), 0., 1.)) + bubble * vec3(.4, .1, .12);""")
r("Clear soap:","Jelly:"); r("'soap'","'jelly'")
r("vec3(.98, .80, .36), vec3(1., .88, .50), v","vec3(.96, .66, .14), vec3(1., .78, .28), v")
r("""smoothstep(-.4, 1., d.y * .7 + d.z * .5));""","""smoothstep(-.4, 1., d.y * .7 + d.z * .5));
  if (ID == 6) c = mix(vec3(.02, .025, .04), vec3(.34, .46, .78), smoothstep(-.12, .75, d.y)) + vec3(1., .62, .36) * .8 * exp(-pow((d.y + .10) * 7., 2.)) + .05;""")
open(p,'w',encoding='utf8').write(s)
p='marks/draw.mjs'; s=open(p,encoding='utf8').read()
r("'soap'","'jelly'")
r("return [0.42 * Math.sin(share * Math.PI * 1.5 - 0.6), -0.36 - 0.16 * Math.sin(share * Math.PI * 2 + 0.5)];","return [0.5 * Math.sin(share * Math.PI * 2.2 - 0.9), -0.44 - 0.2 * Math.sin(share * Math.PI * 2 + 0.5)];")
open(p,'w',encoding='utf8').write(s)
