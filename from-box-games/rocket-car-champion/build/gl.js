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
/* تعريفات الدراعات جوه الصفحة نفسها، من غير أي برنامج: المتصفح اللي ما بيعرفش ترتيب الزراير بنرتبهاله، واللي مش شايف الدراع خالص بنقراه مباشرة من الـ HID */
(function () {
  var nav = navigator; if (!nav.getGamepads) return;
  try { if ('gamepadInputEmulation' in nav) nav.gamepadInputEmulation = 'gamepad'; } catch (e) {}
  var real = nav.getGamepads.bind(nav), plan = {}, V = [], ua = nav.userAgent, linux = /Linux/.test(ua) && !/Android/.test(ua);
  function maker(p) { var m = /vendor: ?([0-9a-f]{4})/i.exec(p.id) || /^([0-9a-f]{1,4})-[0-9a-f]{1,4}-/i.exec(p.id); return m ? ('000' + m[1]).slice(-4).toLowerCase() : ''; }
  function key(v) { v = +v || 0; return { pressed: v > 0.5, touched: v > 0.05, value: v }; }
  function hat(k) { return [+(k === 7 || k <= 1), +(k >= 3 && k <= 5), +(k >= 5 && k <= 7), +(k >= 1 && k <= 3)]; }      // فوق، تحت، شمال، يمين
  function fix(p) {
    if (!p || p.mapping === 'standard') return p;
    var who = maker(p), sony = who === '054c' && !linux, usb = who === '0810'; if (!sony && !usb) return p;
    var b = p.buttons.map(function (q) { return typeof q === 'number' ? q : q.value; }), a = p.axes, B = function (i) { return b[i] || 0; }, A = function (i) { return a[i] || 0; }, d = [0, 0, 0, 0], N, X;
    if (a.length > 9) { if (a[9] <= 1.01) d = hat(Math.round((a[9] + 1) * 3.5)); } else if (b.length >= 16) d = b.slice(b.length - 4);
    if (sony) {
      if (!plan[p.index]) { if (A(3) < -0.9 && A(5) > -0.5) plan[p.index] = 'win'; else if (A(5) < -0.9 && A(3) > -0.5) plan[p.index] = 'mac'; }
      var k = plan[p.index], mac = (k || (/Mac/.test(ua) ? 'mac' : 'win')) === 'mac', l2 = k ? (A(mac ? 4 : 3) + 1) / 2 : 0, r2 = k ? (A(mac ? 5 : 4) + 1) / 2 : 0;
      N = [B(1), B(2), B(0), B(3), B(4), B(5), Math.max(l2, B(6)), Math.max(r2, B(7)), B(8), B(9), B(10), B(11)].concat(d, [B(12)]); X = [A(0), A(1), A(2), A(mac ? 3 : 5)];
    } else { N = [B(2), B(1), B(3), B(0), B(6), B(7), B(4), B(5), B(8), B(9), B(10), B(11)].concat(d, [0]); X = [A(0), A(1), a.length > 5 ? A(5) : A(3), A(2)]; }
    return { id: p.id, index: p.index, connected: p.connected, timestamp: p.timestamp, mapping: 'standard', axes: X, buttons: N.map(key), vibrationActuator: p.vibrationActuator };
  }
  nav.getGamepads = function () { var L = Array.prototype.map.call(real(), fix); V.forEach(function (v) { if (!v.connected) return; while (L.length <= v.index) L.push(null); L[v.index] = v; }); return L; };
  window.__padid = function (i) { try { var p = nav.getGamepads()[i]; return p ? p.id : ''; } catch (e) { return ''; } };
  function wrap(e) { if (e.gamepad && e.gamepad.mapping !== 'standard') try { var g = fix(e.gamepad); Object.defineProperty(e, 'gamepad', { value: g }); } catch (x) {} }
  addEventListener('gamepadconnected', wrap, true); addEventListener('gamepaddisconnected', function (e) { if (e.gamepad) delete plan[e.gamepad.index]; }, true);
  /* القراءة المباشرة */
  if (!nav.hid || (document.featurePolicy && !document.featurePolicy.allowsFeature('hid'))) return; window.__hidok = 1;
  var F = [{ vendorId: 0x054c }, { usagePage: 1, usage: 5 }, { usagePage: 1, usage: 4 }];
  function fire(n, v) { var e = new Event(n); e.gamepad = v; dispatchEvent(e); }
  function st(x) { var v = (x - 127.5) / 127.5; return Math.abs(v) < 0.04 ? 0 : v; }
  function sony(v, d, o, t, bt) { // o العصيان، bt الزراير، t الزنادين
    var g = function (i) { return d.getUint8(i); }, b0 = g(bt), b1 = g(bt + 1), b2 = g(bt + 2), h = hat(b0 & 15); if ((b0 & 15) > 7) h = [0, 0, 0, 0];
    v.axes = [st(g(o)), st(g(o + 1)), st(g(o + 2)), st(g(o + 3))];
    v.buttons = [b0 >> 5 & 1, b0 >> 6 & 1, b0 >> 4 & 1, b0 >> 7 & 1, b1 & 1, b1 >> 1 & 1, g(t) / 255, g(t + 1) / 255, b1 >> 4 & 1, b1 >> 5 & 1, b1 >> 6 & 1, b1 >> 7 & 1].concat(h, [b2 & 1]).map(key);
  }
  function layout(dev) { // أي دراع تاني: بنقرا وصفه هو لنفسه
    var R = {}; (function walk(L) { L.forEach(function (c) {
      (c.inputReports || []).forEach(function (r) { var bit = 0, f = R[r.reportId] || (R[r.reportId] = []); r.items.forEach(function (it) { for (var i = 0; i < it.reportCount; i++) { var u = it.isRange ? it.usageMinimum + i : (it.usages || [])[Math.min(i, (it.usages || []).length - 1)]; if (!it.isConstant && u !== undefined) f.push({ u: u >>> 0, bit: bit, n: it.reportSize, lo: it.logicalMinimum, hi: it.logicalMaximum }); bit += it.reportSize; } }); });
      walk(c.children || []); }); })(dev.collections); return R;
  }
  function bits(d, o, n) { var v = 0; for (var i = 0; i < n; i++) { var k = o + i; if (k >> 3 < d.byteLength && d.getUint8(k >> 3) >> (k & 7) & 1) v += Math.pow(2, i); } return v; }
  function generic(v, d, f, ms) {
    var ax = v.ax, B = v.b; f.forEach(function (q) { var x = bits(d, q.bit, q.n), pg = q.u >>> 16, us = q.u & 65535; if (q.lo < 0 && x >= Math.pow(2, q.n - 1)) x -= Math.pow(2, q.n);
      if (pg === 9) B[us] = x; else if (pg === 1 && us === 57) v.h = x < q.lo || x > q.hi ? [0, 0, 0, 0] : hat(x - q.lo); else if (pg === 1 && us >= 48 && us <= 54 || pg === 2 && (us === 196 || us === 197)) ax[us] = (x - q.lo) / ((q.hi > q.lo ? q.hi : Math.pow(2, q.n) - 1) - q.lo) * 2 - 1; });
    var c = function (i) { return B[i] || 0; }, s = function (i) { var z = ax[i] || 0; return Math.abs(z) < 0.05 ? 0 : z; }, tr = function (i) { return ax[i] === undefined ? 0 : (ax[i] + 1) / 2; };
    v.axes = [s(48), s(49), s(50), s(53)];
    v.buttons = (ms ? [c(1), c(2), c(4), c(5), c(7), c(8), tr(197), tr(196), c(11), c(12), c(14), c(15)] : [c(2), c(3), c(1), c(4), c(5), c(6), c(7), c(8), c(9), c(10), c(11), c(12)]).concat(v.h, [c(13)]).map(key);
  }
  async function add(dev) {
    if (V.some(function (v) { return v.dev === dev && v.connected; })) return; if (!dev.opened) await dev.open();
    var u = V.filter(function (v) { return !v.connected; })[0], v = { dev: dev, id: (dev.productName || 'Controller') + ' (Direct Vendor: ' + ('000' + dev.vendorId.toString(16)).slice(-4) + ')', index: u ? u.index : 4 + V.length, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array(17).fill(0).map(key), ax: {}, b: {}, h: [0, 0, 0, 0] }; if (u) V.splice(V.indexOf(u), 1); V.push(v);
    var S = dev.vendorId === 0x054c, five = S && [0x0ce6, 0x0df2].indexOf(dev.productId) >= 0, L = S ? null : layout(dev);
    dev.addEventListener('inputreport', function (e) { var d = e.data, r = e.reportId, n = d.byteLength; v.timestamp = performance.now();
      try {
        if (!S) { if (L[r]) generic(v, d, L[r], dev.vendorId === 0x045e); }
        else if (r === 0x31) sony(v, d, 1, 5, 8); else if (r === 0x11) sony(v, d, 2, 9, 6);
        else if (r === 1) { if (five && n > 20) sony(v, d, 0, 4, 7); else sony(v, d, 0, 7, 4); }
      } catch (x) {} });
    fire('gamepadconnected', v);
  }
  window.__hid = function () { nav.hid.requestDevice({ filters: F }).then(function (L) { return Promise.all(L.map(add)); }).catch(function (e) { console.warn('hid', e); }); };
  nav.hid.addEventListener('disconnect', function (e) { V.forEach(function (v) { if (v.dev === e.device && v.connected) { v.connected = false; fire('gamepaddisconnected', v); } }); });
  // دراع اتسمحله قبل كده والمتصفح مش شايفه بالطريقة العادية: بيشتغل لوحده
  setTimeout(function () { nav.hid.getDevices().then(function (L) { var n = Array.prototype.filter.call(real(), Boolean).length; if (!n) L.forEach(function (d) { add(d).catch(function () {}); }); }).catch(function () {}); }, 4000);
})();
/* الإكس بوكس: المتصفح بيبدأ والدراع مؤشر ماوس، فبنقول للاعب يسلّمه للعبة */
(function () {
  if (!/Xbox/i.test(navigator.userAgent)) return; var n = document.createElement('div'), ar = /^ar/i.test(navigator.language || 'ar');
  n.textContent = ar ? 'امسك زرار القايمة ☰ ثانيتين علشان الدراع يشتغل في اللعبة' : 'Hold the Menu button ☰ for 2 seconds to use the controller in the game'; n.setAttribute('role', 'status');
  n.style.cssText = 'position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:12;background:#05112aee;color:#ffcc5c;font:900 22px/1.6 Cairo,Tahoma,sans-serif;padding:10px 26px;border-radius:12px;pointer-events:none'; document.body.append(n);
  (function t() { var L = navigator.getGamepads ? navigator.getGamepads() : [], on = Array.prototype.some.call(L, function (g) { return g && g.buttons.some(function (b) { return b.pressed; }); }); if (on) n.remove(); else setTimeout(t, 150); })();
})();
