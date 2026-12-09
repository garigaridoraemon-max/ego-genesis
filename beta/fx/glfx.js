'use strict';
// ============================================================================
//  GLFX — the Ultimate cut-in drawn on the phone's GPU (WebGL). Test version (β) only.
//    · the spirit's art is drawn by a shader: it breathes, and the hair / cloth / light away from the face
//      sway as if in wind (the picture is never cut out or repainted: one image, gently displaced; the face is held still)
//    · real bloom: bright parts of the art glow and bleed light around them
//    · light rays turn slowly behind the spirit, a light sweep crosses the art
//    · at the impact: a shockwave ripples the art, a burst of ~700 sparks, then motes keep rising
//  Turned off by the β menu switch (eg_glfx = '0'), by the reduced-motion option (body.calm), or when the GPU is too slow.
//  When it is off, or anything fails, the cut-in stays exactly as it was (the normal <img>).
// ============================================================================
const GLFX = (() => {
  const KEY = 'eg_glfx';
  const on = () => { try { return localStorage.getItem(KEY) !== '0' && !sessionStorage.getItem('eg_glfx_slow'); } catch (e) { return true; } };
  const set = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} };
  let cv = null, gl = null, P = {}, buf = {}, fb = {}, W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1), dead = false;
  const tex = new Map();
  const FORCE = (() => { try { return localStorage.getItem('eg_glfx_force') === '1'; } catch (e) { return false; } })();   // tests only: never fall back   // art src -> texture (last few)

  // ---------- shaders ----------
  const VQ = `attribute vec2 p; varying vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const NOISE = `
    float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    float fbm(vec2 p){ return n2(p)*.55 + n2(p*2.1+3.7)*.3 + n2(p*4.3+9.1)*.15; }`;
  // the art: quad placed at the art box (px), the image fitted inside it like object-fit:contain
  const V_ART = `attribute vec2 p; uniform vec4 box; uniform vec2 scr; varying vec2 v;
    void main(){ v=vec2(p.x*.5+.5, .5-p.y*.5); vec2 q=box.xy+v*box.zw; gl_Position=vec4(q.x/scr.x*2.-1., 1.-q.y/scr.y*2., 0., 1.); }`;
  const F_ART = `precision highp float; varying vec2 v; uniform sampler2D img; uniform vec4 fit; uniform vec2 face; uniform float t, amp, sweep, flash, asp, wave, waveR; uniform vec3 tint;
    ${NOISE}
    void main(){
      // v = position in the art box (0..1). fit = image rect inside the box (x,y,w,h in box units)
      vec2 iu = (v - fit.xy) / fit.zw;
      // wind: displacement grows with distance from the face; the face itself stays still
      vec2 d = (iu - face) * vec2(asp, 1.);
      float far = smoothstep(.10, .42, length(d));
      vec2 w = vec2(fbm(iu*3.2 + vec2(t*.55, t*.2)) - .5, fbm(iu*3.2 + vec2(5.2 - t*.25, t*.5 + 1.3)) - .5);
      iu += w * amp * far;
      // breathing
      iu = (iu - vec2(.5, 1.)) / (1. + .006*sin(t*2.2)) + vec2(.5, 1.);
      // shockwave from the face
      float r = length(d), ring = exp(-pow((r - waveR) / .045, 2.)) * wave;
      iu -= normalize(d + 1e-4) * ring * .025 / vec2(asp, 1.);
      if (iu.x < 0. || iu.x > 1. || iu.y < 0. || iu.y > 1.) { gl_FragColor = vec4(0.); return; }
      vec4 c = texture2D(img, iu);
      // the same soft edges the <img> has (mask in box units)
      float m = smoothstep(0., .09, v.x) * smoothstep(1., .91, v.x) * smoothstep(1., .82, v.y);
      // light sweep, impact flash, a little glow on the ring
      float s = exp(-pow((v.x*.75 + v.y*.45 - sweep) / .07, 2.));
      vec3 col = c.rgb * (1. + flash*.18) + tint * (s*.22 + ring*.35) * c.a;
      gl_FragColor = vec4(col, 1.) * c.a * m;
    }`;
  // light rays turning behind the spirit
  const F_RAYS = `precision highp float; varying vec2 v; uniform vec2 c, scr; uniform float t, k; uniform vec3 tint;
    ${NOISE}
    void main(){ vec2 p = (vec2(v.x, 1. - v.y)*scr - c) / scr.y; float a = atan(p.y, p.x), r = length(p);
      float b = pow(n2(vec2(a*7. + t*.25, 1.)), 3.) * 1.4 + pow(n2(vec2(a*17. - t*.4, 4.)), 4.) * .8;
      float i = b * exp(-r*1.6) * smoothstep(.0, .08, r) * k;
      gl_FragColor = vec4(tint * i, i * .8); }`;
  const F_BRIGHT = `precision mediump float; varying vec2 v; uniform sampler2D s; uniform float th;
    void main(){ vec4 c = texture2D(s, v); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c.rgb * smoothstep(th, 1., l), 1.); }`;
  const F_BLUR = `precision mediump float; varying vec2 v; uniform sampler2D s; uniform vec2 dir;
    void main(){ vec3 c = texture2D(s, v).rgb * .227;
      c += (texture2D(s, v + dir*1.385).rgb + texture2D(s, v - dir*1.385).rgb) * .316;
      c += (texture2D(s, v + dir*3.231).rgb + texture2D(s, v - dir*3.231).rgb) * .070;
      gl_FragColor = vec4(c, 1.); }`;
  const F_COMP = `precision mediump float; varying vec2 v; uniform sampler2D a, b1, b2; uniform float k, ca; uniform vec3 tint;
    void main(){ vec4 s = texture2D(a, v);
      if (ca > 0.) { vec2 o = (v - .5) * ca; s.r = texture2D(a, v + o).r; s.b = texture2D(a, v - o).b; }
      vec3 g = (texture2D(b1, v).rgb * .6 + texture2D(b2, v).rgb) * k; g = mix(g, g * tint * 1.6, .45);
      gl_FragColor = vec4(s.rgb + g, clamp(s.a + max(g.r, max(g.g, g.b)), 0., 1.)); }`;
  // sparks: everything is worked out on the GPU from a seed and the time
  const V_PART = `attribute vec4 sd; uniform vec2 c, scr; uniform float t, t0, dpr, big; varying float al; varying vec3 col; uniform vec3 c1, c2;
    void main(){
      float kind = step(.55, sd.w);                     // 0: burst spark, 1: rising mote
      float life = mix(.9 + sd.z*.7, 2.4 + sd.z*1.5, kind);
      float st = mix(t0, t0 + sd.x*life, kind);         // motes start at random moments
      float a = mod(t - st, life), u = a / life;
      if (t < st) { gl_Position = vec4(2.,2.,0.,1.); gl_PointSize = 0.; al = 0.; return; }
      vec2 p;
      if (kind < .5) { float ang = sd.x*6.2832, sp = (120. + sd.y*620.) * big;
        float e = 1. - exp(-a*3.2); p = c + vec2(cos(ang), sin(ang)) * sp * e / 3.2 + vec2(0., 90.*a*a);
        al = (1. - u) * step(a, life) * step(t - t0, life); }
      else { p = vec2(sd.y*scr.x, scr.y*(1.05 - u*1.15)) + vec2(sin(t*1.3 + sd.z*9.)*18., 0.);
        al = sin(u*3.1416) * .75; }
      col = mix(c1, c2, sd.z);
      gl_Position = vec4(p.x/scr.x*2.-1., 1.-p.y/scr.y*2., 0., 1.);
      gl_PointSize = (mix(2.2, 3.6, sd.y) + kind*(sd.z*3.)) * dpr * mix(1.4, 1., u);
    }`;
  const F_PART = `precision mediump float; varying float al; varying vec3 col;
    void main(){ vec2 q = gl_PointCoord - .5; float d = length(q); float i = (exp(-d*d*28.) + exp(-d*d*120.)) * al; gl_FragColor = vec4(mix(col, vec3(1.), .55) * i, i); }`;

  // ---------- setup ----------
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function prog(vs, fs) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u }; }
  function init() {
    if (gl || dead) return !!gl;
    try {
      cv = document.createElement('canvas'); cv.className = 'glfx';
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
      if (!gl) throw new Error('no webgl');
      P.art = prog(V_ART, F_ART); P.rays = prog(VQ, F_RAYS); P.bright = prog(VQ, F_BRIGHT); P.blur = prog(VQ, F_BLUR); P.comp = prog(VQ, F_COMP); P.part = prog(V_PART, F_PART);
      buf.q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const N = 1100, sd = new Float32Array(N * 4); for (let i = 0; i < sd.length; i++) sd[i] = Math.random();
      for (let i = 0; i < N; i++) sd[i * 4 + 3] = i < 700 ? Math.random() * 0.55 : 0.55 + Math.random() * 0.45;   // 700 burst sparks, 400 motes
      buf.p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf.p); gl.bufferData(gl.ARRAY_BUFFER, sd, gl.STATIC_DRAW); buf.pn = N;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); gl = null; dead = true; });
      return true;
    } catch (e) { console.warn('GLFX off:', e.message); gl = null; dead = true; return false; }
  }
  function target(w, h) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h }; }
  function resize(el) {
    const w = Math.round((el ? el.clientWidth : innerWidth) * DPR), h = Math.round((el ? el.clientHeight : innerHeight) * DPR); if (w === W && h === H) return;
    W = w; H = h; cv.width = W; cv.height = H;
    Object.values(fb).forEach(o => { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); });
    fb.s = target(W, H); fb.h1 = target(W >> 1, H >> 1); fb.h2 = target(W >> 1, H >> 1); fb.q1 = target(W >> 2, H >> 2); fb.q2 = target(W >> 2, H >> 2);
  }
  function artTex(src) { return new Promise(res => {
    if (tex.has(src)) return res(tex.get(src));
    const im = new Image(); im.onload = () => { if (!gl) return res(null);
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
      const o = { t, w: im.naturalWidth, h: im.naturalHeight }; tex.set(src, o);
      if (tex.size > 4) { const [k, v] = tex.entries().next().value; gl.deleteTexture(v.t); tex.delete(k); }
      res(o); };
    im.onerror = () => res(null); im.src = src; }); }
  const rgb = s => String(s || '255,255,255').split(',').map(x => (+x || 0) / 255);
  const quad = p => { gl.bindBuffer(gl.ARRAY_BUFFER, buf.q); const l = gl.getAttribLocation(p.p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); };
  function pass(p, out, setU) { gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : W, out ? out.h : H); quad(p); setU(p.u); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  function bindT(u, unit, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, unit); }

  // ---------- one cut-in ----------
  async function glCut(ci, u, two, fast) {
    if (!on() || document.body.classList.contains('calm') || !u || !u.ch || !u.ch.art || u.side === 'e' || !init()) return;
    const T = await artTex(u.ch.art); if (!T || !gl || !ci.isConnected) return;
    const box = ci.querySelector('.uc-art'), img = box && box.querySelector('img'); if (!box) return;
    resize(ci); ci.insertBefore(cv, ci.querySelector('.uc-txt')); ci.classList.add('gl');
    const S = SIGFX.sig(u.ch), C1 = rgb(S.c[0]), C2 = rgb(S.c[1]), TI = rgb(S.c[1] || S.c[0]);
    const F = (typeof FACE !== 'undefined' && FACE[u.ch.id]) || [50, 15], face = [F[0] / 100, F[1] / 100];
    const t0 = performance.now(), HIT = fast ? 0.18 : 0.32, big = two ? 1.35 : 1;
    let frames = 0, slow = 0, last = t0;
    const frame = now => {
      if (!gl || !ci.isConnected) { if (cv.parentNode) cv.remove(); return; }
      const t = (now - t0) / 1000, dt = now - last; last = now; frames++;
      if (frames > 4 && frames < 40 && dt > 40) slow++;
      if (slow > 12 && !FORCE) { try { sessionStorage.setItem('eg_glfx_slow', '1'); } catch (e) {} ci.classList.remove('gl'); cv.remove(); return; }   // this phone is too slow: back to the normal cut-in
      resize(ci);
      // where the art box is right now (it is animated by CSS), in canvas pixels
      const r = box.getBoundingClientRect(), cr = cv.getBoundingClientRect(), kx = W / (cr.width || 1), ky = H / (cr.height || 1);
      const bx = [(r.left - cr.left) * kx, (r.top - cr.top) * ky, r.width * kx, r.height * ky];
      // object-fit: contain, anchored at the bottom centre (as the <img>)
      const ia = T.w / T.h, ba = r.width / r.height; let fw = 1, fh = 1; if (ia > ba) fh = ba / ia; else fw = ia / ba;
      const fit = [(1 - fw) / 2, 1 - fh, fw, fh];
      const fx = bx[0] + (fit[0] + face[0] * fw) * bx[2], fy = bx[1] + (fit[1] + face[1] * fh) * bx[3];
      const th = t - HIT, wave = th > 0 && th < 0.7 ? 1 - th / 0.7 : 0, flash = th > 0 ? Math.exp(-th * 7) : 0;
      // 1) the scene: rays, then the art
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb.s.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      pass(P.rays, fb.s, U => { gl.uniform2f(U.c, fx, fy); gl.uniform2f(U.scr, W, H); gl.uniform1f(U.t, t); gl.uniform1f(U.k, Math.min(1, t * 3) * (two ? 1.3 : 0.9) * (1 + flash)); gl.uniform3fv(U.tint, TI); });
      gl.useProgram(P.art.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.s.f); gl.viewport(0, 0, W, H); quad(P.art);
      { const U = P.art.u; gl.uniform4fv(U.box, bx); gl.uniform2f(U.scr, W, H); bindT(U.img, 0, T.t); gl.uniform4fv(U.fit, fit); gl.uniform2fv(U.face, face);
        gl.uniform1f(U.t, t); gl.uniform1f(U.amp, two ? 0.016 : 0.012); gl.uniform1f(U.sweep, -0.4 + Math.max(0, t - HIT) * 2.6); gl.uniform1f(U.flash, flash);
        gl.uniform1f(U.asp, (T.w / T.h)); gl.uniform1f(U.wave, wave); gl.uniform1f(U.waveR, Math.max(0, th) * 1.1); gl.uniform3fv(U.tint, TI); }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      // 2) bloom: bright parts, blurred twice at half and quarter size
      pass(P.bright, fb.h1, U => { bindT(U.s, 0, fb.s.t); gl.uniform1f(U.th, 0.8 - flash * 0.1); });
      pass(P.blur, fb.h2, U => { bindT(U.s, 0, fb.h1.t); gl.uniform2f(U.dir, 1.6 / fb.h1.w, 0); });
      pass(P.blur, fb.h1, U => { bindT(U.s, 0, fb.h2.t); gl.uniform2f(U.dir, 0, 1.6 / fb.h1.h); });
      pass(P.blur, fb.q1, U => { bindT(U.s, 0, fb.h1.t); gl.uniform2f(U.dir, 2.4 / fb.q1.w, 0); });
      pass(P.blur, fb.q2, U => { bindT(U.s, 0, fb.q1.t); gl.uniform2f(U.dir, 0, 2.4 / fb.q1.h); });
      // 3) onto the screen, then the sparks on top
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      pass(P.comp, null, U => { bindT(U.a, 0, fb.s.t); bindT(U.b1, 1, fb.h1.t); bindT(U.b2, 2, fb.q2.t); gl.uniform1f(U.k, (two ? 0.55 : 0.4) * (1 + flash) * (0.85 + 0.15 * Math.sin(t * 3)));
        gl.uniform1f(U.ca, two ? 0.006 + flash * 0.02 : flash * 0.012); gl.uniform3fv(U.tint, TI); });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.part.p);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.p); const l = gl.getAttribLocation(P.part.p, 'sd'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0);
      { const U = P.part.u; gl.uniform2f(U.c, fx, fy); gl.uniform2f(U.scr, W, H); gl.uniform1f(U.t, t); gl.uniform1f(U.t0, HIT); gl.uniform1f(U.dpr, DPR); gl.uniform1f(U.big, big * DPR); gl.uniform3fv(U.c1, C1); gl.uniform3fv(U.c2, C2); }
      gl.drawArrays(gl.POINTS, 0, buf.pn); gl.disableVertexAttribArray(l); gl.disable(gl.BLEND);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  // a cut-in on its own, from the β menu, to compare the two looks without a battle
  function preview(id, withGL) {
    const ch = CHARS.find(c => c.id === id) || CHARS.find(c => owned.has(c.id)) || CHARS[0];
    const was = on(); set(withGL); try { sessionStorage.removeItem('eg_glfx_slow'); } catch (e) {}
    const u = BT.unit(ch, 'p'), sb = document.getElementById('s-battle');
    const pr = window.ultCut(u, false, false);    // the wrapped one, so the shader joins in when withGL
    const ci = [...sb.querySelectorAll('.ultcut')].pop(); if (ci && !sb.classList.contains('on')) document.body.appendChild(ci);
    set(was); return Promise.resolve(pr).catch(e => console.warn(e));
  }
  let ultCut0 = null;
  // wrap the game's cut-in: it appends .ultcut synchronously before its first wait, so the shader can take it over at once
  function hook() { if (typeof window.ultCut !== 'function' || ultCut0) return; ultCut0 = window.ultCut;
    window.ultCut = function (u, fast, two) { const pr = ultCut0.apply(this, arguments); try { const ci = [...document.querySelectorAll('#s-battle .ultcut')].pop(); if (ci) glCut(ci, u, two, fast); } catch (e) {} return pr; }; }
  if (window.BETA && BETA.ok) { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', hook); else hook(); }
  return { on, set, glCut, preview, get ok() { return !!gl && !dead; } };
})();
