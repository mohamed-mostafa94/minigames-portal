// أزرار الكمبيوتر: الافتراضي، واللي اللاعب غيّره، وبيتحفظ على جهازه
const K = 'koora-keys', jget = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } }, jset = v => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { } };
// أول زرار في كل أمر هو اللي بيتعرض في الإعدادات
export const DEF = { u: ['ArrowUp', 'KeyW'], d: ['ArrowDown', 'KeyS'], l: ['ArrowLeft', 'KeyA'], r: ['ArrowRight', 'KeyD'], run: ['ShiftLeft', 'ShiftRight'], pass: ['KeyX', 'KeyK'], shoot: ['Space', 'KeyL'], thru: ['KeyI', 'KeyE'], s1: ['Digit1'], s2: ['Digit2'], s3: ['Digit3'], s4: ['Digit4'], s5: ['Digit5'], sx: ['KeyC', 'KeyJ'] };
export const ROWS = [['u', 'فوق'], ['d', 'تحت'], ['l', 'شمال'], ['r', 'يمين'], ['run', 'جري'], ['pass', 'تمرير'], ['shoot', 'تسديد'], ['thru', 'بينية'], ['s1', 'مهارة: خطوة'], ['s2', 'مهارة: مراوغة'], ['s3', 'مهارة: لفّة'], ['s4', 'مهارة: جوز'], ['s5', 'مهارة: مطر'], ['sx', 'إلغاء المهارة']];
const SK = { s1: 'step', s2: 'elas', s3: 'spin', s4: 'nut', s5: 'rain', sx: '' }, AC = { pass: 'pass', shoot: 'shoot', thru: 'thru' };
const NAME = { Space: 'مسافة', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', AltRight: 'Alt', Escape: 'Esc', Tab: 'Tab', Enter: 'Enter', Backspace: 'مسح', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Minus: '-', Equal: '=', Comma: '،', Period: '.', Slash: '/' };
export const label = c => NAME[c] || c.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
// الأوامر المحفوظة، وأي قيمة قديمة أو بايظة بترجع للافتراضي
export function get() { const s = jget() || {}, o = {}; for (const k in DEF) { const v = s[k]; o[k] = Array.isArray(v) && v.every(c => typeof c === 'string') ? v : DEF[k].slice(); } return o; }
const fire = () => { try { dispatchEvent(new Event('koora-keys')); } catch { } };
// الزرار الجديد بيشيل من الأمر التاني، عشان مايبقاش زرار واحد بيعمل حاجتين
export function setKey(a, c) { if (!DEF[a] || !c) return; const m = get(); for (const k in m) m[k] = m[k].filter(x => x !== c); m[a] = [c]; jset(m); fire(); }
export function reset() { try { localStorage.removeItem(K); } catch { } fire(); }
export function index() { const m = get(), o = {}; for (const a in m) for (const c of m[a]) o[c] = a === 'run' ? { run: 1 } : AC[a] ? { a: AC[a] } : SK[a] !== undefined ? { skill: SK[a] } : { d: a }; return o; }
export const onKeys = f => addEventListener('koora-keys', f);

// لاعب تاني على نفس الجهاز: أزرار منفصلة ما بتتصادمش مع أزرار اللاعب الأول
export const DEF2 = { u: ['KeyT'], d: ['KeyG'], l: ['KeyF'], r: ['KeyH'], run: ['KeyR'], pass: ['KeyY'], shoot: ['KeyU'], thru: ['KeyO'], s1: ['Digit6'], s2: ['Digit7'], s3: ['Digit8'], s4: ['Digit9'], s5: ['Digit0'], sx: ['KeyN'] };
export function index2() { const o = {}; for (const a in DEF2) for (const c of DEF2[a]) o[c] = a === 'run' ? { run: 1 } : AC[a] ? { a: AC[a] } : SK[a] !== undefined ? { skill: SK[a] } : { d: a }; return o; }
