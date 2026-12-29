// دراع البلايستيشن وأي دراع بترتيب قياسي: 0 X، 1 دايرة، 2 مربع، 3 مثلث، 4 L1، 5 R1، 6 L2، 7 R2، 9 Options، 12-15 الأسهم
// في الماتش بيلعب، وبرّه الماتش بيتحكم في كل الشاشات: تنقل، نزول القوايم، أشرطة القيم، التبويبات، ولفّ اللاعب
const COL = ['#c8102e', '#ffffff', '#111318', '#0b3d91', '#1e88e5', '#7ec8f2', '#0a7a3c', '#7ddc5a', '#ffd21f', '#ff7a1a', '#7a1f2b', '#6a2fb5', '#f48fb1', '#9aa0a8'];
export function setupPad(X) {
  let was = [], idx = -1, rx = 0, rep = 0, dir = '', focus = null, last = null, top0 = '', used = false; const $ = i => document.getElementById(i), dead = v => Math.abs(v) < .18 ? 0 : v, get = () => { try { return navigator.getGamepads?.() || []; } catch { return []; } };
  const turned = () => $('stage').classList.contains('turned');
  // الشاشة اللي قدام دلوقتي
  const layer = () => !$('ask').classList.contains('off') ? $('ask') : $('oops').classList.contains('on') ? $('oops') : $('stage').classList.contains('arr') ? $('arb') : [...document.querySelectorAll('.scr:not(.off)')].pop() || null;
  // المستطيل باتجاه اللعبة حتى لو الشاشة ملفوفة
  const rect = b => { const r = b.getBoundingClientRect(); return turned() ? { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width } : { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const items = L => L ? [...L.querySelectorAll('button, input, textarea')].filter(b => !b.disabled && !b.hidden && b.type !== 'file' && !b.closest('[hidden]') && b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden') : [];
  const boxOf = b => b.closest('.box'), seen = b => { const o = boxOf(b); if (!o) return true; const r = rect(b), q = rect(o), y = r.y + r.h / 2; return y > q.y - 2 && y < q.y + q.h + 2; };
  function mark(b) { if (focus !== b) focus?.classList.remove('pf'); focus = b; if (!b) return; b.classList.add('pf'); boxOf(b)?._see?.(b); const r = rect(b); last = [r.x + r.w / 2, r.y + r.h / 2]; }
  // لو القايمة اترسمت من جديد، نمسك أقرب زرار لنفس المكان
  function keep(L, I) { if (focus && focus.isConnected && I.includes(focus)) return true; focus = null; if (!I.length) return false; if (last) { let b = null, s = 1e9; for (const q of I) { if (!seen(q)) continue; const r = rect(q), d = Math.hypot(r.x + r.w / 2 - last[0], r.y + r.h / 2 - last[1]); if (d < s) { s = d; b = q; } } if (b && s < 90) { mark(b); return true; } } return false; }
  const start = I => mark(I.find(b => b.classList.contains('big')) || I.find(b => b.classList.contains('sel') && seen(b)) || I.find(b => !b.matches('[data-back],.nb')) || I[0]);
  function move(dx, dy) {
    const L = layer(), I = items(L); if (!I.length) return; if (!keep(L, I)) return start(I);
    if (focus.type === 'range' && dx) { const f = focus, a = +f.min || 0, b = +f.max || 100, st = +f.step || 1, s = Math.max(st, (b - a) / 24), rtl = getComputedStyle(f).direction === 'rtl'; f.value = +f.value + dx * (rtl ? -1 : 1) * s; f._v = +f.value; f.dispatchEvent(new Event('input', { bubbles: true })); f.dispatchEvent(new Event('change', { bubbles: true })); return; }
    const c = rect(focus), x = c.x + c.w / 2, y = c.y + c.h / 2, B = boxOf(focus); let best = null, bs = 1e9; for (const b of I) { if (b === focus || boxOf(b) !== B && !seen(b)) continue; const r = rect(b), ex = r.x + r.w / 2 - x, ey = r.y + r.h / 2 - y, u = ex * dx + ey * dy; let w = Math.abs(ex * dy - ey * dx); if (dy) w = Math.max(0, w - (r.w + c.w) / 2 + 6) + w * .25; else w = Math.max(0, w - (r.h + c.h) / 2 + 6) + w * .5; if (u < 5) continue; const s = u + w * 2.6 + (boxOf(b) !== B && B && dy ? 220 : 0); if (s < bs) { bs = s; best = b; } } if (best) mark(best);
  }
  // الصورة والكتابة محتاجين لمسة حقيقية: التطبيق بيلمس الشاشة مكان الزرار
  const touch = b => { const r = b.getBoundingClientRect(), k = devicePixelRatio || 1; if (window.GamePad?.tap) { X.tapAt = performance.now() + 900; try { GamePad.tap((r.left + r.width / 2) * k, (r.top + r.height / 2) * k); return true; } catch { } } return false; };
  function press() {
    const L = layer(), I = items(L); if (!I.length) return; if (!keep(L, I)) return start(I); const b = focus;
    if (b.type === 'color') { const i = COL.indexOf(b.value.toLowerCase()); b.value = COL[(i + 1) % COL.length]; b.dispatchEvent(new Event('input', { bubbles: true })); b.dispatchEvent(new Event('change', { bubbles: true })); return; }
    if (b.type === 'range') return; if (b.id === 'eph' || b.id === 'pag' || b.type === 'text' || b.tagName === 'TEXTAREA') { if (!touch(b)) b.id === 'eph' || b.id === 'pag' ? b.click() : b.focus(); return; }
    if (b._tap) return b._tap(); b.click();
  }
  const back = () => { if (!$('ask').classList.contains('off')) return $('askx').click(); if ($('stage').classList.contains('arr')) return $('ar1').click(); window.gameBack?.(); };
  // L1 و R1: التبويب أو العنصر اللي بعده
  function tabs(d) { const L = layer(); if (!L) return; const T = { menu: ['tn', 'tc', 'tl', 'tm'].map($), tac: [...$('tabs').children], editor: [...$('edl').children], pick: [...$('pkt').children] }[L.id]; if (!T?.length) return; const i = T.findIndex(b => b.classList.contains('sel')), n = T[(Math.max(0, i) + d + T.length) % T.length], id = L.id; n.click(); const N = { menu: T, tac: [...$('tabs').children], editor: [...$('edl').children], pick: [...$('pkt').children] }[id].find(b => b.classList.contains('sel')); if (N) boxOf(N)?._see?.(N); if (id === 'menu') { focus?.classList.remove('pf'); focus = null; last = null; start(items(L).filter(b => boxOf(b))); } }
  const use = v => { if (used === v) return; used = v; X.on(v); if (!v) { focus?.classList.remove('pf'); focus = null; } };
  addEventListener('gamepadconnected', e => { idx = e.gamepad.index; }); addEventListener('gamepaddisconnected', e => { idx = -1; pad2on = false; AX.delete(e.gamepad?.index); use(false); X.inp.x = X.inp.z = 0; X.inp.sprint = false; }); addEventListener('pointerdown', e => { if (e.isTrusted && !(performance.now() < (X.tapAt || 0))) use(false); }, true);
  // دراعين على نفس الجهاز: الأول للاعب الأول، والتاني للاعب التاني
  const was2 = new Map(); let pad2on = false;
  // دراع مش قياسي (DirectInput وأشباهه): نشوف بأنفسنا أي محورين هما العصاية
  const AX = new Map();
  const axPair = g => {
    const A = g.axes || [], m0 = Math.max(Math.abs(A[0] || 0), Math.abs(A[1] || 0)), m1 = Math.max(Math.abs(A[2] || 0), Math.abs(A[3] || 0));
    let st = AX.get(g.index); if (!st) AX.set(g.index, st = { p: g.mapping === 'standard' ? 0 : -1 });
    if (g.mapping !== 'standard') { if (m1 > .55 && m0 < .25) st.p = 1; else if (m0 > .55 && m1 < .25) st.p = 0; }
    return st.p === 1 ? 2 : 0;
  };
  const readPad = g => { const B = g.buttons.map(b => b.pressed || b.value > .5), p = axPair(g); let x = dead(g.axes[p] || 0), z = dead(g.axes[p + 1] || 0); if (B[14]) x = -1; if (B[15]) x = 1; if (B[12]) z = -1; if (B[13]) z = 1; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } return { B, x, z, p }; };
  return dt => {
    const L = get(), pads = L.filter(q => q && q.connected).sort((a, b) => a.index - b.index);
    // لو اللاعبين وزّعوا الأجهزة قبل الماتش، كل دراع يلعب بصاحبه
    // دراع حقيقي: ندوّر عليه بالرقم، وبعدها بالمعرّف، وبعدها بالترتيب - عشان لو الأرقام اتغيّرت مايقفلش حد
    const dev = X.dev ? X.dev() : null;
    const byDev = d => {
      if (!d || d.t !== 'pad') return null;
      const byIdx = pads.find(z => z.index === d.i) || null;
      if (byIdx && (!d.id || byIdx.id === d.id)) return byIdx;          // نفس الرقم ونفس الجهاز
      const byId = d.id ? pads.find(z => z.id === d.id) || null : null;  // الرقم اتغيّر، نمسك بالمعرّف
      return byId || byIdx;
    };
    const fall = n => d => d && d.t === 'pad' ? (byDev(d) || pads[n] || null) : null;
    let g2 = dev && dev.p2 ? fall(1)(dev.p2) : pads[1];
    // لو اللاعب التاني متسجل كيبورد/لمس بس فيه دراع تاني موصّل، أول ما يدوس ياخده
    const p1p = dev && dev.p1 ? byDev(dev.p1) : (pads[0] || null);
    if (g2 && p1p && g2.index === p1p.index) g2 = pads.find(z => z.index !== p1p.index) || null;   // لو الاتنين اتحسبوا نفس الدراع، خد التاني للاعب التاني
    if (!g2) { const spare = pads.find(z => !p1p || z.index !== p1p.index); if (spare) g2 = spare; }
    // أول دراع تاني يتلمس هو بتاع اللاعب التاني، حتى لو التسجيل في الشاشة كان غلط
    if (X.live() && X.duo && X.duo() && pads.length > 1) {
      for (const z of pads) { if (p1p && z.index === p1p.index) continue; if (g2 && z.index === g2.index && pad2on) break; const r = readPad(z); if (r.x || r.z || r.B.some(Boolean)) { g2 = z; break; } }
    }
    // الدراع التاني ما ياخدش اللاعب التاني غير لما يدوس فعلاً: دراع موصّل وساكت ما يقفلش الكيبورد ولا اللمس
    if (!X.live()) pad2on = false;
    if (g2 && X.inp2 && X.live() && X.duo && X.duo()) {
      const r2 = readPad(g2), w2 = was2.get(g2.index) || [], h2 = i => r2.B[i] && !w2[i], u2 = i => !r2.B[i] && w2[i];
      if (r2.x || r2.z || r2.B.some(Boolean)) { pad2on = true; use(true); X.padSeen = true; }
      if (pad2on) {
        X.inp2.x = r2.x; X.inp2.z = r2.z; X.inp2.sprint = !!(r2.B[7] || r2.B[5]);
        if (h2(0)) X.press2('pass'); if (u2(0)) X.lift2('pass'); if (h2(1)) X.press2('pass'); if (u2(1)) X.lift2('pass', .5);
        if (h2(2)) X.press2('shoot'); if (u2(2)) X.lift2('shoot'); if (h2(3)) X.press2('thru'); if (u2(3)) X.lift2('thru');
        if (h2(6)) X.skill2('');
      }
      was2.set(g2.index, r2.B);
    }
    let g = pads[0] || null;
    if (pads[1] && X.pick2 && X.pick2()) { g = pads[1]; use(true); }
    if (X.live() && dev && dev.p1) g = fall(0)(dev.p1);   // اللاعب الأول: الدراع اللي اختاره، أو مفيش لو اختار كيبورد/لمس   // اللاعب التاني بيختار فريقه بدراعه
    if (!g) return; if (g.index !== idx) was = g.buttons.map(b => b.pressed || b.value > .5); idx = g.index; const R1 = readPad(g), B = R1.B, hit = i => B[i] && !was[i], up = i => !B[i] && was[i]; let x = R1.x, z = R1.z;
    const a = dead(g.axes[2] || 0), b = dead(g.axes[3] || 0); if (x || z || a || b || B.some(Boolean)) { use(true); X.padSeen = true; }
    if (X.live()) {
      if (focus) { focus.classList.remove('pf'); focus = null; } top0 = ''; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } if (l || X.padMove) { X.inp.x = x; X.inp.z = z; X.padMove = l > 0; } if (B[7] || B[5] || was[7] || was[5]) X.inp.sprint = !!(B[7] || B[5]);
      if (hit(0)) X.press('pass'); if (up(0)) X.lift('pass'); if (hit(1)) X.press('pass'); if (up(1)) X.lift('pass', .5); if (hit(3)) X.press('thru'); if (up(3)) X.lift('thru'); if (hit(2)) X.press('shoot'); if (up(2)) X.lift('shoot'); if (hit(4)) X.swap(); if (hit(6)) X.skill('');
      const m = Math.hypot(a, b); if (m > .75 && !rx) { rx = 1; X.skill(Math.abs(a) > Math.abs(b) ? a > 0 ? 'nut' : 'elas' : b > 0 ? 'spin' : 'rain'); } if (m < .3) rx = 0; if (hit(9)) X.pause();
    } else if (used && !(X.ass && X.ass())) {
      const T = layer(), k = T ? T.id : ''; if (k !== top0) { top0 = k; focus?.classList.remove('pf'); focus = null; last = null; const I = items(T); if (I.length) start(I);
        // الشاشة ساعات بتبني أزرارها بعد لحظة: لو اللي اتمسك زرار رجوع والزرار الأساسي ظهر بعده، نمسك الأساسي
        setTimeout(() => { const L2 = layer(); if (!L2 || L2.id !== k) return; const I2 = items(L2), big = I2.find(b => b.classList.contains('big')); if (big && (!focus || !focus.isConnected || !I2.includes(focus) || focus.matches('[data-back],.nb'))) mark(big); }, 80); }
      const d = Math.hypot(x, z) > .5 ? Math.abs(x) > Math.abs(z) ? x > 0 ? 'r' : 'l' : z > 0 ? 'd' : 'u' : ''; if (d !== dir) { dir = d; rep = 0; } else if (d) rep -= dt; if (d && rep <= 0) { rep = rep === 0 ? .34 : .11; move(d === 'r' ? 1 : d === 'l' ? -1 : 0, d === 'd' ? 1 : d === 'u' ? -1 : 0); }
      if ((a || b) && focus?._move) focus._move(a * .75 * dt, b * .9 * dt); else if (b && T) { const o = focus && boxOf(focus) || T.querySelector('.box'); o?._by?.(-b * 620 * dt); } if (a && k === 'editor') X.S.spin += a * 3.4 * dt;
      if (hit(0)) { if (!X.skip()) press(); } if (hit(9)) { if (!X.skip()) (T?.querySelector('.big:not([disabled])') || focus)?.click(); } if (hit(1)) { if (!X.skip()) back(); } if (hit(4) || hit(6)) tabs(-1); if (hit(5) || hit(7)) tabs(1);
    }
    was = B;
  };
}
