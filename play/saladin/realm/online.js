// The light online: the player's castle is kept on the game's server; others attack it against the computer,
// and wins move trophies. Server: a Cloudflare Worker (see /online in the source). Nothing here is live play.
export const API = 'https://saladin-online.mmaa20020000.workers.dev';
// the Web OAuth client ID from Google Cloud (APIs & Services → Credentials); the server must list it in GOOGLE_CLIENT_IDS
export const DELETION_PAGE = API + '/account-deletion';
export const GOOGLE_WEB_CLIENT_ID = '906578015572-i0pg3nt6vr5tnm2p2l9q7ncrhbeqam7i';
const KEY = 'saladin-online-1';

export function profile() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
function keep(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage off */ } }
// A profile the server no longer knows is worse than none: forgetting it lets register() make a real account.
export function resetProfile() { try { localStorage.removeItem(KEY); } catch (e) { /* storage off */ } }

async function call(path, body) {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    try {
        const r = await fetch(API + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal } : { signal: ctl.signal });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) { const e = new Error(j.error || ('HTTP ' + r.status)); e.httpStatus = r.status; throw e; }
        return j;
    } finally { clearTimeout(t); }
}

export async function register(name, leader, style) {
    const old = profile(); if (old && old.id) { keep({ ...old, name }); return old; }
    const r = await call('/register', { name, leader, style });
    const p = { id: r.id, secret: r.secret, name };
    keep(p); return p;
}
export function rename(name) { const p = profile(); if (p) keep({ ...p, name }); }

// the castle is the saved game itself: buildings, people, stores; its power is a rough count of its strength
export function powerOf(save) {
    let n = 0;
    for (const b of save.buildings || []) if (b[0] === 0) n += /wall|tower|gate/.test(b[1]) ? 3 : b[1] === 'keep' ? 20 : 2;
    for (const p of save.people || []) if (p[0] === 0 && p[1] === 'soldier') n += 5;
    return n;
}
// Guard indices refer to the corresponding snapshot's people array, never to a runtime model ID.
export function castleGuardRows(save,troops,cap){
    const people=save?.people,idx=save?.civilGuards,out=new Set(),modern=new Set((Array.isArray(save?.castleGuardRoofs)?save.castleGuardRoofs:[]).filter(Array.isArray).map(r=>r[0]));
    if(!Array.isArray(people)||!Array.isArray(idx))return out;
    for(let n=0;n<idx.length&&n<people.length*2&&out.size<cap;n++){
        const i=idx[n],r=Number.isInteger(i)&&i>=0?people[i]:null,t=r&&Object.hasOwn(troops,r[2])?troops[r[2]]:null;
        if(r?.[0]===0&&r[1]==='soldier'&&t&&!t.siege&&(!t.mounted||modern.has(i)&&!t.breach))out.add(i);
    }
    return out;
}
export function raidArmy(save,guards,troops){
    const aboard=new Set((Array.isArray(save?.ferryTrips)?save.ferryTrips:[]).flatMap(r=>Array.isArray(r?.[2])?r[2]:[]));
    return Array.isArray(save?.people)?save.people.flatMap((p,i)=>p?.[0]===0&&p[1]==='soldier'&&Object.hasOwn(troops,p[2])&&!guards.has(i)&&!aboard.has(i)?[p[2]]:[]):[];
}
export function castleSnapshot(save){
    const rows=[],guards=[],idx=new Set(Array.isArray(save.civilGuards)?save.civilGuards:[]);
    for(const [i,q] of (save.people||[]).entries())if(q?.[0]===0&&q[1]!=='peasant'){
        if(q[1]==='soldier'&&idx.has(i)&&guards.length<110)guards.push(rows.length);
        rows.push(q);
    }
    return {v:save.v,n:save.n,map:save.map,lv:save.lv,side:save.sides?.[0],
        buildings:(save.buildings||[]).filter(b=>b?.[0]===0),people:rows,felled:save.felled||[],
        ...(guards.length?{civilGuards:guards}:{})};
}
export async function upload(save, leader, style) {
    const p = profile(); if (!p) throw new Error('no profile');
    // only his own side goes up: the computer's castle in his save is not his
    const mine=castleSnapshot(save);
    return call('/castle', { id: p.id, secret: p.secret, name: p.name, leader, style, map: save.map || 'green', power: powerOf(save), data: JSON.stringify(mine) });
}
export const opponents = () => { const p = profile(); return call('/opponents?n=6&id=' + encodeURIComponent(p ? p.id : '')); };
export const castle = (id) => call('/castle/' + encodeURIComponent(id));
export const top = () => call('/top');
export const me = () => { const p = profile(); return p ? call('/me?id=' + encodeURIComponent(p.id)) : Promise.resolve(null); };
export async function result(defender, won) { const p = profile(); if (!p) return null; return call('/result', { id: p.id, secret: p.secret, defender, won }); }

