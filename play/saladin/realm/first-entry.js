// Test app only. This module chooses local routes and storage keys; it never starts a game or calls Online.
const TEST_ORIGIN = 'https://appassets.androidplatform.net';
const MODE_LABELS = Object.freeze({castle:'entryCastleName', online:'mmOnline', battle:'modeBattle', reserves:'mmReserves', story:'hattinMode'});
const PREFIX = 'saladin-first-entry-v1';
const RECEIPT_KEY = PREFIX + ':pending';
const isMode = mode => Object.hasOwn(MODE_LABELS, mode);
export const entryLabel = mode => isMode(mode) ? MODE_LABELS[mode] : null;
export const entrySaveKey = mode => isMode(mode) ? `${PREFIX}:practice:${mode}` : null;
const handledKey = mode => `${PREFIX}:handled:${mode}`;
// Test 222: the first training is shown once for the whole game, whichever mode he tapped first
// Test 225: once per LESSONS_VERSION, not once forever. An updating player never saw the lessons a new
// build changed, because the old key survived the update and the training never ran again.
const ONCE_KEY = PREFIX + ':once';
export const LESSONS_VERSION = '225';
const seenVersion = storage => { try { const v = storage.getItem(ONCE_KEY); return v === '1' ? 1 : (parseInt(v, 10) || 0); } catch (_) { return 0; } };

export function parseEntryPage(origin, params, hash='') {
    const empty = {practice:null, landing:false, next:null};
    if (origin !== TEST_ORIGIN || hash || params.get('nointro') !== '1') return empty;
    const options = [...params.keys()];
    const only = keys => options.length === new Set(options).size && options.every(k => keys.includes(k));
    const practice = params.get('entry-practice'), next = params.get('entry-next');
    if (isMode(practice) && params.get('train') === '1' && only(['train','entry-practice','nointro','lang','map'])) {
        return {practice, landing:false, next:null};
    }
    if (params.get('entry-menu') === '1' && (next === null || isMode(next)) && only(['entry-menu','entry-next','nointro','lang'])) {
        return {practice:null, landing:true, next};
    }
    return empty;
}

export function entryURL(href, lang, {practice=null, map=null, next=null}={}) {
    const url = new URL(href);
    url.search = ''; url.hash = '';
    url.searchParams.set('nointro', '1');
    url.searchParams.set('lang', lang);
    if (isMode(practice)) {
        url.searchParams.set('train', '1');
        url.searchParams.set('entry-practice', practice);
        if (map) url.searchParams.set('map', map);
    } else {
        url.searchParams.set('entry-menu', '1');
        if (isMode(next)) url.searchParams.set('entry-next', next);
    }
    return url;
}

export function entryHandled(storage, mode) {
    // A build that changed the lessons re-opens the training once, so the player can see the change.
    const current = seenVersion(storage) >= parseInt(LESSONS_VERSION, 10);
    return isMode(mode) && current && (storage.getItem(ONCE_KEY) !== null || storage.getItem(handledKey(mode)) === '1' ||
        Object.keys(MODE_LABELS).some(m => storage.getItem(handledKey(m)) === '1'));
}
export function markEntrySeen(storage) {
    try { storage.setItem(ONCE_KEY, LESSONS_VERSION); } catch (_) {}
}

export function stageEntry(session, mode) {
    if (!isMode(mode)) return false;
    session.setItem(RECEIPT_KEY, mode);
    return true;
}

export function takeEntry(session, local, mode) {
    if (!isMode(mode) || session.getItem(RECEIPT_KEY) !== mode) return false;
    session.removeItem(RECEIPT_KEY);
    // A full/disabled local store should not trap the player in training.
    try { local.setItem(handledKey(mode), '1'); local.setItem(ONCE_KEY, LESSONS_VERSION); } catch (_) {}
    return true;
}
