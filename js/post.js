// Imagem final, em etapas: cena (HDR + profundidade) → reflexos molhados → névoa e luz volumétrica →
// composição → bloom → motion blur → cor.
import * as THREE from 'three';
import { LUZ, RIPPLE, U } from './materials.js';

const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const ESPACO = `varying vec2 v; uniform sampler2D dep; uniform mat4 invVP, VP; uniform vec3 cp; uniform vec2 nf;
  vec3 mundo(vec2 p, float d){ vec4 q = invVP * vec4(vec3(p, d) * 2. - 1., 1.); return q.xyz / q.w; }
  float lin(float d){ return nf.x * nf.y / (nf.y - d * (nf.y - nf.x)); }
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

// ------------------------------------------------------------ color grading
// lift/gamma/gain, tinta das sombras e das luzes, saturação e contraste para cada momento
export const CORES = {
  menu: { lift: [0.0, 0.004, 0.012], gamma: [0.98, 1.0, 1.03], gain: [1.05, 1.0, 0.92], som: [0.82, 0.98, 1.14], luz: [1.08, 1.0, 0.88], sat: 0.92, con: 1.08 },
  ato1: { lift: [0.004, 0.003, 0.004], gamma: [1.02, 1.0, 0.98], gain: [1.06, 1.0, 0.92], som: [0.86, 0.98, 1.12], luz: [1.08, 1.01, 0.88], sat: 0.98, con: 1.04 },
  caca: { lift: [0.0, 0.004, 0.006], gamma: [0.95, 1.0, 1.0], gain: [0.96, 1.02, 0.98], som: [0.74, 1.0, 1.1], luz: [1.06, 1.02, 0.84], sat: 0.78, con: 1.14 },
  visao: { lift: [0.008, 0.004, 0.003], gamma: [1.02, 1.0, 0.98], gain: [1.04, 1.0, 0.92], som: [1.02, 0.96, 0.96], luz: [1.03, 1.0, 0.93], sat: 0.74, con: 1.1 },
  volta: { lift: [0.004, 0.005, 0.0], gamma: [0.97, 0.98, 0.9], gain: [0.9, 0.88, 0.72], som: [0.86, 1.04, 0.92], luz: [1.08, 1.04, 0.8], sat: 0.84, con: 1.1 },
  volta10: { lift: [0.006, 0.0, 0.0], gamma: [0.98, 0.9, 0.88], gain: [0.98, 0.74, 0.68], som: [1.14, 0.84, 0.84], luz: [1.08, 0.94, 0.86], sat: 0.8, con: 1.24 },
  camera: { lift: [0.0, 0.014, 0.004], gamma: [0.96, 1.05, 0.98], gain: [0.92, 1.06, 0.94], som: [0.84, 1.12, 0.96], luz: [0.94, 1.06, 0.94], sat: 0.7, con: 1.02 },
  sol: { lift: [0.035, 0.03, 0.026], gamma: [1.34, 1.31, 1.26], gain: [1.6, 1.52, 1.4], som: [0.99, 0.99, 1.04], luz: [1.05, 1.0, 0.92], sat: 1.04, con: 0.92 }, // três semanas depois
  manha: { lift: [0.012, 0.009, 0.008], gamma: [1.05, 1.02, 0.98], gain: [1.05, 1.0, 0.93], som: [0.98, 0.98, 1.06], luz: [1.06, 1.0, 0.9], sat: 1.02, con: 0.95 },
};

const NIVEL = {
  baixa: { msaa: 0, nev: 3, passos: 8, ssr: 0, mb: 0, mips: 4, agua: 1 },
  media: { msaa: 2, nev: 3, passos: 16, ssr: 26, mb: 6, mips: 5, agua: 1 },
  alta: { msaa: 4, nev: 2, passos: 28, ssr: 44, mb: 10, mips: 6, agua: 1 },
};

export class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q); this.sc.matrixWorldAutoUpdate = false;
    this.o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; const rt = () => new THREE.WebGLRenderTarget(4, 4, this.o);
    this.cfg = NIVEL.media; this.blurOn = true; this.fog = { d: 0.045, amb: [0.004, 0.005, 0.007], k: 1 }; this.spots = []; this.quadro = 0; this.jump = 0; this.agua = 1;
    this.cena(); this.ref = rt(); this.n1 = rt(); this.n2 = rt(); this.c = rt(); this.m = rt(); this.mip = Array.from({ length: 6 }, rt);
    this.VP = { value: new THREE.Matrix4() }; this.inv = { value: new THREE.Matrix4() }; this.ant = { value: new THREE.Matrix4() }; this.cp = { value: new THREE.Vector3() }; this.pp = new THREE.Vector3(); this.pq = new THREE.Quaternion(); this.nf = { value: new THREE.Vector2() }; this.dep = { value: null }; this.fr = { value: 0 };
    const E = { dep: this.dep, invVP: this.inv, VP: this.VP, cp: this.cp, nf: this.nf, fr: this.fr }, mk = (uniforms, fragmentShader, o = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, uniforms, fragmentShader, ...o });

    // reflexos: segue o raio refletido pela imagem até bater em algo
    this.pRef = mk({ ...E, ...U, t: { value: null }, N: { value: 26 } }, `${ESPACO} uniform sampler2D t, uNz; uniform float fr, uTime; uniform int N; ${RIPPLE}
      void main(){ gl_FragColor = vec4(0.); float re = 1. - texture2D(t, v).a; if (re < .03) return; float d = texture2D(dep, v).r; if (d >= 1.) return;
        vec3 P = mundo(v, d), V = normalize(P - cp); if (V.y > -.015) return; float liso = smoothstep(.35, .85, re); vec2 g = ripple(P) * liso; vec3 n = normalize(vec3(-g.x, 1., -g.y)); float j = ign(gl_FragCoord.xy + fr * 5.588);
        float a = ign(gl_FragCoord.yx + 17. + fr * 3.1) * 6.283, es = (1. - liso) * .13 * sqrt(j); vec3 R = reflect(V, normalize(n + vec3(cos(a), 0., sin(a)) * es)); R.y = max(R.y, .004); R = normalize(R);
        float s = .05, x = .02 + s * j, x0 = 0., hit = 0.; vec2 h = vec2(0.); vec4 q;
        for (int i = 0; i < 48; i++) { if (i >= N) break; q = VP * vec4(P + R * x, 1.); if (q.w <= .02) break; vec2 p = q.xy / q.w * .5 + .5; if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) break;
          float z = lin(texture2D(dep, p).r), dz = q.w - z; if (dz > 0.) { if (dz < s * 1.6 + .12) { hit = 1.; h = p; } else { x0 = x; s *= N > 30 ? 1.12 : 1.2; x += s; continue; } } if (hit > 0.) break; x0 = x; s *= N > 30 ? 1.12 : 1.2; x += s; }
        if (hit > 0.) { for (int i = 0; i < 5; i++) { float m = (x0 + x) * .5; q = VP * vec4(P + R * m, 1.); vec2 p = q.xy / q.w * .5 + .5; if (q.w > lin(texture2D(dep, p).r)) { x = m; h = p; } else x0 = m; }
          vec2 b = smoothstep(vec2(0.), vec2(.09, .06), h) * smoothstep(vec2(0.), vec2(.09, .06), 1. - h); float c = 1. - max(dot(-V, n), 0.), F = mix(mix(.12, .3, liso), 1.15, c * c * c); vec3 k = min(texture2D(t, h).rgb, vec3(6.)); gl_FragColor = vec4(k * F * re * b.x * b.y * exp(-x * .12), 1.); } }`);

    // névoa: soma, ao longo do olhar, a luz que as gotículas espalham
    this.sm = [0, 1, 2].map(() => ({ value: null })); this.sM = { value: [0, 1, 2].map(() => new THREE.Matrix4()) }; this.sK = { value: [0, 0, 0] };
    this.pNev = mk({ ...E, ...U, s0: this.sm[0], s1: this.sm[1], s2: this.sm[2], sM: this.sM, sK: this.sK, N: { value: 16 }, den: { value: 0.045 }, amb: { value: new THREE.Vector3() }, chao: { value: 0 }, alc: { value: 15 } }, `precision highp sampler2DShadow; ${ESPACO} uniform float fr, den, chao, alc; uniform vec3 amb; uniform int N; ${LUZ} uniform vec4 uSP[3], uSD[3]; uniform vec3 uSC[3]; uniform mat4 sM[3]; uniform float sK[3]; uniform sampler2DShadow s0, s1, s2;
      float fase(float c, float g){ float k = 1. + g * g - 2. * g * c; return (1. - g * g) / (12.566 * k * sqrt(k)); }
      float dens(vec3 p){ float n = textureLod(uNz, p.xz * .085 + vec2(p.y * .13 + uTime * .006, uTime * .004), 0.).r, m = textureLod(uNz, p.xz * .27 - vec2(uTime * .011, p.y * .22 + uTime * .003), 0.).g; return (.35 + 1.5 * n * m * 1.6) * (.7 + 1.5 * exp(-max(0., p.y - chao) * 2.1)); }
      float sombra(int i, vec3 p){ if (sK[i] < .5) return 1.; vec4 q = sM[i] * vec4(p, 1.); vec3 c = q.xyz / q.w; if (c.z > 1. || c.z < 0.) return 1.; c.z -= .0012; return i == 0 ? texture(s0, c) : i == 1 ? texture(s1, c) : texture(s2, c); }
      void main(){ vec3 P = mundo(v, texture2D(dep, v).r), d = P - cp; float L = min(length(d), alc); d = normalize(d); float j = ign(gl_FragCoord.xy + fr * 5.588), T = 1.; vec3 S = vec3(0.); float a = 0.;
        for (int i = 0; i < 32; i++) { if (i >= N) break; float b = (float(i) + 1.) / float(N); b = L * b * mix(1., b, .55); float dt = b - a; vec3 p = cp + d * mix(a, b, j); a = b; float k = den * dens(p); vec3 l = amb * 12.566 * .08;
          for (int n = 0; n < 3; n++) { if (dot(uSC[n], vec3(1.)) <= 0.) continue; vec3 q = p - uSP[n].xyz; float r = length(q), R = uSP[n].w; if (r > R) continue; q /= max(r, .001); float c = dot(q, uSD[n].xyz), co = uSD[n].w, e = smoothstep(co, mix(co, 1., .55), c); if (e <= 0.) continue; float w = r / R; w = 1. - w * w * w * w; l += uSC[n] * e * w * w / max(.7, r) * sombra(n, p) * fase(dot(q, -d), .3) * (n == 0 ? .5 : 2.4); }
          for (int n = 0; n < 8; n++) { vec3 q = uLP[n].xyz - p; float r = length(q), R = uLP[n].w; if (r > R) continue; float w = 1. - (r / R) * (r / R), o = lampVis(n, p, uLP[n].xyz); if (o <= 0.) continue; l += uLC[n] * o * w * w / (.3 + r * r) * fase(dot(q / r, d), .3) * 3.4; }
          if (fora(p) > .5) { k *= .55; l += uMA * 1.4 + uMC * lua(p, false) * fase(dot(uMD, d), .45) * 7.; }
          for (int n = 0; n < 3; n++) { float o = janela(n, p); if (o > 0.) l += uWC * o * fase(dot(uWD[n].xyz, d), .35) * 9.; }
          float t = exp(-k * dt); S += T * l * (1. - t); T *= t; }
        gl_FragColor = vec4(S, T); }`);
    // alisa a névoa sem passar por cima das bordas dos objetos
    this.pLis = mk({ ...E, t: { value: null }, d: { value: new THREE.Vector2() } }, `${ESPACO} uniform sampler2D t; uniform vec2 d; void main(){ float z = lin(texture2D(dep, v).r), w = 0.; vec4 c = vec4(0.); for (int i = -3; i <= 3; i++) { vec2 p = v + d * float(i); float k = exp(-float(i * i) * .16) * exp(-abs(lin(texture2D(dep, p).r) - z) * 5. / (.4 + z * .25)); c += texture2D(t, p) * k; w += k; } gl_FragColor = c / w; }`);
    this.pCom = mk({ ...E, t: { value: null }, r: { value: null }, n: { value: null }, tr: { value: new THREE.Vector2() }, tn: { value: new THREE.Vector2() } }, `${ESPACO} uniform sampler2D t, r, n; uniform vec2 tr, tn;
      void main(){ vec4 a = texture2D(t, v); vec3 c = a.rgb; float re = 1. - a.a; if (re > .03) { float e = mix(1.8, .55, smoothstep(.35, .85, re)); vec3 k = vec3(0.); k += texture2D(r, v).rgb * 2.; k += texture2D(r, v + tr * vec2(e, .4)).rgb + texture2D(r, v + tr * vec2(-.4, e)).rgb + texture2D(r, v - tr * vec2(e, .4)).rgb + texture2D(r, v - tr * vec2(-.4, e)).rgb; c += k / 6.; }
        float z = lin(texture2D(dep, v).r), w = .0001; vec4 f = texture2D(n, v) * w; for (int i = 0; i < 4; i++) { vec2 p = v + tn * (vec2(float(i & 1), float(i >> 1)) - .5); float k = 1. / (.02 + abs(lin(texture2D(dep, p).r) - z)); f += texture2D(n, p) * k; w += k; } f /= w; gl_FragColor = vec4(c * f.a + f.rgb, 1.); }`);

    // bloom em vários tamanhos: do halo fino ao clarão largo
    this.pDes = mk({ t: { value: null }, d: { value: new THREE.Vector2() }, th: { value: 0 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 d; uniform float th; vec3 s(float x, float y){ return min(texture2D(t, v + d * vec2(x, y)).rgb, vec3(24.)); } float kr(vec3 c){ return 1. / (1. + max(c.r, max(c.g, c.b))); }
      void main(){ vec3 a = s(-1., -1.), b = s(1., -1.), c = s(-1., 1.), e = s(1., 1.), m = s(0., 0.), g = (s(-2., 0.) + s(2., 0.) + s(0., -2.) + s(0., 2.)) * .25, h = (s(-2., -2.) + s(2., -2.) + s(-2., 2.) + s(2., 2.)) * .25; vec3 o;
        if (th > 0.) { float wa = kr(a), wb = kr(b), wc = kr(c), we = kr(e), wm = kr(m); o = (a * wa + b * wb + c * wc + e * we + m * wm) / (wa + wb + wc + we + wm); o = mix(o, g, .25); float l = max(o.r, max(o.g, o.b)), q = clamp(l - th * .5, 0., th); q = q * q / (2. * th); o *= max(q, l - th) / max(l, .0001); } else o = (a + b + c + e) * .125 + m * .125 + g * .25 + h * .125; gl_FragColor = vec4(o, 1.); }`);
    this.pSob = mk({ t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 1 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 d; uniform float k; void main(){ vec3 c = texture2D(t, v).rgb * 4.; for (int i = -1; i <= 1; i += 2) { c += (texture2D(t, v + d * vec2(float(i), 0.)).rgb + texture2D(t, v + d * vec2(0., float(i))).rgb) * 2.; c += texture2D(t, v + d * vec2(float(i), 1.)).rgb + texture2D(t, v + d * vec2(float(i), -1.)).rgb; } gl_FragColor = vec4(c / 16. * k, 1.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });

    // motion blur: onde cada ponto estava no quadro anterior
    this.pMov = mk({ ...E, t: { value: null }, ant: this.ant, k: { value: 0 }, rad: { value: 0 }, N: { value: 6 } }, `${ESPACO} uniform sampler2D t; uniform mat4 ant; uniform float k, rad, fr; uniform int N; void main(){ vec3 W = mundo(v, texture2D(dep, v).r); vec4 q = ant * vec4(W, 1.); vec2 a = q.w > 0. ? (v - (q.xy / q.w * .5 + .5)) * k * smoothstep(.55, .75, distance(W, cp)) : vec2(0.); a += (v - .5) * rad; float l = length(a); if (l > .05) a *= .05 / l; if (l < .0006) { gl_FragColor = texture2D(t, v); return; } float j = ign(gl_FragCoord.xy + fr * 5.588) - .5; vec3 c = vec3(0.); for (int i = 0; i < 12; i++) { if (i >= N) break; c += min(texture2D(t, v + a * ((float(i) + .5 + j) / float(N) - .5)).rgb, vec3(16.)); } gl_FragColor = vec4(c / float(N), 1.); }`);

    // o olho se acostuma: mede a luz da imagem num ponto só e segue devagar para o escuro, depressa para o claro
    this.lu = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })); this.iA = 0;
    this.pLum = mk({ t: { value: null }, a: { value: null }, dt: { value: 1 }, j: { value: new THREE.Vector2() } }, `uniform sampler2D t, a; uniform float dt; uniform vec2 j; void main(){ float s = 0., w = 0.; for (int y = 0; y < 7; y++) for (int x = 0; x < 9; x++) { vec2 p = (vec2(float(x), float(y)) + j) / vec2(9., 7.), c = p - .5; float k = exp(-dot(c, c) * 5.); s += k * log(clamp(dot(texture2D(t, p).rgb, vec3(.3, .59, .11)), .0004, 3.)); w += k; } float l = exp(s / w), e = clamp(pow(.05 / l, .28), .9, 1.3), o = texture2D(a, vec2(.5)).r; if (!(o > .5 && o < 2.)) o = e; gl_FragColor = vec4(mix(o, e, dt > .9 ? 1. : 1. - exp(-dt * (e > o ? .55 : 3.))), l, 0., 1.); }`);
    const g = (this.g = { lift: { value: new THREE.Vector3() }, gam: { value: new THREE.Vector3(1, 1, 1) }, gain: { value: new THREE.Vector3(1, 1, 1) }, som: { value: new THREE.Vector3(1, 1, 1) }, luz: { value: new THREE.Vector3(1, 1, 1) }, sat: { value: 1 }, con: { value: 1 } }); this.cor('menu', 1);
    this.u = { t: { value: null }, b: { value: this.mip[0].texture }, ae: { value: null }, time: { value: 0 }, res: { value: new THREE.Vector2() }, exp: { value: 1.55 }, grain: { value: 1 }, dist: { value: 0 }, red: { value: 0 }, desat: { value: 0 }, fade: { value: 0 }, white: { value: 0 }, vig: { value: 1 }, vhs: { value: 0.3 }, zoom: { value: 0 }, olho: { value: 0 }, breu: { value: 0 }, palp: { value: 0 }, turvo: { value: 0 }, blo: { value: 1 }, ...g };
    this.fin = mk(this.u, `varying vec2 v; uniform sampler2D t,b,ae; uniform float time,exp,grain,dist,red,desat,fade,white,vig,vhs,zoom,olho,breu,palp,turvo,blo,sat,con; uniform vec2 res; uniform vec3 lift,gam,gain,som,luz;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      vec3 grade(vec3 k){ float l=dot(k,vec3(.3,.59,.11)); k*=mix(som,luz,smoothstep(.02,.55,l)); k=pow(max(k*gain+lift*(1.-k),0.),1./gam); l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,sat); vec3 q=pow(k,vec3(1./2.2)); q=clamp((q-.36)*con+.36,0.,1.); return pow(q,vec3(2.2)); }
      void main(){ vec2 p=v; vec2 c=p-.5; float r=dot(c,c); p=.5+c*(1.-zoom)*(1.+r*.05);
        // olho mágico: círculo pequeno, imagem inchada no meio e espremida na borda
        float lente=1.; if(olho>.002){ vec2 q=c*vec2(res.x/res.y,1.); float a=length(q), R=.43*mix(1.,.35,breu*breu), s=a/.43; lente=1.-smoothstep(.93,1.,a/R); p=mix(p,.5+c*(.42+.62*s*s*s),olho); lente=lente*mix(1.,1.-.55*s*s,olho)+olho*.05*smoothstep(1.,1.02,s)*(1.-smoothstep(1.02,1.1,s))*(.5+q.y); }
        float band=step(.994-dist*.25,h(vec2(floor(p.y*34.),floor(time*17.)))); p.x+=band*(h(vec2(floor(time*23.),floor(p.y*34.)))-.5)*(.006*vhs+.16*dist); p+=vec2(sin(p.y*23.+time*31.),cos(p.x*19.+time*27.))*.012*dist;
        vec2 ab=c*(.0022+.004*r+.035*dist); vec3 k;
        // vista de quem acaba de acordar: embaçada, um pouco dobrada e sensível à luz
        if(turvo>.004){ vec2 as=vec2(res.y/res.x,1.)*turvo*.021, dd=vec2(.85+.3*cos(time*.8),.3*sin(time*.9))*turvo*.013; float j=h(v*res)*.9; k=vec3(0.); for(int i=0;i<30;i++){ float q=sqrt((float(i)+.5)/30.), a=float(i)*2.39996+j; k+=min(texture2D(t,p+vec2(cos(a),sin(a))*q*as+((i&1)==1?dd:-dd)).rgb,vec3(12.)); } k/=30.; }
        else k=vec3(texture2D(t,p+ab).r,texture2D(t,p).g,texture2D(t,p-ab).b);
        k+=texture2D(b,p).rgb*blo*(1.+2.2*turvo); k=aces(k*exp*texture2D(ae,vec2(.5)).r*(1.+.25*turvo)); k=grade(k);
        float l=dot(k,vec3(.3,.59,.11)); k=mix(k,vec3(l),desat); k=mix(k,vec3(l*1.25+.02,l*.12,l*.08),red);
        k=(k+(1.-lente)*vec3(.0))*lente; k*=1.-smoothstep(.12,.62,r)*.92*vig*(1.-olho); k*=(1.-breu)*(1.-breu);
        // pálpebras: duas bordas curvas, sem foco, que se encontram um pouco abaixo do meio
        if(palp>.001){ vec2 q=(v-.5)*2.; float o=1.-palp, c2=mix(-.16,1.95,o)-.5*q.x*q.x-q.y, c3=q.y-mix(-.16,-1.75,o)-.3*q.x*q.x; k=mix(vec3(.0016,.0006,.0005),k,smoothstep(0.,.3,c2)*smoothstep(0.,.3,c3)); } k=pow(k,vec3(1./2.2));
        float g=h(floor(v*res*.75)+fract(time)*91.7)-.5; k+=g*.052*grain*(1.1-l); k*=1.-.05*vhs*step(.5,fract(v.y*res.y*.25));
        k=mix(k,vec3(0.),fade); k=mix(k,vec3(1.,.985,.95),white); gl_FragColor=vec4(k,1.); }`);
  }
  cena() { this.a?.dispose(); this.a?.depthTexture?.dispose(); this.a = new THREE.WebGLRenderTarget(4, 4, { ...this.o, depthBuffer: true, stencilBuffer: true, samples: this.cfg.msaa }); const d = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type); d.format = THREE.DepthStencilFormat; d.minFilter = d.magFilter = THREE.NearestFilter; this.a.depthTexture = d; }
  nivel(q) { const n = NIVEL[q] || NIVEL.media, muda = n.msaa !== this.cfg.msaa; this.cfg = n; if (muda) this.cena(); this.pRef.uniforms.N.value = n.ssr; this.pNev.uniforms.N.value = n.passos; this.pMov.uniforms.N.value = n.mb; }
  size(w, h) {
    this.w = w; this.h = h; const d = (k) => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))], n = this.cfg.nev; this.a.setSize(w, h); this.c.setSize(w, h); this.m.setSize(w, h); this.ref.setSize(...d(2)); this.n1.setSize(...d(n)); this.n2.setSize(...d(n)); this.mip.forEach((m, i) => m.setSize(...d(2 << i))); this.u.res.value.set(w, h); this.corta = true;
  }
  // aproxima a cor atual da receita pedida
  cor(nome, k) { const o = CORES[nome] || CORES.ato1, g = this.g, f = (u, a) => { const q = u.value; q.x += (a[0] - q.x) * k; q.y += (a[1] - q.y) * k; q.z += (a[2] - q.z) * k; }; f(g.lift, o.lift); f(g.gam, o.gamma); f(g.gain, o.gain); f(g.som, o.som); f(g.luz, o.luz); g.sat.value += (o.sat - g.sat.value) * k; g.con.value += (o.con - g.con.value) * k; }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  render(scene, cam, time, dt = 1 / 60) {
    const r = this.r, C = this.cfg; this.u.time.value = time % 1000; this.fr.value = this.quadro++ % 32;
    // lanternas para a névoa e a poeira
    for (let i = 0; i < 3; i++) { const l = this.spots[i], on = l && l.visible && l.intensity > 0.001; U.uSC.value[i].setScalar(0); if (!on) continue; l.updateMatrixWorld(); l.target.updateMatrixWorld(); U.uSC.value[i].set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity); U.uSP.value[i].set(l.position.x, l.position.y, l.position.z, l.distance); const d = this._d || (this._d = new THREE.Vector3()); d.copy(l.target.position).sub(l.position).normalize(); U.uSD.value[i].set(d.x, d.y, d.z, Math.cos(l.angle)); }
    U.uWetK.value = C.agua * this.agua; this.antes?.(scene, cam); r.setRenderTarget(this.a); r.render(scene, cam);
    this.dep.value = this.a.depthTexture; this.cp.value.setFromMatrixPosition(cam.matrixWorld); this.nf.value.set(cam.near, cam.far); this.VP.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.inv.value.copy(this.VP.value).invert();
    const q = cam.quaternion, longe = this.corta || this.cp.value.distanceTo(this.pp) > 2, pulo = this.cp.value.distanceTo(this.pp) > 0.5 || Math.abs(q.dot(this.pq)) < 0.94 || this.corta; if (pulo) this.ant.value.copy(this.VP.value); this.corta = false; this.pp.copy(this.cp.value); this.pq.copy(q);
    const at = r.autoClear; r.autoClear = false;
    if (C.ssr) { this.pRef.uniforms.t.value = this.a.texture; this.pass(this.pRef, this.ref); }
    const N = this.pNev.uniforms; for (let i = 0; i < 3; i++) { const l = this.spots[i], m = l?.castShadow && l.shadow.map?.depthTexture; this.sm[i].value = m || null; this.sK.value[i] = m && U.uSC.value[i].x > 0 ? 1 : 0; if (m) this.sM.value[i].copy(l.shadow.matrix); }
    N.den.value = this.fog.d; N.amb.value.set(...this.fog.amb); N.chao.value = this.fog.chao || 0; N.alc.value = this.fog.alc || 15; this.pass(this.pNev, this.n1); const L = this.pLis.uniforms; L.t.value = this.n1.texture; L.d.value.set(1 / this.n1.width, 0); this.pass(this.pLis, this.n2); L.t.value = this.n2.texture; L.d.value.set(0, 1 / this.n1.height); this.pass(this.pLis, this.n1);
    const K = this.pCom.uniforms; K.t.value = this.a.texture; K.r.value = C.ssr ? this.ref.texture : null; K.n.value = this.n1.texture; K.tr.value.set(1 / this.ref.width, 1 / this.ref.height); K.tn.value.set(1 / this.n1.width, 1 / this.n1.height); this.pass(this.pCom, this.c);
    const D = this.pDes.uniforms, S = this.pSob.uniforms, n = C.mips; for (let i = 0; i < n; i++) { const s = i ? this.mip[i - 1] : this.c; D.t.value = s.texture; D.d.value.set(1 / s.width, 1 / s.height); D.th.value = i ? 0 : 0.9; this.pass(this.pDes, this.mip[i]); }
    for (let i = n - 1; i > 0; i--) { const s = this.mip[i]; S.t.value = s.texture; S.d.value.set(1 / s.width, 1 / s.height); S.k.value = 0.85; this.pass(this.pSob, this.mip[i - 1]); } this.u.blo.value = 0.2;
    const Q = this.pLum.uniforms, h = this.quadro * 0.618; Q.t.value = this.c.texture; Q.a.value = this.lu[this.iA].texture; Q.dt.value = longe ? 1 : dt; Q.j.value.set(h % 1, (h * 1.37) % 1); this.iA ^= 1; this.pass(this.pLum, this.lu[this.iA]); this.u.ae.value = this.lu[this.iA].texture;
    let s = this.c; const M = this.pMov.uniforms; M.k.value = pulo ? 0 : Math.min(2, 0.011 / Math.max(dt, 0.002)); M.rad.value = this.jump * 0.12; if (C.mb && this.blurOn && (!pulo || this.jump > 0.01)) { M.t.value = this.c.texture; this.pass(this.pMov, this.m); s = this.m; } this.u.t.value = s.texture; this.ant.value.copy(this.VP.value);
    this.pass(this.fin, null); r.autoClear = at;
  }
}
