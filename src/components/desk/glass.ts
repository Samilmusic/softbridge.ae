// The glass Earth, drawn by one fragment shader: a ray enters the ball, bends, crosses it, and leaves towards a white
// studio. The land is a relief on the front of the glass, read from a real map (scripts/world-desk/bake_land.py).
// No 3D library is needed, so the homepage stays light. Colours are display colours, not linear light.

/** What the canvas shows, in ball radii: room for the shadow on the table. The stills are framed the same way. */
export const FRAME = { left: -1.44, right: 1.44, top: 1.06, bottom: -1.24 };
export const FRAME_W = FRAME.right - FRAME.left, FRAME_H = FRAME.top - FRAME.bottom;

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `
precision highp float;
uniform vec2 uSize; uniform mat3 uTurn; uniform sampler2D uLand; uniform vec3 uLit; uniform float uDrift;
const float PI=3.14159265;
float sat(float x){return clamp(x,0.,1.);}
vec3 land(vec3 v){vec3 g=uTurn*v;return texture2D(uLand,vec2(atan(g.y,g.x)/(2.*PI)+.5,.5-asin(clamp(g.z,-1.,1.))/PI)).rgb;}
float coast(vec3 v){return (land(v).r*2.-1.)*1.5;}
float bump(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
float wave(vec2 p){return sin(p.x*2.1+sin(p.y*1.7+uDrift)*1.4)+sin(p.y*2.7-sin(p.x*1.9-uDrift*.7)*1.3);}
/* The room: a white studio, a pale table, tall windows at the left and a long lamp at the right. */
vec3 room(vec3 d){
  float y=d.y;
  vec3 c=mix(vec3(.84,.845,.915),vec3(.955,.957,.985),smoothstep(-.75,.35,y));
  c=mix(c,vec3(.985,.985,1.),smoothstep(.2,.95,y));
  c-=vec3(.075,.07,.035)*bump(y,-.12,.16);
  float a=atan(d.x,d.z);
  float win=smoothstep(-.5,.9,sin(a*3.+.6))*smoothstep(-.2,.25,y)*smoothstep(1.,.6,y);
  c=mix(c,vec3(1.04),win*.6);
  c+=vec3(.20,.20,.17)*bump(d.x*.8+y*.6,.72,.09);
  c-=vec3(.10,.095,.045)*bump(d.x*.55-y*.85,.44,.12);
  c-=vec3(.05,.06,.0)*bump(d.x+y*.35,-.66,.12);
  c+=.03*wave(d.xy*2.4+d.z);
  return c;
}
vec3 through(vec3 n,vec3 N,float ior){
  vec3 r=refract(vec3(0.,0.,-1.),n,1./ior);
  vec3 q=N-2.*dot(N,r)*r;
  vec3 o=refract(r,-normalize(q),ior);
  if(dot(o,o)<.01)o=reflect(r,-normalize(q));
  return o;
}
void main(){
  vec2 p=vec2(mix(${FRAME.left.toFixed(3)},${FRAME.right.toFixed(3)},gl_FragCoord.x/uSize.x),mix(${FRAME.bottom.toFixed(3)},${FRAME.top.toFixed(3)},gl_FragCoord.y/uSize.y));
  float px=${FRAME_W.toFixed(3)}/uSize.x, r=length(p);
  vec4 o=vec4(0.);

  /* Table: contact shadow, the long soft shadow to the left, and light gathered by the ball. */
  if(r>1.-2.*px&&p.y<-.45){
    vec2 s=vec2(p.x+.10,(p.y+1.0)*4.6);
    float near=exp(-dot(s*vec2(1.5,1.7),s*vec2(1.5,1.7))), wide=exp(-pow(abs(p.x+.42)/.78,2.4)-pow(abs(p.y+1.015)/.105,2.));
    float right=exp(-pow(abs(p.x-.62)/.5,2.4)-pow(abs(p.y+1.03)/.075,2.));
    float a=.36*near+.17*wide+.10*right;
    float w=wave(vec2(p.x*3.2,p.y*15.+p.x*2.));
    float light=exp(-pow(abs(p.x+.18)/.5,2.)-pow(abs(p.y+1.065)/.05,2.))*smoothstep(.1,1.5,w+.7);
    a*=1.-.85*light;
    a*=smoothstep(1.44,1.05,abs(p.x))*smoothstep(-1.24,-1.13,p.y);
    vec3 sh=mix(vec3(.36,.33,.58),vec3(.55,.45,.9),light);
    vec3 glow=vec3(1.,.985,.955)*light*.55*smoothstep(1.44,1.1,abs(p.x));
    float ga=light*.55; a=sat(a);
    o=vec4(sh*a*(1.-ga)+glow,a*(1.-ga)+ga);
  }

  if(r<1.+px){
    vec2 e=p*min(1.,.9995/max(r,1e-4));
    float z=sqrt(max(1.-dot(e,e),0.));
    vec3 N=vec3(e,z);
    vec3 A=normalize(cross(vec3(0.,1.,0.),N)), B=cross(N,A);
    /* The land: a raised plate with a rounded edge. */
    float s=max(.0032,px*1.1);
    vec3 m=land(N); float d=(m.r*2.-1.)*1.5;
    vec2 g=vec2(coast(normalize(N+A*s))-coast(normalize(N-A*s)),coast(normalize(N+B*s))-coast(normalize(N-B*s)))/(2.*s*57.3);
    float face=smoothstep(.02,.34,z), soft=px*57.3/max(z,.25);
    float on=smoothstep(-soft,soft,d), rim=exp(-pow((d-.10)/.36,2.))*face;
    vec3 n=normalize(N-(A*g.x+B*g.y)*rim*.85);
    vec3 L=normalize(vec3(-.52,.74,.42));

    /* Glass: red, green and blue bend by slightly different amounts, most of all at the rim. */
    vec3 body=vec3(room(through(n,N,1.43)).r,room(through(n,N,1.455)).g,room(through(n,N,1.485)).b);
    float hollow=smoothstep(.55,.0,r); body=mix(body,vec3(.965,.967,.99),.5+.28*hollow);
    /* The far side, faint and upside down, as in a real glass ball. */
    vec3 in0=refract(vec3(0.,0.,-1.),N,1./1.3), q=N-2.*dot(N,in0)*in0; float back=coast(q);
    body-=vec3(.030,.028,.014)*smoothstep(-.05,.25,back)*face; body+=.03*bump(back,0.,.14)*face;

    /* Shade of the land on the glass below it, then the land itself. */
    float under=smoothstep(-.35,.9,coast(normalize(N-vec3(L.xy,0.)*-.016)));
    vec3 c=body-vec3(.115,.105,.055)*under*(1.-on)*face;
    float day=sat(dot(N,L)*.5+.5);
    vec3 plate=mix(vec3(.735,.75,.855),vec3(.842,.856,.932),day*day)+.018*wave(N.xy*3.+1.);
    plate=mix(plate,body,.22);
    float inner=smoothstep(1.3,.1,d); plate-=vec3(.035,.032,.014)*inner;
    c=mix(c,plate,on*(.35+.65*face)*.92);

    /* Violet countries: the Gulf as the starting point, the USA and the UK when chosen. */
    vec3 G=uTurn*N; float us=step(G.y,-.45);
    float tint=sat(m.g*uLit.x+m.b*(us*uLit.y+(1.-us)*uLit.z));
    c=mix(c,mix(vec3(.50,.36,.94),vec3(.70,.60,1.),day),tint*.62*on*face);

    /* Polished edge of the plate. */
    float turn=dot(n,L)-dot(N,L);
    c+=vec3(1.,1.,.98)*smoothstep(.03,.42,turn)*.42*rim;
    c-=vec3(.40,.38,.24)*smoothstep(.03,.5,-turn)*rim;
    c+=vec3(.05,.0,-.03)*bump(d,-.16,.10)*face*.8*sin(p.x*5.+p.y*3.);

    /* Reflections on the surface. */
    float f=pow(1.-z,4.);
    vec3 R=reflect(vec3(0.,0.,-1.),N);
    float ang=atan(p.y,p.x), un=.5+.5*sin(ang*2.+.9)*sin(ang*3.-1.2);
    c=mix(c,room(R),.05+(.12+.34*un)*f);
    float gloss=smoothstep(.70,.80,r)*smoothstep(.955,.90,r);
    c=mix(c,vec3(1.),gloss*.80*smoothstep(.42,.70,ang)*smoothstep(1.50,1.12,ang)*smoothstep(.86,.90,r+.03*sin(ang*4.)));
    c=mix(c,vec3(1.),gloss*.62*bump(ang,-2.42,.34)*smoothstep(.80,.88,r));
    float low=smoothstep(-.42,-.95,p.y);
    float w1=wave(vec2(p.x*2.6+p.y*1.2,p.y*5.2-p.x*1.5)), w2=wave(vec2(p.x*3.4-p.y*2.2+5.,p.y*7.+p.x*2.6));
    float caust=(smoothstep(.1,1.5,w1)+.8*bump(w2,.35,.13))*low*smoothstep(.985,.9,r);
    c-=vec3(.10,.095,.05)*smoothstep(-.1,-1.5,w1)*low*smoothstep(.45,.85,r);
    c=mix(c,vec3(1.,.995,.985),sat(caust)*.8);
    vec3 prism=.5+.5*cos(ang*7.+r*30.+wave(p*2.)*1.5+vec3(0.,2.1,4.2));
    float patchy=smoothstep(.2,1.4,wave(p*2.2+4.)+.4);
    c+=(prism-.5)*(.085*smoothstep(.72,.93,r)*smoothstep(1.,.95,r)*(.15+.85*low)*patchy+.05*caust);

    /* The rim: a dark line, a bright line and a dark line, never even all the way round. */
    c-=vec3(.235,.225,.135)*bump(r,.988,.011)*(.55+.6*un);
    c+=.34*bump(r,.958+.012*un,.006+.012*un)*un;
    c-=vec3(.13,.125,.05)*bump(r,.925,.028)*(1.-un)*1.5;
    c-=vec3(.055,.05,.02)*smoothstep(.62,1.,r)*(.6+.4*sin(ang-.6));

    /* Folded light in the thick lower glass. */
    for(int i=0;i<4;i++){float k=float(i);float y0=-.70-.055*k+.05*sin(p.x*(2.6+k*.9)+k*2.1)-.10*p.x*(k-1.5);float t=(p.y-y0)/(.010+.008*k);
      float l=(t<0.?exp(t*1.1):exp(-t*5.))*smoothstep(.95,.86,r)*smoothstep(.75,.2,abs(p.x-.16*(k-1.5)));
      c=mix(c,vec3(1.,.99,.97)+.10*(prism-.5),l*(.62-.1*k));c-=vec3(.07,.065,.03)*exp(-pow((t+7.)/4.,2.))*smoothstep(.95,.8,r)*smoothstep(.7,.2,abs(p.x-.16*(k-1.5)));}
    float cover=sat((1.-r)/px+.5);
    o=mix(o,vec4(clamp(c,0.,1.),1.),cover);
  }
  float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
  gl_FragColor=o.a>0.&&r>1.?clamp(o+grain/255.*1.4,0.,1.):o;
}`;

