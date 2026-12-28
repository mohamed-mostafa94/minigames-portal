// Production Google sign-in for the web castle (29 Dec 2026, Mohamed: "ظبط الاون لاين").
// Same three calls game.js uses from test-google.js (available / signIn / signOut / remove), but:
//   the token comes from Google Identity Services with the Web OAuth client,
//   it goes to the production Online worker's /auth/google,
//   and the player it returns ({id, secret, name}) is stored where test-live-online.js reads it,
//   so the roster, castle publishing and friend play use the same Google identity.
// The test identity module (test-google.js) is untouched and still used for the test profile.
const API = 'https://saladin-online.mmaa20020000.workers.dev';
const CLIENT_ID = '906578015572-i0pg3nt6vr5tnm2p2l9q7ncrhbeqam7i';
const PROFILE = 'saladin-test-published-profile-v1';   // the key test-live-online.js reads
const SESSION = 'saladin-google-session-v1';

let loading = null;
function gis() {
  if (window.google && window.google.accounts && window.google.accounts.id) return Promise.resolve(window.google);
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
    s.onload = () => (window.google && window.google.accounts ? resolve(window.google) : reject(Error('google-unavailable')));
    s.onerror = () => reject(Error('google-offline'));
    document.head.appendChild(s);
    setTimeout(() => reject(Error('google-timeout')), 20000);
  });
  return loading;
}

function credentialFromButton() {
  return new Promise(async (resolve, reject) => {
    let g;
    try { g = await gis(); } catch (e) { reject(e); return; }
    const wrap = document.createElement('div');
    wrap.id = 'saladin-google-picker';
    wrap.setAttribute('role', 'dialog');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:#0b0806cc;padding:16px';
    const card = document.createElement('div');
    card.style.cssText = 'background:#1c1610;border:1px solid #4d3b24;border-radius:14px;padding:18px 16px;max-width:340px;width:100%;text-align:center;box-shadow:0 18px 50px #000a';
    const title = document.createElement('p');
    title.textContent = /^ar/i.test(navigator.language || 'ar') ? 'سجّل دخولك بحساب جوجل' : 'Sign in with your Google account';
    title.style.cssText = 'margin:0 0 12px;color:#fff0ce;font:700 15px/1.4 system-ui,sans-serif';
    const slot = document.createElement('div');
    slot.style.cssText = 'display:flex;justify-content:center;min-height:44px';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = /^ar/i.test(navigator.language || 'ar') ? 'إلغاء' : 'Cancel';
    cancel.style.cssText = 'margin-top:12px;background:none;border:0;color:#c8b393;font:600 13px/1.4 system-ui,sans-serif;padding:8px;cursor:pointer';
    card.append(title, slot, cancel); wrap.append(card); document.body.append(wrap);
    let done = false;
    const finish = (fn, v) => { if (done) return; done = true; try { wrap.remove(); } catch (e) {} fn(v); };
    const timer = setTimeout(() => finish(reject, Error('cancelled')), 180000);
    cancel.onclick = () => { clearTimeout(timer); finish(reject, Error('cancelled')); };
    wrap.addEventListener('click', e => { if (e.target === wrap) { clearTimeout(timer); finish(reject, Error('cancelled')); } });
    try {
      g.accounts.id.initialize({ client_id: CLIENT_ID, ux_mode: 'popup', callback: r => { clearTimeout(timer); r && r.credential ? finish(resolve, r.credential) : finish(reject, Error('cancelled')); } });
      g.accounts.id.renderButton(slot, { theme: 'filled_black', size: 'large', text: 'signin_with', shape: 'pill', logo_alignment: 'left' });
    } catch (e) { clearTimeout(timer); finish(reject, e); }
  });
}

export function makeTestGoogle({ storage = localStorage } = {}) {
  const read = () => { try { const p = JSON.parse(storage.getItem(PROFILE) || 'null'); return p && p.id && p.secret && p.name ? p : null; } catch (e) { return null; } };
  const keep = p => { try { storage.setItem(PROFILE, JSON.stringify(p)); } catch (e) {} };
  const forget = () => { try { storage.removeItem(PROFILE); storage.removeItem(SESSION); } catch (e) {} };
  const post = async (path, body) => {
    const r = await fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store', credentials: 'omit' });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const err = Error((j && j.error) || ('HTTP ' + r.status)); err.httpStatus = r.status; throw err; }
    return j || {};
  };
  return {
    available: () => true,
    liveAuth: () => { const p = read(); return p ? { id: p.id, secret: p.secret } : null; },
    profile: () => { const p = read(); return p ? { id: p.id, name: p.name } : null; },
    pending: () => false,
    async signIn(name) {
      const idToken = await credentialFromButton();
      const want = (name || '').trim().slice(0, 24);
      const r = await post('/auth/google', want ? { idToken, leader: 'saladin', style: 'ay', name: want } : { idToken, leader: 'saladin', style: 'ay' });
      if (!r || !r.id || !r.secret) throw Error('sign-in refused');
      const p = { id: r.id, secret: r.secret, name: r.name || want || 'Commander' };
      keep(p);
      try { storage.setItem(SESSION, JSON.stringify({ id: p.id, name: p.name, at: Date.now() })); } catch (e) {}
      return { id: p.id, name: p.name };
    },
    signOut() { forget(); },
    remove() { forget(); }
  };
}