// ---- Sign in with Google: the phone's own account picker in the app, Google's button on the web
export const googleReady = () => !!GOOGLE_WEB_CLIENT_ID;
function googleToken() {
    return new Promise((resolve, reject) => {
        if (window.AndroidAuth && window.AndroidAuth.available && window.AndroidAuth.available()) {
            window.onGoogleIdToken = (t) => (t ? resolve(t) : reject(new Error('cancelled')));
            window.AndroidAuth.signIn(GOOGLE_WEB_CLIENT_ID);
            return;
        }
        const go = () => {
            try {
                window.google.accounts.id.initialize({ client_id: GOOGLE_WEB_CLIENT_ID, callback: (r) => (r && r.credential ? resolve(r.credential) : reject(new Error('cancelled'))) });
                window.google.accounts.id.prompt((n) => { if (n.isNotDisplayed && n.isNotDisplayed()) reject(new Error('blocked')); });
            } catch (e) { reject(e); }
        };
        if (window.google && window.google.accounts) return go();
        const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = go; s.onerror = () => reject(new Error('offline'));
        document.head.appendChild(s);
    });
}
// One Tap (google.accounts.id.prompt) often never displays now, which left the dialog on "one moment…" for
// ever. This renders Google's own button instead: the player taps it, picks the account, and the credential
// comes back. It is the documented web flow and it does not depend on One Tap being allowed.
export function googleButton(host) {
    return new Promise((resolve, reject) => {
        if (!host) { reject(new Error('no host')); return; }
        let settled = false;
        const done = (t) => { if (settled) return; settled = true; resolve(t); };
        const fail = (e) => { if (settled) return; settled = true; reject(e); };
        const render = () => {
            try {
                window.google.accounts.id.initialize({ client_id: GOOGLE_WEB_CLIENT_ID, callback: (r) => (r && r.credential ? done(r.credential) : fail(new Error('cancelled'))) });
                window.google.accounts.id.renderButton(host, { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', width: 300 });
            } catch (e) { fail(e); return; }
            // Google draws its button in an iframe of its own. If nothing appears, say so instead of leaving the
            // dialog on "one moment…" for ever: a blocked script or a refused origin shows as a reason now.
            setTimeout(() => { if (!settled && !host.querySelector('iframe')) fail(new Error('google button blocked')); }, 4000);
        };
        if (window.google && window.google.accounts) { render(); return; }
        const s = document.createElement('script');
        s.src = 'https://accounts.google.com/gsi/client';
        s.onload = render;
        s.onerror = () => fail(new Error('offline'));
        document.head.appendChild(s);
    });
}
export async function signInGoogleWith(idToken, leader, style) {
    const r = await call('/auth/google', { idToken, leader, style });
    const p = { id: r.id, secret: r.secret, name: r.name, google: true };
    keep(p); return { ...p, isNew: r.isNew };
}
export async function signInGoogle(leader, style) {
    const idToken = await googleToken();
    const r = await call('/auth/google', { idToken, leader, style });
    const p = { id: r.id, secret: r.secret, name: r.name, google: true };
    keep(p); return { ...p, isNew: r.isNew };
}
export async function setName(name) {
    const p = profile(); if (!p) return;
    const r = await call('/name', { id: p.id, secret: p.secret, name });
    keep({ ...p, name: r.name });
}

export async function deletionCode() {
    const p = profile();
    if (!p || p.google || !p.id || !p.secret) throw Error('Guest account required');
    return call('/account/delete-code', {id:p.id, secret:p.secret, confirm:true});
}
export async function confirmDeletion(code) {
    const p = profile();
    const r = await call('/account/delete-confirm', {code, confirm:true});
    if (r.ok !== true) throw Error('Deletion not confirmed');
    forgetDeleted(p?.id);
}
export function forgetDeleted(id) {
    if (!id || profile()?.id !== id) return;
    try {
        localStorage.removeItem(KEY);
        localStorage.removeItem('saladin-att-seen');
        sessionStorage.removeItem('raid');
        sessionStorage.removeItem('openOnline');
    } catch (_) { /* storage unavailable */ }
    try { window.AndroidNotify?.clearDeletedAccount?.(id); } catch (_) { /* not native */ }
}

export async function recoveryCode() {
    const p = profile();
    if (!p || p.google || !p.id || !p.secret) throw Error('Guest account required');
    return call('/account/recovery-code', {id:p.id, secret:p.secret, confirm:true});
}

// build mode / ready for battles (b65 server; an older server answers 404 and the game says so)
export async function setReady(on) {
    const p = profile(); if (!p) return null;
    const r = await call('/ready', { id: p.id, secret: p.secret, ready: !!on });
    keep({ ...p, ready: !!r.ready }); return r;
}

// live: "I am here" every half minute (answers attacks in progress and how many are online), and the start of an attack
export async function ping() { const p = profile(); if (!p) return null; return call('/ping', { id: p.id, secret: p.secret }); }
export async function raidStart(defender) { const p = profile(); if (!p) return null; return call('/raid-start', { id: p.id, secret: p.secret, defender }); }

// ---- preset messages (a line number, never free text) and alliances
const auth = () => { const p = profile(); if (!p) throw new Error('no profile'); return { id: p.id, secret: p.secret }; };
export const sendLine = (to, line) => call('/msg', { ...auth(), to, line });
export const sendAllyLine = line => call('/msg', { ...auth(), ally: true, line });
export const inbox = since => call('/inbox', { ...auth(), since });
export const allyCreate = name => call('/ally/create', { ...auth(), name });
export const allyJoin = alliance => call('/ally/join', { ...auth(), alliance });
export const allyLeave = () => call('/ally/leave', { ...auth() });
export const allyList = () => call('/ally/list');
export const allyMe = () => { const p = profile(); return p ? call('/ally/me?id=' + encodeURIComponent(p.id)) : Promise.resolve({ alliance: null }); };