/** Longitude and latitude in degrees to a point on the ball (z to the north pole). */
export const spot = (lon: number, lat: number): [number, number, number] => { const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180; return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; };
/** Where that point stands on screen when the ball faces `lon`, `lat`: x to the right, y up, z towards the visitor. */
export function project([x, y, z]: [number, number, number], lon: number, lat: number): [number, number, number] {
  const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180, e = x * Math.cos(a) + y * Math.sin(a);
  return [y * Math.cos(a) - x * Math.sin(a), z * Math.cos(b) - e * Math.sin(b), e * Math.cos(b) + z * Math.sin(b)];
}

export interface Glass { draw: (lon: number, lat: number, lit: [number, number, number], drift: number) => void; size: (w: number, h: number) => void; free: () => void }

/** Null when this device has no fast WebGL. */
export function makeGlass(canvas: HTMLCanvasElement, map: HTMLImageElement): Glass | null {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: true, powerPreference: "low-power" });
  if (!gl || (gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ?? 0) < 20) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { if (import.meta.env.DEV) console.error(gl.getAttachedShaders(prog)?.map((s) => gl.getShaderInfoLog(s)).join("\n")); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, map);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const u = (n: string) => gl.getUniformLocation(prog, n), uSize = u("uSize"), uTurn = u("uTurn"), uLit = u("uLit"), uDrift = u("uDrift");
  return {
    size: (w, h) => { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); },
    draw: (lon, lat, lit, drift) => {
      const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      // Columns: the screen's x, y and z axes as seen from the Earth.
      gl.uniformMatrix3fv(uTurn, false, [-sa, ca, 0, -sb * ca, -sb * sa, cb, cb * ca, cb * sa, sb]);
      gl.uniform2f(uSize, canvas.width, canvas.height); gl.uniform3f(uLit, ...lit); gl.uniform1f(uDrift, drift);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
