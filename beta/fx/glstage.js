'use strict';
// ============================================================================
//  検証版 (beta) — stage 3: GLStage. The phone's GPU (WebGL) adds what a 2D canvas cannot do cheaply:
//    · real bloom: the bright parts of the cue drawing (beta/fx/director.js, #dir-cv) bleed soft light around them
//    · shockwaves: at a finishing hit, a ring of light with a slight colour split (red outside, blue inside) runs outward
//  How: every frame while a cue plays, #dir-cv is copied into a small canvas (1/3 size), sent to the GPU,
//  bright parts are picked out and blurred (two passes each way), then drawn over the screen in "screen" blend
//  on a half-size WebGL canvas. Nothing is drawn when nothing plays; the 2D drawing itself is unchanged.
//  Off: β menu switch (eg_gls = '0'), the reduced-motion option (body.calm), no WebGL, or the phone is too slow
//  (slow frames for a while → off for this visit). When off, the game looks exactly like stage 2.
// ============================================================================
const GLS = (() => {
  const KEY = 'eg_gls';
  const on = () => { try { return localStorage.getItem(KEY) !== '0' && !sessionStorage.getItem('eg_gls_slow'); } catch (e) { return true; } };
  const set = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); if (v) sessionStorage.removeItem('eg_gls_slow'); } catch (e) {} };
  const SMALL = 3, GLDIV = 2, MAXW = 8;
  const FORCE = (() => { try { return localStorage.getItem('eg_gls_force') === '1'; } catch (e) { return false; } })();   // tests only: never switch off for slowness
  let cv = null, gl = null, sc = null, sg = null, ok = null, raf = 0, W = 0, H = 0, sw = 0, sh = 0, gw = 0, gh = 0;
  let P = {}, T = {}, F = {}, quad = null, slow = 0, frames = 0, lastT = 0, boost = 0;
  const waves = [], st = { frames: 0, waves: 0, off: '' };

  const VQ = `attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  // bright pass: keep what is bright, softly (knee), from the copied cue drawing
  const F_BRIGHT = `precision mediump float; varying vec2 v; uniform sampler2D s;
    void main(){ vec4 c=texture2D(s,vec2(v.x,1.-v.y)); float l=max(c.r,max(c.g,c.b)); float k=smoothstep(.5,.92,l); gl_FragColor=vec4(c.rgb*k,1.); }`;
  // separable 9-tap gaussian
  const F_BLUR = `precision mediump float; varying vec2 v; uniform sampler2D s; uniform vec2 d;
    void main(){ vec3 c=texture2D(s,v).rgb*.227;
      c+=(texture2D(s,v+d*1.385).rgb+texture2D(s,v-d*1.385).rgb)*.316; c+=(texture2D(s,v+d*3.23).rgb+texture2D(s,v-d*3.23).rgb)*.07;
      gl_FragColor=vec4(c,1.); }`;
  // final: bloom (two radii) + shockwave rings with a colour split
  const F_OUT = `precision mediump float; varying vec2 v; uniform sampler2D b1; uniform sampler2D b2; uniform float gain; uniform vec2 scr;
    uniform vec4 wv[${MAXW}]; uniform vec3 wc[${MAXW}];
    void main(){ vec3 c=texture2D(b1,v).rgb*gain*1.1+texture2D(b2,v).rgb*gain*.9;
      vec2 px=vec2(v.x,1.-v.y)*scr;
      for(int i=0;i<${MAXW};i++){ vec4 w=wv[i]; if(w.w<=0.) continue; float d=length((px-w.xy)*vec2(1.,1.35));
        float th=10.+w.z*.08, r=w.z; float e=w.w;
        float R=exp(-pow((d-r-3.)/th,2.)), G=exp(-pow((d-r)/th,2.)), B=exp(-pow((d-r+3.)/th,2.));
        c+=vec3(R*(wc[i].r*.6+.4),G*(wc[i].g*.6+.4),B*(wc[i].b*.6+.4))*e*.55; }
      gl_FragColor=vec4(c,1.); }`;

  function sh_(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(fs) { const p = gl.createProgram(); gl.attachShader(p, sh_(gl.VERTEX_SHADER, VQ)); gl.attachShader(p, sh_(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
  function texFB(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }

  function init() {
    if (ok !== null) return ok;
    try {
      cv = document.createElement('canvas'); cv.id = 'gls-cv'; cv.setAttribute('aria-hidden', 'true');
      gl = cv.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' });
      if (!gl) { st.off = 'no webgl'; return ok = false; }
      sc = document.createElement('canvas'); sg = sc.getContext('2d');
      P.bright = prog(F_BRIGHT); P.blur = prog(F_BLUR); P.out = prog(F_OUT);
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      T.src = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T.src); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; st.off = 'context lost'; hide(); });
      document.body.appendChild(cv); size(); addEventListener('resize', size); return ok = true;
    } catch (e) { console.warn('GLS', e); st.off = 'init failed'; return ok = false; }
  }
  function size() { if (!gl) return; W = innerWidth; H = innerHeight; sw = Math.max(8, Math.round(W / SMALL)); sh = Math.max(8, Math.round(H / SMALL)); gw = Math.round(W / GLDIV); gh = Math.round(H / GLDIV);
    cv.width = gw; cv.height = gh; sc.width = sw; sc.height = sh;
    F.a = texFB(sw, sh); F.b = texFB(sw, sh); F.c = texFB(Math.max(4, sw >> 1), Math.max(4, sh >> 1)); F.d = texFB(Math.max(4, sw >> 1), Math.max(4, sh >> 1)); }
  function pass(p, out, src, set) { gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : gw, out ? out.h : gh);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(gl.getUniformLocation(p, 's'), 0); if (set) set(p); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  const blur = (p, a, b) => { pass(P.blur, b, a.t, q => gl.uniform2f(gl.getUniformLocation(q, 'd'), 1 / a.w, 0)); pass(P.blur, a, b.t, q => gl.uniform2f(gl.getUniformLocation(q, 'd'), 0, 1 / a.h)); };

  const active = () => typeof DIR !== 'undefined' && DIR.on() && (() => { const s = DIR.stats; return s.runners > 0 || s.fx > 0; })();
  const enabled = () => on() && !document.body.classList.contains('calm');
  function hide() { if (cv) cv.style.visibility = 'hidden'; }
  function kick() { if (!raf && enabled() && init()) { lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = 0; const dt = now - lastT; lastT = now;
    const dirCv = document.getElementById('dir-cv'), live = active() || waves.some(w => w.e > 0);
    if (!dirCv || !live || !enabled()) { hide(); frames = 0; return; }
    // a slow phone: frames over 45 ms for most of a second → off for this visit
    if (frames > 4) { slow = dt > 45 ? slow + 1 : Math.max(0, slow - 1); if (slow > 24 && !FORCE) { try { sessionStorage.setItem('eg_gls_slow', '1'); } catch (e) {} st.off = 'slow'; hide(); return; } }
    frames++; st.frames++;
    try {
      sg.clearRect(0, 0, sw, sh); sg.drawImage(dirCv, 0, 0, sw, sh);
      gl.bindTexture(gl.TEXTURE_2D, T.src); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sc);
      pass(P.bright, F.a, T.src); blur(P.blur, F.a, F.b); blur(P.blur, F.a, F.b);
      // a wider, softer glow at half that size
      pass(P.blur, F.c, F.a.t, q => gl.uniform2f(gl.getUniformLocation(q, 'd'), 1 / F.a.w, 0)); blur(P.blur, F.c, F.d);
      const k = Math.min(1, dt / 1000 * (typeof TW !== 'undefined' && TW.spd ? TW.spd : 1));
      waves.forEach(w => { w.r += w.v * k; w.e -= k / w.life; }); for (let i = waves.length - 1; i >= 0; i--) if (waves[i].e <= 0) waves.splice(i, 1);
      boost = Math.max(0, boost - k * 1.5);
      gl.useProgram(P.out); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gw, gh);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, F.a.t); gl.uniform1i(gl.getUniformLocation(P.out, 'b1'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, F.c.t); gl.uniform1i(gl.getUniformLocation(P.out, 'b2'), 1);
      gl.uniform1f(gl.getUniformLocation(P.out, 'gain'), 0.85 + boost); gl.uniform2f(gl.getUniformLocation(P.out, 'scr'), W, H);
      const wv = new Float32Array(MAXW * 4), wc = new Float32Array(MAXW * 3);
      waves.slice(0, MAXW).forEach((w, i) => { wv.set([w.x, w.y, w.r, Math.max(0, w.e) * w.s], i * 4); wc.set(w.c, i * 3); });
      gl.uniform4fv(gl.getUniformLocation(P.out, 'wv'), wv); gl.uniform3fv(gl.getUniformLocation(P.out, 'wc'), wc);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.activeTexture(gl.TEXTURE0);
      cv.style.visibility = 'visible';
    } catch (e) { console.warn('GLS frame', e); st.off = 'frame failed'; ok = false; hide(); return; }
    raf = requestAnimationFrame(frame);
  }
  // a shockwave at a screen point (css px). s: strength (1 normal, 1.4 big), col 'r,g,b'
  function wave(x, y, s = 1, col = '255,255,255') { if (!enabled() || !init()) return; const c = col.split(',').map(n => (+n || 255) / 255);
    waves.push({ x, y, r: 6, v: 520 * (0.8 + 0.4 * s), e: 1, life: 0.42 + 0.18 * s, s: Math.min(1.6, s), c }); if (waves.length > MAXW) waves.shift(); st.waves++; boost = Math.max(boost, 0.25 * s); kick(); }
  // follow the Director: start drawing when a cue starts
  function watch() { if (typeof DIR === 'undefined') return setTimeout(watch, 300); const P0 = DIR.play, A0 = DIR.add;
    DIR.play = function () { kick(); return P0.apply(this, arguments); }; DIR.add = function () { kick(); return A0.apply(this, arguments); }; }
  watch();
  return { on, set, wave, kick, get ok() { return ok; }, get stats() { return Object.assign({ waves: waves.length }, st); } };
})();
