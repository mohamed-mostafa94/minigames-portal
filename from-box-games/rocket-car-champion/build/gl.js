/* تجهيز برامج الرسم (الشيدرز) كلها بالتوازي وقت تحميل اللعبة، بدل ما اللعبة تستنى كل واحد لوحده بعد التحميل */
(function () {
  var cv = document.getElementById('canvas'), H = HTMLCanvasElement.prototype, get0 = H.getContext, gl = null, par = null, R = null;
  var T = new Map(), L = [], Q = [], fly = [], extra = [], used = 0, late = 0, own = 0, done = false, cap = !!window.__cap;
  var ATT = { alpha: false, depth: true, stencil: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false, desynchronized: false };
  function key(p) { return p.__v + '\u0001' + p.__f + '\u0001' + p.__a + '\u0001' + p.__t; }
  function make(vs, fs, at, tf) {                      // من غير أي سؤال عن النتيجة، علشان كارت الشاشة يشتغل في الخلفية
    var v = R.createShader.call(gl, 35633), f = R.createShader.call(gl, 35632), p = R.createProgram.call(gl);
    R.shaderSource.call(gl, v, vs); R.shaderSource.call(gl, f, fs); R.compileShader.call(gl, v); R.compileShader.call(gl, f);
    R.attachShader.call(gl, p, v); R.attachShader.call(gl, p, f);
    if (at) at.split(',').forEach(function (x) { var q = x.split(':'); R.bindAttribLocation.call(gl, p, +q[0], q[1]); });
    if (tf) { var q = tf.split(':'); R.transformFeedbackVaryings.call(gl, p, q[1].split(','), +q[0]); }
    R.linkProgram.call(gl, p); return p;
  }
  function pump() {
    fly = fly.filter(function (p) { return par ? !R.getProgramParameter.call(gl, p, 0x91B1) : performance.now() - p.__at < 40; });
    var n = window.__ready ? 2 : 5;
    while (fly.length < n && Q.length) { var e = Q.shift(); if (e.p || e.u) continue; e.p = make(e.v, e.f, e.a, e.t); e.p.__at = performance.now(); fly.push(e.p); }
    if (Q.length || fly.length) setTimeout(pump, 6); else done = performance.now();
  }
  function hook() {
    R = {}; ['createShader', 'createProgram', 'shaderSource', 'compileShader', 'attachShader', 'detachShader', 'bindAttribLocation', 'transformFeedbackVaryings', 'linkProgram', 'getShaderParameter', 'getShaderInfoLog', 'getProgramParameter'].forEach(function (k) { R[k] = gl[k]; });
    gl.shaderSource = function (s, x) { s.__s = x; }; gl.compileShader = function () {};
    gl.getShaderParameter = function (s, k) { return k === 35713 ? true : R.getShaderParameter.call(gl, s, k); };
    gl.getShaderInfoLog = function () { return ''; };
    gl.createShader = function (t) { var s = R.createShader.call(gl, t); if (s) s.__k = t; return s; };
    gl.createProgram = function () { var p = R.createProgram.call(gl); if (p) p.__a = p.__t = ''; return p; };
    gl.attachShader = function (p, s) { if (s.__k === 35633) p.__v = s.__s; else p.__f = s.__s; };
    gl.detachShader = function () {};
    gl.bindAttribLocation = function (p, i, n) { p.__a += (p.__a ? ',' : '') + i + ':' + n; };
    gl.transformFeedbackVaryings = function (p, v, m) { p.__t = m + ':' + v.join(','); };
    gl.linkProgram = function (p) {
      var k = key(p), e = T.get(k); used++;
      if (cap) (window.__caps = window.__caps || []).push([p.__v, p.__f, p.__a, p.__t, window.__tag || '']);
      if (e && !e.u) { e.u = 1; if (!e.p) { late++; e.p = make(e.v, e.f, e.a, e.t); } p.__r = e.p; e.p = null; e.v = e.f = null; T.delete(k); }
      else { own++; p.__r = make(p.__v, p.__f, p.__a, p.__t); if (!e && !cap && extra.length < 400) extra.push([p.__v, p.__f, p.__a, p.__t]); }
      p.__v = p.__f = null;
    };
    ['getProgramParameter', 'useProgram', 'getUniformLocation', 'getActiveUniform', 'getActiveUniforms', 'getUniformBlockIndex', 'getUniformIndices', 'uniformBlockBinding', 'getActiveUniformBlockParameter', 'getActiveUniformBlockName', 'getProgramInfoLog', 'getAttribLocation', 'validateProgram', 'getTransformFeedbackVarying', 'getActiveAttrib', 'getUniform', 'getFragDataLocation'].forEach(function (k) {
      var o = gl[k]; gl[k] = function (p, a, b) { p = p && p.__r || p; return arguments.length > 2 ? o.call(gl, p, a, b) : arguments.length > 1 ? o.call(gl, p, a) : o.call(gl, p); };
    });
    var del = gl.deleteProgram; gl.deleteProgram = function (p) { if (p && p.__r) { del.call(gl, p.__r); p.__r = null; } del.call(gl, p); };
  }
  // الجدول: سطور متكررة بتتخزن مرة واحدة
  function pack(a) { var ix = new Map(), l = [], s = new Map(), sl = [], add = function (x) { if (!s.has(x)) { s.set(x, sl.length); sl.push(x.split('\n').map(function (y) { if (!ix.has(y)) { ix.set(y, l.length); l.push(y); } return ix.get(y); })); } return s.get(x); }; var p = a.map(function (e) { return [add(e[0]), add(e[1]), e[2], e[3]]; }); return { l: l, s: sl, p: p }; }
  window.__glpack = pack;
  function fill(o) {
    var ml = '#define MAX_LIGHTS ' + Math.min(256, gl.getParameter(35376) >> 8), l = o.l.map(function (x) { return x.indexOf('#define MAX_LIGHTS ') === 0 ? ml : x; });
    var S = o.s.map(function (a) { return a.map(function (i) { return l[i]; }).join('\n'); }), tc = matchMedia('(pointer:coarse)').matches, od = o.d ? (tc ? o.t.concat(o.d) : o.d.concat(o.t)) : o.p.map(function (_, i) { return i; }), sn = {};
    od.forEach(function (i) { if (sn[i]) return; sn[i] = 1; var e = o.p[i], x = { v: S[e[0]], f: S[e[1]], a: e[2], t: e[3], p: null, u: 0 }, k = x.v + '\u0001' + x.f + '\u0001' + x.a + '\u0001' + x.t; if (T.has(k)) return; T.set(k, x); Q.push(x); });
  }
  function db(cb) { try { var q = indexedDB.open('rcc', 1); q.onupgradeneeded = function () { q.result.createObjectStore('f'); }; q.onsuccess = function () { cb(q.result); }; q.onerror = function () { cb(null); }; } catch (e) { cb(null); } }
  try {
    gl = get0.call(cv, 'webgl2', ATT); if (!gl) return; par = gl.getExtension('KHR_parallel_shader_compile'); hook();
    window.__gls = function () { return { all: used, late: late, own: own, wait: Q.length + fly.length, done: done }; };
    if (cap) return;
    var K = 'gl-' + (window.__glv || '1');
    db(function (d) { try { if (d) { var q = d.transaction('f').objectStore('f').get(K); q.onsuccess = function () { if (q.result) { fill(q.result); pump(); } }; } } catch (e) {}
      // لو الجهاز ده ليه برامج مختلفة عن اللي معانا، بنحفظها علشان المرة الجاية
      setTimeout(function () { try { if (d && extra.length > 4) d.transaction('f', 'readwrite').objectStore('f').put(pack(extra), K); } catch (e) {} }, 150000); });
    if (window.DecompressionStream) fetch('gl.txt').then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).json(); }).then(function (o) { fill(o); pump(); }).catch(function () {});
  } catch (e) { console.warn('gl', e); }
})();
/* دراع التحكم من أول شاشة: أي زرار فيه = يلا بينا */
(function () {
  var was = {}, go = document.getElementById('go');
  function tick() {
    if (window.__go) return; var L = []; try { L = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) {}
    for (var i = 0; i < L.length; i++) { var g = L[i]; if (!g) continue; var d = false; for (var b = 0; b < g.buttons.length && b < 17; b++) if (g.buttons[b].pressed) d = true;
      if (!d) was[i] = 1; else if (was[i] && go && !go.hidden) { was[i] = 0; go.click(); setTimeout(hint, 700); return; } }
    setTimeout(tick, 60);
  }
  // المتصفح مش بيشغّل الصوت من زرار الدراع، محتاج لمسة أو زرار كيبورد مرة واحدة
  function hint() {
    if (navigator.userActivation && navigator.userActivation.hasBeenActive) return;
    var n = document.createElement('div'), ar = /^ar/i.test(navigator.language || 'ar'); n.textContent = ar ? 'الصوت: دوس مرة على الشاشة أو أي زرار في الكيبورد' : 'Sound: click the screen or press any key once'; n.setAttribute('role', 'status');
    n.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:8;background:#05112ae0;color:#fff;font:700 16px/1.5 Cairo,Tahoma,sans-serif;padding:8px 18px;border-radius:10px;pointer-events:none'; document.body.append(n);
    var off = function () { n.remove(); removeEventListener('pointerdown', off, true); removeEventListener('keydown', off, true); }; addEventListener('pointerdown', off, true); addEventListener('keydown', off, true); setTimeout(off, 9000);
  }
  tick();
})();
