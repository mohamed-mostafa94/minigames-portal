// أونلاين الموقع: غرف بكود والحضور بين اللاعيبة، بدل خدمة الغرف اللي كانت بتيجي من بره
// كل اتصال WebSocket على غرفة، والسيرفر بيبعت قايمة اللي موجودين وحضور كل واحد فيهم
const LOCAL = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname);
const META = document.querySelector('meta[name="online"]');
export const ONLINE_URL = (META && META.content) || (LOCAL ? 'ws://127.0.0.1:8787' : 'wss://koora-online.mmaa20020000.workers.dev');
const MAXP = 24000; // أكبر حضور بيتبعت (حجم الفريق في الماتش)
let seq = 0;

class Conn {
  constructor(room) {
    this.room = room; this.me = ''; this.map = new Map(); this.cb = null; this.onClose = null;
    this.pres = null; this.ws = null; this.dead = false; this.ready = false; this.wait = []; this.try = 0; this.id = '';
    this.open();
  }
  open() {
    if (this.dead) return;
    let ws; try { ws = new WebSocket(ONLINE_URL + '/ws?room=' + encodeURIComponent(this.room) + (this.id ? '&peer=' + this.id : '')); } catch { this.again(); return; }
    this.ws = ws;
    ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } this.take(m); };
    ws.onopen = () => { this.ready = true; this.try = 0; const q = this.wait; this.wait = []; for (const o of q) this.send(o); if (this.pres) this.send(this.pres); };
    ws.onclose = () => { if (this.dead || this.ws !== ws) return; this.ready = false; this.map.clear(); this.fire([]); this.again(); };
    ws.onerror = () => { };
  }
  // إعادة الاتصال بنفس الهوية: الغرفة بتحتفظ بنفس الـ peer، فاللي كان ضده يفضل زي ما هو
  again() {
    if (this.dead) return;
    if (this.try >= 6) { this.dead = true; try { this.onClose?.(); } catch { } return; }
    const d = Math.min(6000, 400 * Math.pow(2, this.try++));
    setTimeout(() => { if (!this.dead && (!this.ws || this.ws.readyState > 1)) this.open(); }, d);
  }
  send(o) {
    const s = JSON.stringify({ p: o }); if (s.length > MAXP) return;
    const ws = this.ws;
    if (ws && ws.readyState === 1) { try { ws.send(s); } catch { } }
    else if (this.wait.length < 8) this.wait.push(o);
  }
  take(m) {
    const left = [];
    if (m.me) { this.me = m.me; if (!this.id) this.id = m.me; }
    if (m.peers) { const keep = new Set(); for (const p of m.peers) { keep.add(p.peer); this.map.set(p.peer, p.presence || {}); } for (const k of [...this.map.keys()]) if (!keep.has(k)) { this.map.delete(k); left.push(k); } }
    if (m.set) for (const k in m.set) this.map.set(k, m.set[k] || {});
    if (m.left) for (const k of m.left) if (this.map.delete(k)) left.push(k);
    this.fire(left);
  }
  fire(left) { try { this.cb?.({ peers: this.peers(), left }); } catch { } }
  peers() {
    const me = this.me, out = [];
    for (const [peer, presence] of this.map) out.push({ peer, presence, sameTab: peer === me });
    if (me && !this.map.has(me)) out.push({ peer: me, presence: this.pres || {}, sameTab: true });
    return out;
  }
  presence(o) { this.pres = { ...(this.pres || {}), ...(o || {}) }; this.send(this.pres); return Promise.resolve(true); }
  onPeers(cb, onClose) { this.cb = cb; this.onClose = onClose; try { cb({ peers: this.peers(), left: [] }); } catch { } }
  join(name) { return Promise.resolve(new Conn(String(name || ('room' + (++seq))))); }
  leave() { this.dead = true; this.ready = false; this.id = ''; try { this.ws?.close(); } catch { } return Promise.resolve(true); }
}

// نفس الشكل اللي اللعبة بتستناه: peers() و presence() و onPeers() و join()
export function rooms() { return new Conn('__lobby'); }
// علامة للمنيو إن الأونلاين متاح على الموقع (main.js بيشيل زرار الأونلاين لو مفيش مزوّد)
try { window.__kooraOnline = true; } catch { }
