// WebGL2 world renderer: water/terrain shader, instanced units, additive beams and sparks.
// Purely cosmetic: reads sim state, never writes it.
(function () {
  'use strict';
  var VS_Q = '#version 300 es\nin vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';
  var FS_WORLD = '#version 300 es\nprecision highp float;\nuniform sampler2D H; uniform vec2 res; uniform vec2 cam; uniform float sc; uniform float tide; uniform float time; out vec4 o;\n' +
  'float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n' +
  'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }\n' +
  'float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=.5; } return s; }\n' +
  'float hgt(vec2 wp){ vec2 uv=wp/64.; if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return 0.; return texture(H,uv).r; }\n' +
  'void main(){\n' +
  '  vec2 fc=vec2(gl_FragCoord.x, res.y-gl_FragCoord.y); vec2 wp=(fc-res*.5)/sc+cam;\n' +
  '  float h=hgt(wp); float wl=mix(.28,.66,tide); float depth=wl-h;\n' +
  '  vec2 e=vec2(.35,0.); vec3 col; float t=time;\n' +
  '  if(depth>0.){\n' +
  '    vec2 q=wp*1.3; float w1=fbm(q+vec2(t*.15,t*.1)), w2=fbm(q*1.7-vec2(t*.12,-t*.18));\n' +
  '    float wv=w1*.6+w2*.4; vec3 deepc=vec3(.02,.15,.28), shal=vec3(.12,.58,.66);\n' +
  '    float d=smoothstep(0.,.55,depth); col=mix(shal,deepc,d);\n' +
  '    col+=vec3(.05,.12,.12)*smoothstep(.45,.75,wv)*(1.-d*.6);\n' +
  '    vec2 g=vec2(fbm((wp+e.xy)*1.3+vec2(t*.15,t*.1))-fbm((wp-e.xy)*1.3+vec2(t*.15,t*.1)), fbm((wp+e.yx)*1.3+vec2(t*.15,t*.1))-fbm((wp-e.yx)*1.3+vec2(t*.15,t*.1)));\n' +
  '    vec3 n=normalize(vec3(-g*2.2,1.)); vec3 L=normalize(vec3(-.4,-.5,.8)); float sp=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),48.); col+=vec3(.9,.95,1.)*sp*.22*(1.-d*.5);\n' +
  '    float foam=smoothstep(.09,0.,depth)*(.55+.45*sin(t*1.6+h*60.+wv*6.)); col=mix(col,vec3(.95,.98,1.),clamp(foam,0.,1.)*.8);\n' +
  '    float caustic=pow(noise(wp*2.4+vec2(t*.2,-t*.15)),3.)*(1.-d)*.22; col+=caustic;\n' +
  '  } else {\n' +
  '    float up=-depth; float det=fbm(wp*2.2); vec3 sand=vec3(.84,.76,.55)*(.9+.2*det), wet=vec3(.55,.48,.34);\n' +
  '    vec3 grass=mix(vec3(.22,.46,.26),vec3(.32,.55,.30),det); vec3 rock=vec3(.42,.44,.40);\n' +
  '    float landness=smoothstep(.58,.9,h); col=mix(sand,grass,landness); col=mix(col,rock,smoothstep(.8,1.,fbm(wp*.7+3.))*landness*.6);\n' +
  '    col=mix(wet,col,smoothstep(0.,.12,up));\n' +
  '    float hs=(hgt(wp+vec2(-.4,-.4))-hgt(wp+vec2(.4,.4))); col*=1.+hs*1.6;\n' +
  '    col*=.92+.16*noise(wp*9.);\n' +
  '  }\n' +
  '  col*=mix(vec3(1.07,.99,.88),vec3(.86,.95,1.1),tide);\n' +
  '  vec2 uvs=gl_FragCoord.xy/res; float vg=smoothstep(1.15,.35,length((uvs-.5)*vec2(1.,1.1))); col*=mix(.55,1.,vg);\n' +
  '  col=mix(col,col*vec3(.85,.92,1.1),1.-tide*.0);\n' +
  '  o=vec4(pow(col,vec3(.95)),1.); }';
  var VS_U = '#version 300 es\nin vec2 q; in vec2 pos; in vec4 a; in vec2 b; uniform vec2 res; uniform vec2 cam; uniform float sc; uniform float shadow; out vec2 v; flat out vec4 fa; flat out vec2 fb;\n' +
  'void main(){ float ang=a.w; float c=cos(ang), s=sin(ang); float size=a.x>5.5?2.6:(a.x>4.5?4.6:(a.x>2.5?2.7:2.1)); vec2 r=vec2(q.x*c-q.y*s, q.x*s+q.y*c); v=q; fa=a; fb=b;\n' +
  '  vec2 wp=pos+r*size*.5+ (shadow>.5? vec2(.12,.18):vec2(0.)) + ((a.x>1.5&&a.x<2.5)? vec2(0.,-.35):vec2(0.)) ;\n' +
  '  if(shadow>.5 && a.x>1.5 && a.x<2.5) wp=pos+r*size*.5+vec2(.3,.55);\n' +
  '  vec2 px=(wp-cam)*sc+res*.5; gl_Position=vec4(px.x/res.x*2.-1., 1.-px.y/res.y*2., 0., 1.); }';
  var FS_U = '#version 300 es\nprecision highp float;\nin vec2 v; flat in vec4 fa; flat in vec2 fb; uniform float shadow; uniform float time; out vec4 o;\n' +
  'float sdC(vec2 p,vec2 c,float r){ return length(p-c)-r; }\n' +
  'float sdS(vec2 p,vec2 a,vec2 b,float r){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); return length(pa-ba*h)-r; }\n' +
  'float sdE(vec2 p,vec2 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/max(k1,1e-4); }\n' +
  'float sdT(vec2 p,vec2 a,vec2 b,vec2 c){ vec2 e0=b-a,e1=c-b,e2=a-c,v0=p-a,v1=p-b,v2=p-c; vec2 p0=v0-e0*clamp(dot(v0,e0)/dot(e0,e0),0.,1.),p1=v1-e1*clamp(dot(v1,e1)/dot(e1,e1),0.,1.),p2=v2-e2*clamp(dot(v2,e2)/dot(e2,e2),0.,1.); float s=sign(e0.x*e2.y-e0.y*e2.x); vec2 d=min(min(vec2(dot(p0,p0),s*(v0.x*e0.y-v0.y*e0.x)),vec2(dot(p1,p1),s*(v1.x*e1.y-v1.y*e1.x))),vec2(dot(p2,p2),s*(v2.x*e2.y-v2.y*e2.x))); return -sqrt(d.x)*sign(d.y); }\n' +
  'float smn(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }\n' +
  'void main(){ vec2 p=v*1.15; float kind=fa.x; float ph=fb.y; float d=1.;\n' +
  '  vec3 team=fa.y<.5? vec3(.22,.78,1.):vec3(1.,.30,.28); float aa=.03;\n' +
  '  if(kind<.5){ d=smn(sdE(p,vec2(.5,.42)), min(sdC(p,vec2(.66,.36),.13),sdC(p,vec2(.66,-.36),.13)), .12); d=smn(d,min(sdS(p,vec2(.3,.26),vec2(.58,.36),.06),sdS(p,vec2(.3,-.26),vec2(.58,-.36),.06)),.08);\n' +
  '    for(int i=0;i<3;i++){ float x=-.22+float(i)*.22; float sw=.1*sin(time*9.+ph+float(i)*2.1); d=min(d,min(sdS(p,vec2(x,.3),vec2(x+sw,.62),.045),sdS(p,vec2(x,-.3),vec2(x-sw,-.62),.045))); } }\n' +
  '  else if(kind<1.5){ float bow=abs(p.y)-.27*clamp((.78-p.x)/.95,0.,1.); d=max(bow,max(p.x-.78,-p.x-.6)); d=d-.05; }\n' +
  '  else if(kind<2.5){ float f=.55+.45*sin(time*13.+ph); d=sdE(p,vec2(.3,.13)); float w1=sdT(p,vec2(.22,.05),vec2(-.42,.92*f),vec2(-.1,.05)), w2=sdT(p,vec2(.22,-.05),vec2(-.42,-.92*f),vec2(-.1,-.05)); d=min(d,min(w1,w2)); d=min(d,sdS(p,vec2(-.1,0.),vec2(-.62,0.),.03)); }\n' +
  '  else if(kind<3.5){ d=min(max(abs(p.x+.02)-.5,abs(p.y)-.34)-.06, min(max(abs(p.x)-.55,abs(abs(p.y)-.42)-.1)-.03, sdS(p,vec2(.1,0.),vec2(.95,0.),.07))); }\n' +
  '  else if(kind<4.5){ float bow=abs(p.y)-.32*clamp((1.0-p.x)/1.1,0.,1.); d=max(bow,max(p.x-1.0,-p.x-.85))-.05; }\n' +
  '  else if(kind<5.5){ d=sdC(p,vec2(0.),.95); }\n' +
  '  else { float an=atan(p.y,p.x); d=length(p)-.7-.05*cos(an*8.); }\n' +
  '  if(shadow>.5){ float s=smoothstep(.14,-.12,d); o=vec4(0.,0.,0.,s*.3); return; }\n' +
  '  vec3 col; float fill=smoothstep(aa,-aa,d); float rimv=smoothstep(.07,0.,abs(d+.035));\n' +
  '  vec3 L=normalize(vec3(-.4,-.5,.8)); vec3 n=normalize(vec3(p*.9, sqrt(max(.05,1.-dot(p,p)*.7)))); float lit=.55+.5*dot(n,L);\n' +
  '  if(kind<.5){ col=team*lit; col=mix(col,team*.45,smoothstep(.0,.18,-d)*0.0); float plates=smoothstep(.02,0.,abs(sdE(p+vec2(.1,0.),vec2(.3,.26))))*.35; col-=plates; col+=vec3(.9)*smoothstep(.04,0.,sdC(p,vec2(.3,.14),.05))+vec3(.9)*smoothstep(.04,0.,sdC(p,vec2(.3,-.14),.05)); }\n' +
  '  else if(kind<1.5){ col=mix(vec3(.82,.86,.9),team,smoothstep(.12,-.1,p.y*p.y*4.-.04)*0.0); col=vec3(.80,.84,.88)*lit; col=mix(col,team*lit,smoothstep(.07,.03,abs(p.y))); col=mix(col,team*1.2,smoothstep(.03,0.,sdC(p,vec2(-.18,0.),.15))); col=mix(col,vec3(.12,.2,.28),smoothstep(.03,0.,sdC(p,vec2(-.18,0.),.09))); }\n' +
  '  else if(kind<2.5){ col=team*lit*1.05; col=mix(col,vec3(1.),smoothstep(.03,0.,sdC(p,vec2(.12,0.),.06))); col+=team*.25*smoothstep(.3,-.2,sdS(p,vec2(-.1,.05),vec2(-.42,.5),.0)); }\n' +
  '  else if(kind<3.5){ col=mix(vec3(.45,.47,.5),team,smoothstep(.04,-.04,abs(p.x+.02)-.46))*lit; col=mix(col,vec3(.16,.17,.2),smoothstep(.03,0.,max(abs(p.x)-.55,abs(abs(p.y)-.42)-.1))); col=mix(col,vec3(.3,.32,.36),smoothstep(.03,0.,sdS(p,vec2(.1,0.),vec2(.95,0.),.07))); }\n' +
  '  else if(kind<4.5){ col=mix(vec3(.62,.66,.7),team,smoothstep(.05,.0,abs(p.y)-.07))*lit; col=mix(col,vec3(.25,.28,.32),smoothstep(.03,0.,sdC(p,vec2(.35,0.),.17))+smoothstep(.03,0.,sdC(p,vec2(-.3,0.),.15))); col=mix(col,team,smoothstep(.03,0.,sdC(p,vec2(.35,0.),.08))); }\n' +
  '  else if(kind<5.5){ float r=length(p); float an=atan(p.y,p.x); col=vec3(.62,.6,.55)*(.8+.3*lit); col=mix(col,team,smoothstep(.62,.58,r)*step(.5,r)); float st=step(0.,sin(an*6.)); col=mix(col,mix(vec3(.96,.95,.9),vec3(.85,.2,.2),st),smoothstep(.5,.46,r)); col=mix(col,vec3(1.,.93,.55),smoothstep(.2,.0,r)*(.8+.2*sin(time*3.))); }\n' +
  '  else { float r=length(p); col=mix(vec3(.28,.34,.4),vec3(.4,.46,.52),lit-.4); col=mix(col,team,smoothstep(.06,.02,abs(r-.58))); float pc=smoothstep(.3,.0,r); vec3 pearl=vec3(.95,.97,1.); col=mix(col,mix(vec3(.3,.3,.34),pearl,1.-fb.x),pc); }\n' +
  '  col=mix(col,vec3(.02,.06,.1),smoothstep(.0,-.06,d)*0.0); col=mix(col,vec3(.02,.06,.1),smoothstep(-.07,-.015,d)); col+=vec3(.5)*rimv*.15;\n' +
  '  if(fb.x>.5){ float g=dot(col,vec3(.33)); col=mix(col,vec3(g),.5)*(.75+.2*sin(time*10.)); }\n' +
  '  float a=fill; vec3 outc=col;\n' +
  '  if((kind>.5 && kind<1.5)||(kind>3.5&&kind<4.5)){ float fm=smoothstep(.45,.0,abs(p.y)/(.12+max(0.,-.6-p.x)*.45+.001))*smoothstep(-1.2,-.55,p.x)*step(p.x,-.5)*(.55+.45*sin(p.x*20.-time*11.+ph)); vec3 foam=vec3(.93,.98,1.); outc=mix(foam,col,fill); a=max(a,fm*.75*smoothstep(-1.2,-.7,p.x)); }\n' +
  '  float glow=smoothstep(.5,0.,d)*.22*(kind>1.5?1.4:.8); outc=mix(team,outc,fill); a=max(a,glow*(1.-fill)); o=vec4(outc,a); }';
  var VS_B = '#version 300 es\nin vec2 q; in vec4 seg; in vec4 colr; uniform vec2 res; uniform vec2 cam; uniform float sc; uniform float width; out vec2 v; out vec4 cc;\n' +
  'void main(){ vec2 d=seg.zw-seg.xy; float L=length(d)+1e-4; vec2 dir=d/L, nor=vec2(-dir.y,dir.x); float wd=width*colr.a; vec2 wp=seg.xy+dir*(q.x*(L+wd)-wd*.5)+nor*q.y*wd; v=q; cc=colr;\n' +
  '  vec2 px=(wp-cam)*sc+res*.5; gl_Position=vec4(px.x/res.x*2.-1., 1.-px.y/res.y*2., 0., 1.); }';
  var FS_B = '#version 300 es\nprecision highp float;\nin vec2 v; in vec4 cc; out vec4 o; void main(){ float k=1.-abs(v.y); float g=k*k; float e=smoothstep(0.,.1,v.x)*smoothstep(1.,.9,v.x); o=vec4(cc.rgb*g*e*1.4,g*e); }';

  function sh(gl, t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; }
  function prog(gl, vs, fs) { var p = gl.createProgram(); gl.attachShader(p, sh(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl, gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }

  function init(canvas, M) {
    var gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    var N = M.N, S = 128, hd = new Uint8Array(S * S), i, x, y;
    function buildHeight() {
      var tmp = new Float32Array(S * S), HV = [0, 0.5, 1];
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) tmp[y * S + x] = HV[M.terrain[((y / 2) | 0) * N + ((x / 2) | 0)]];
      for (var pass = 0; pass < 3; pass++) {
        var nx = new Float32Array(S * S);
        for (y = 0; y < S; y++) for (x = 0; x < S; x++) { var sm = 0, c = 0; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) { var X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= S || Y >= S) continue; sm += tmp[Y * S + X]; c++; } nx[y * S + x] = sm / c; }
        tmp = nx;
      }
      for (i = 0; i < S * S; i++) hd[i] = Math.max(0, Math.min(255, Math.round(tmp[i] * 255)));
    }
    buildHeight();
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    function upload() { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, S, S, 0, gl.RED, gl.UNSIGNED_BYTE, hd); }
    upload();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var pw = prog(gl, VS_Q, FS_WORLD), pu = prog(gl, VS_U, FS_U), pb = prog(gl, VS_B, FS_B);
    var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var uq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, uq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var bq = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bq); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
    var ub = gl.createBuffer(), bb = gl.createBuffer();
    function loc(p, n) { return gl.getAttribLocation(p, n); }
    function uni(p, n) { return gl.getUniformLocation(p, n); }

    function draw(st) { // st: {W,H,dpr,cx,cy,sc,tide,time,units:Float32Array(n*7),n,beams:Float32Array(m*8),m}
      var pxW = Math.round(st.W * st.dpr), pxH = Math.round(st.H * st.dpr);
      if (canvas.width !== pxW || canvas.height !== pxH) { canvas.width = pxW; canvas.height = pxH; }
      gl.viewport(0, 0, pxW, pxH); gl.disable(gl.BLEND);
      var res = [pxW, pxH], sc = st.sc * st.dpr;
      gl.useProgram(pw); gl.bindBuffer(gl.ARRAY_BUFFER, quad); var l = loc(pw, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uni(pw, 'H'), 0);
      gl.uniform2f(uni(pw, 'res'), res[0], res[1]); gl.uniform2f(uni(pw, 'cam'), st.cx, st.cy); gl.uniform1f(uni(pw, 'sc'), sc); gl.uniform1f(uni(pw, 'tide'), st.tide); gl.uniform1f(uni(pw, 'time'), st.time);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
      if (st.n) { // units: shadow pass then body pass
        gl.useProgram(pu); gl.bindBuffer(gl.ARRAY_BUFFER, ub); gl.bufferData(gl.ARRAY_BUFFER, st.units.subarray(0, st.n * 8), gl.DYNAMIC_DRAW);
        gl.uniform2f(uni(pu, 'res'), res[0], res[1]); gl.uniform2f(uni(pu, 'cam'), st.cx, st.cy); gl.uniform1f(uni(pu, 'sc'), sc); gl.uniform1f(uni(pu, 'time'), st.time);
        gl.bindBuffer(gl.ARRAY_BUFFER, uq); var lq = loc(pu, 'q'); gl.enableVertexAttribArray(lq); gl.vertexAttribPointer(lq, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(lq, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, ub);
        var lp = loc(pu, 'pos'), la = loc(pu, 'a'), lb = loc(pu, 'b');
        gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(lp, 1);
        // a = (kind, team, hp, angle) reads floats 2..5 ; b = (flags, unused)
        gl.enableVertexAttribArray(la); gl.vertexAttribPointer(la, 4, gl.FLOAT, false, 32, 8); gl.vertexAttribDivisor(la, 1);
        gl.enableVertexAttribArray(lb); gl.vertexAttribPointer(lb, 2, gl.FLOAT, false, 32, 24); gl.vertexAttribDivisor(lb, 1);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1f(uni(pu, 'shadow'), 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, st.n);
        gl.uniform1f(uni(pu, 'shadow'), 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, st.n);
        gl.vertexAttribDivisor(lp, 0); gl.vertexAttribDivisor(la, 0); gl.vertexAttribDivisor(lb, 0);
      }
      if (st.m) { // additive beams / sparks
        gl.useProgram(pb); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, st.beams.subarray(0, st.m * 8), gl.DYNAMIC_DRAW);
        gl.uniform2f(uni(pb, 'res'), res[0], res[1]); gl.uniform2f(uni(pb, 'cam'), st.cx, st.cy); gl.uniform1f(uni(pb, 'sc'), sc); gl.uniform1f(uni(pb, 'width'), 0.28);
        gl.bindBuffer(gl.ARRAY_BUFFER, bq); var q2 = loc(pb, 'q'); gl.enableVertexAttribArray(q2); gl.vertexAttribPointer(q2, 2, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(q2, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, bb); var sg = loc(pb, 'seg'), cl = loc(pb, 'colr');
        gl.enableVertexAttribArray(sg); gl.vertexAttribPointer(sg, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribDivisor(sg, 1);
        gl.enableVertexAttribArray(cl); gl.vertexAttribPointer(cl, 4, gl.FLOAT, false, 32, 16); gl.vertexAttribDivisor(cl, 1);
        gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, st.m);
        gl.vertexAttribDivisor(sg, 0); gl.vertexAttribDivisor(cl, 0);
      }
    }
    return { draw: draw, gl: gl, setMap: function () { buildHeight(); upload(); } };
  }
  window.TLGL = { init: init };
})();
