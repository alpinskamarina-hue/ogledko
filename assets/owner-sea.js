// Огледко Owner: a living WebGL sea under the coverage map (waves, sun glints, turquoise shallows, surf).
(function () {
  const cv = document.querySelector('.seagl'), box = cv && cv.closest('.coast');
  if (!cv || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
  if (!gl) return;
  // Shoreline x(y) in map units (same curve as the SVG), sampled into 64 bins
  const segs = [[214,0,200,40,236,70,222,110],[222,110,208,150,170,160,178,196],[178,196,186,230,214,240,204,272],[204,272,194,300,156,300,168,334],[168,334,178,362,210,380,200,420]];
  const pts = []; segs.forEach(s => { for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t;
    pts.push([u*u*u*s[0] + 3*u*u*t*s[2] + 3*u*t*t*s[4] + t*t*t*s[6], u*u*u*s[1] + 3*u*u*t*s[3] + 3*u*t*t*s[5] + t*t*t*s[7]]); } });
  const shore = new Float32Array(64);
  for (let k = 0; k < 64; k++) { const y = k / 63 * 420; let best = pts[0], d = 1e9; pts.forEach(p => { const e = Math.abs(p[1] - y); if (e < d) { d = e; best = p; } }); shore[k] = best[0]; }

  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision highp float;
uniform vec2 R;uniform float T;uniform float D;uniform float S[64];
float sh(float y){float f=clamp(y/420.,0.,1.)*63.;int i=int(floor(f));float a=0.,b=0.;
 for(int k=0;k<64;k++){if(k==i)a=S[k];if(k==i+1)b=S[k];}if(i>=63)b=a;return mix(a,b,fract(f));}
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float H(vec2 p){float t=T;float s=0.;
 s+=sin(dot(p,vec2(.86,.5))*.060+t*.9)*1.0;
 s+=sin(dot(p,vec2(.35,.94))*.095+t*1.25)*.65;
 s+=sin(dot(p,vec2(.97,-.26))*.14+t*1.6)*.42;
 s+=sin(dot(p,vec2(-.4,.92))*.23+t*2.2)*.22;
 vec2 q=p*.07+vec2(t*.18,-t*.11);
 s+=(ns(q)+.5*ns(q*2.1+3.1)+.25*ns(q*4.3-1.7))*1.1;
 return s;}
void main(){
 vec2 uv=gl_FragCoord.xy/R;vec2 p=vec2(uv.x*320.,(1.-uv.y)*420.);
 float d=p.x-sh(p.y);                       // distance from the shore (map units)
 float e=.6;float h0=H(p);
 vec3 n=normalize(vec3(-(H(p+vec2(e,0))-h0)/e*2.2,(H(p+vec2(0,e))-h0)/e*2.2,1.));
 vec3 v=normalize(vec3(0.,-.55,1.));       // oblique view for a 3D feel
 vec3 l=normalize(vec3(.45,-.35,.82));      // sun
 float fr=pow(1.-max(dot(n,v),0.),4.)*.9+.06;
 float sp=pow(max(dot(reflect(-l,n),v),0.),90.)*1.6+pow(max(dot(reflect(-l,n),v),0.),12.)*.15;
 float dep=smoothstep(0.,70.,d);
 vec3 shallow=mix(vec3(.36,.82,.86),vec3(.13,.45,.55),D);
 vec3 deep=mix(vec3(.08,.33,.70),vec3(.03,.12,.28),D);
 vec3 sky=mix(vec3(.80,.90,1.),vec3(.25,.38,.6),D);
 vec3 c=mix(shallow,deep,dep);
 c+=(h0-1.)*.035;                           // crests lighter, troughs darker
 c=mix(c,sky,fr*.55);
 // caustics in the shallows
 float ca=ns(p*.18+vec2(T*.6,T*.4))*ns(p*.23-vec2(T*.5,-T*.3));
 c+=vec3(.9,1.,1.)*pow(ca,2.)*.55*(1.-dep);
 // surf: foam bands that run up to the beach
 float sw=sin(d*.42-T*2.6+ns(p*.08)*4.);
 float fm=smoothstep(14.,0.,d)*smoothstep(.35,.95,sw+ns(p*.35+T)*.6);
 fm+=smoothstep(4.,0.,d)*.8;
 // whitecaps on high crests
 fm+=smoothstep(2.75,3.4,h0)*smoothstep(30.,80.,d)*.7;
 c=mix(c,vec3(1.),clamp(fm,0.,1.)*.85);
 c+=vec3(1.,.97,.9)*sp;
 float a=smoothstep(0.,.07,uv.y)*smoothstep(1.,.93,uv.y)*smoothstep(1.,.86,uv.x)*.96;
 gl_FragColor=vec4(c*a,a);}`;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; };
  let pr;
  try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr); gl.useProgram(pr); }
  catch (err) { console.warn('sea', err); return; }
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uD = gl.getUniformLocation(pr, 'D');
  gl.uniform1fv(gl.getUniformLocation(pr, 'S'), shore);
  const isDark = () => { const t = document.documentElement.getAttribute('data-theme'); return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };
  const fit = () => { const r = cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(r.width * k)), h = Math.max(1, Math.round(r.height * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(uR, w, h); } };
  let on = false, raf = 0; const t0 = performance.now();
  const frame = now => { fit(); gl.uniform1f(uT, (now - t0) / 1000); gl.uniform1f(uD, isDark() ? 1 : 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); raf = on ? requestAnimationFrame(frame) : 0; };
  box.classList.add('gl');
  frame(t0);
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(frame); }).observe(cv);
  else { on = true; raf = requestAnimationFrame(frame); }
})();
