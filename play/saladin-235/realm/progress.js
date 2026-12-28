import {parseEntryPage} from './first-entry.js';

// Daily missions and medals. Kept on the phone, apart from any one game: three missions a day that
// pay glory into a bank the castle game draws on, and medals that stay for good.
const route=new URLSearchParams(location.search);
const testOrigin=/^https:\/\/(appassets\.androidplatform\.net|(www\.)?boxgames\.online)$/.test(location.origin);
const testOnline=testOrigin&&!route.has('story')&&(route.has('oncastle')||route.get('mode')==='raid');
const KEY = testOnline?'saladin-test-online-progress-1':'saladin-progress-1';
const entryPractice=!!parseEntryPage(location.origin,route,location.hash).practice;
const storySandbox=testOrigin&&(entryPractice||route.has('defense')||['hattin','jerusalem','acre','arsuf','jaffa'].includes(route.get('story')));
const DAILY_POOL = [
    { id: 'qbWin', goal: 1 }, { id: 'raised', goal: 40 }, { id: 'burnt', goal: 3 }, { id: 'built', goal: 8 },
    { id: 'castleWin', goal: 1 }, { id: 'ability', goal: 3 }, { id: 'qbWinMulti', goal: 1 }, { id: 'raised', goal: 80 },
    { id: 'raidWin', goal: 1 }, { id: 'raidWin', goal: 2 }, { id: 'built', goal: 15 }
];
export const MEDALS = [
    { id: 'm_first', ic: '⚔️', test: s => s.qbWin >= 1 },
    { id: 'm_hattin', ic: '🏜️', test: s => s.maps.hattin >= 1 },
    { id: 'm_quds', ic: '🕌', test: s => s.maps.jerusalem >= 1 },
    { id: 'm_acre', ic: '⚓', test: s => s.maps.acre >= 1 },
    { id: 'm_three', ic: '👑', test: s => s.qbWin3 >= 1 },
    { id: 'm_burner', ic: '🔥', test: s => s.burnt >= 20 },
    { id: 'm_host', ic: '🛡️', test: s => s.raised >= 200 },
    { id: 'm_builder', ic: '🏗️', test: s => s.built >= 50 },
    { id: 'm_keep', ic: '🏰', test: s => s.castleWin >= 5 },
    { id: 'm_conqueror', ic: '🌟', test: s => s.qbWin >= 10 },
    { id: 'm_raider', ic: '🗡️', test: s => (s.raidWin || 0) >= 5 },
    { id: 'm_faithful', ic: '📅', test: s => (s.bestStreak || 0) >= 7 }
];
function load() {
    let d = null;
    try { if(!storySandbox) d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* storage off */ }
    d = d || {};
    d.stats = Object.assign({ qbWin: 0, qbWin3: 0, qbWinMulti: 0, raised: 0, burnt: 0, built: 0, castleWin: 0, ability: 0, maps: {} }, d.stats || {});
    d.medals = d.medals || {};
    d.bank = d.bank || 0;
    return d;
}
let P = load();
function save() { if(storySandbox)return;try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* storage off */ } }
function today() { const t = new Date(); return t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate(); }
// the same three missions all day, new ones tomorrow
export function daily() {
    const d = today();
    if (!P.daily || P.daily.date !== d) {
        let s = d % 2147483647;
        const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
        const pool = (testOnline?DAILY_POOL.filter(m=>['built','ability','raidWin'].includes(m.id)):DAILY_POOL).slice(), list = [];
        while (list.length < 3 && pool.length) { const m = pool.splice((r() * pool.length) | 0, 1)[0]; if (!list.some(x => x.id === m.id)) list.push({ id: m.id, goal: m.goal, have: 0, claimed: false }); }
        P.daily = { date: d, list };
        save();
    }
    return P.daily.list;
}
let onMedal = null, onMission = null;
export function listen(medal, mission) { onMedal = medal; onMission = mission; }
export function event(id, n = 1, extra) {
    const s = P.stats;
    if (id === 'map') s.maps[extra] = (s.maps[extra] || 0) + 1;
    else s[id] = (s[id] || 0) + n;
    for (const m of daily()) if (m.id === id && m.have < m.goal) { m.have = Math.min(m.goal, m.have + n); if (m.have >= m.goal && onMission) onMission(m); }
    for (const m of MEDALS) if (!P.medals[m.id] && m.test(s)) { P.medals[m.id] = Date.now(); if (onMedal) onMedal(m); }
    save();
}
export function claim(i, mult = 1) {
    const m = daily()[i];
    if (!m || m.claimed || m.have < m.goal) return 0;
    m.claimed = true; P.bank += 3 * mult; save();
    return 3 * mult;
}
// something waiting to be taken (a finished mission, or today's check-in)
export function ready() { return daily().some(m => !m.claimed && m.have >= m.goal); }
// the daily check-in: a streak of days in a row, the gift grows to the seventh day, then starts again
const STREAK = [1, 2, 3, 4, 5, 6, 10];
export function checkIn() {
    const d = today();
    if (P.lastIn === d) return null;
    const y = new Date(); y.setDate(y.getDate() - 1);
    const yd = y.getFullYear() * 10000 + (y.getMonth() + 1) * 100 + y.getDate();
    P.streak = P.lastIn === yd ? (P.streak || 0) + 1 : 1;
    P.lastIn = d;
    const day = ((P.streak - 1) % 7) + 1, gift = STREAK[day - 1];
    P.bank += gift;
    P.stats.bestStreak = Math.max(P.stats.bestStreak || 0, P.streak);
    for (const m of MEDALS) if (!P.medals[m.id] && m.test(P.stats)) { P.medals[m.id] = Date.now(); if (onMedal) onMedal(m); }
    save();
    return { day, gift, streak: P.streak };
}
export function streak() { return { streak: P.streak || 0, day: (((P.streak || 1) - 1) % 7) + 1, gifts: STREAK }; }
// glory waiting for the castle game; taken out once
export function takeBank() { const g = P.bank; P.bank = 0; save(); return g; }
export function bank() { return P.bank; }
export function medals() { return P.medals; }
