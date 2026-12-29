// /api/admin/* — the back of the admin page (/almostafa/). Every call needs the admin key.
//
// Settings (Cloudflare Pages > Settings > Variables and Secrets, for Production):
//   ADMIN_KEY       the password typed on the admin page (a long random string)
//   GITHUB_TOKEN    a fine-grained GitHub token: this repo only, "Contents: Read and write"
//   GITHUB_REPO     owner/name, e.g. mohamed-mostafa94/minigames-portal
//   SITE_BRANCH     the branch the live site is built from (preview-template-v3 since 20 Dec)
//   GEMINI_API_KEY  or ANTHROPIC_API_KEY: for the AI buttons (one is enough)
//   AI_MODEL        optional: the model name to use
//
// GET  /api/admin/check             what is set up
// GET  /api/admin/meta              categories, sub-categories (tags), ad places
// GET  /api/admin/game?slug=x       {base, edit}: the game's own record and the admin page's changes to it
// POST /api/admin/save              {slug, kind:'added'|'edit', record, files:[{path, data(base64)}]} -> one commit
// GET  /api/admin/ads               the ad settings (data/v3/ads.json)
// POST /api/admin/ads               {slots} -> data/v3/ads.json
// GET  /api/admin/import?url=...    reads a Playgama game page: name, text, controls, category, size, logo and cover
// GET/POST /api/admin/queue         the auto-publish queue: add links, settings, retry, remove, approve, reject
// POST /api/admin/write             AI: a whole article in en/ar/fr from the facts given
// POST /api/admin/translate         AI: one language's fields into the other two
// After a save, the repo's build (GitHub Actions) makes the pages and Cloudflare publishes them (about 2-4 minutes).

const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const CATS = ['action', 'arcade', 'puzzle', 'racing', 'shooting', 'sports', 'strategy', 'two-player'];
const AD_PLACES = ['header_home', 'header_game', 'game', 'side_r', 'side_l', 'fs', 'fs2', 'list', 'article'];
const FILE_OK = /^assets\/(icons\/added|content)\/[a-z0-9][a-z0-9\/._-]{2,140}\.(webp|png|jpg|jpeg)$/;

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
function same(a, b) {   // compare without leaking the length of the match through timing
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function b64(str) { const u = new TextEncoder().encode(str); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const b = atob(s); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new TextDecoder().decode(u); }
const branch = (env) => env.SITE_BRANCH || 'preview-template-v3';

async function gh(env, path, init) {
  const r = await fetch('https://api.github.com/repos/' + env.GITHUB_REPO + path, Object.assign({}, init, {
    headers: Object.assign({ 'authorization': 'Bearer ' + env.GITHUB_TOKEN, 'accept': 'application/vnd.github+json', 'user-agent': 'boxgames-admin', 'content-type': 'application/json' },
                           (init && init.fresh) ? { 'cache-control': 'no-cache', 'pragma': 'no-cache' } : {})
  }));
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}
async function readJson(env, path) {
  // 29 Dec 2026: GitHub keeps a copy of this answer for up to a minute, so a game opened again right after a save
  // came back with the old text, and saving that form put the old text back. The time stamp asks for a fresh copy.
  const r = await gh(env, '/contents/' + path + '?ref=' + encodeURIComponent(branch(env)) + '&t=' + Date.now(), { method: 'GET', fresh: true });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('GitHub: ' + (r.body.message || r.status));
  if (r.body.content) return JSON.parse(unb64(r.body.content.replace(/\n/g, '')));
  // a file over 1 MB comes without its content: fetch it as a blob
  const bl = await gh(env, '/git/blobs/' + r.body.sha, { method: 'GET' });
  return JSON.parse(unb64(bl.body.content.replace(/\n/g, '')));
}
// several files in one commit (git data API), so the site is built once per save
async function commit(env, files, message) {
  const br = branch(env);
  const ref = await gh(env, '/git/ref/heads/' + encodeURIComponent(br), { method: 'GET' });
  if (!ref.ok) throw new Error('GitHub branch ' + br + ': ' + (ref.body.message || ref.status));
  const head = ref.body.object.sha;
  const c = await gh(env, '/git/commits/' + head, { method: 'GET' });
  const tree = [];
  for (const f of files) {
    const b = await gh(env, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: f.data, encoding: 'base64' }) });
    if (!b.ok) throw new Error('GitHub refused ' + f.path + ': ' + (b.body.message || b.status));
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.body.sha });
  }
  const t = await gh(env, '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: c.body.tree.sha, tree }) });
  if (!t.ok) throw new Error('GitHub tree: ' + (t.body.message || t.status));
  // [CF-Pages-Skip]: Cloudflare does not publish this commit by itself; the site build that follows makes the pages and that commit is published.
  // Without it every save was published twice in a row, and the new page waited behind the first one (about 10 minutes instead of 5).
  const nc = await gh(env, '/git/commits', { method: 'POST', body: JSON.stringify({ message: message + ' [CF-Pages-Skip]', tree: t.body.sha, parents: [head] }) });
  if (!nc.ok) throw new Error('GitHub commit: ' + (nc.body.message || nc.status));
  const up = await gh(env, '/git/refs/heads/' + encodeURIComponent(br), { method: 'PATCH', body: JSON.stringify({ sha: nc.body.sha }) });
  if (!up.ok) throw new Error('GitHub could not move the branch (someone saved at the same moment? try again): ' + (up.body.message || up.status));
  return nc.body.sha;
}

// ---------------------------------------------------------------- what people type in Google
const GENRE = { action: ['action game', 'لعبة أكشن', "jeu d'action"], arcade: ['arcade game', 'لعبة أركيد', "jeu d'arcade"], puzzle: ['puzzle game', 'لعبة ألغاز', 'jeu de puzzle'],
  racing: ['racing game', 'لعبة سباق', 'jeu de course'], shooting: ['shooting game', 'لعبة تصويب', 'jeu de tir'], sports: ['sports game', 'لعبة رياضية', 'jeu de sport'],
  strategy: ['strategy game', 'لعبة استراتيجية', 'jeu de stratégie'], 'two-player': ['2 player game', 'لعبة لاعبين', 'jeu 2 joueurs'] };
async function suggest(q, hl) {
  try {
    const r = await fetch('https://suggestqueries.google.com/complete/search?client=firefox&hl=' + hl + '&q=' + encodeURIComponent(q), { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r.ok) return [];
    const j = JSON.parse(await r.text());
    return (j[1] || []).slice(0, 8);
  } catch (e) { return []; }
}
async function keywords(name, cat) {
  const g = GENRE[cat] || GENRE.arcade, out = {};
  const plan = { en: [name, name + ' game', g[0] + ' online'], ar: [name, 'لعبة ' + name, g[1] + ' اون لاين'], fr: [name + ' jeu', g[2] + ' en ligne'] };
  for (const l of Object.keys(plan)) {
    const all = (await Promise.all(plan[l].map(q => suggest(q, l)))).flat();
    out[l] = [...new Set(all.map(x => String(x).toLowerCase()))].slice(0, 15);
  }
  return out;
}
const KW = (k) => k && Object.values(k).some(a => a.length) ? `
Real Google searches (autocomplete) to cover, per language. Pick the main keyword from these (the closest to the game's name + "online/free/game"), and work 4-8 of the others in naturally: in the h2s, the body, and as FAQ questions when they are questions. Never paste a phrase that reads badly; reword it into a natural sentence. Ignore any that are about another game or not relevant.
en: ${(k.en || []).join(' | ') || '-'}
ar: ${(k.ar || []).join(' | ') || '-'}
fr: ${(k.fr || []).join(' | ') || '-'}
` : '';

// ---------------------------------------------------------------- AI
async function ask(env, prompt) {
  let text = '';
  if (env.GEMINI_API_KEY) {
    // Google retires model names: try the one set in AI_MODEL, then the current ones, and take the first that answers
    const models = [env.AI_MODEL, 'gemini-3.5-flash', 'gemini-3.5-flash-lite'].filter(Boolean);
    let last = 'AI error';
    for (const model of models) {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + env.GEMINI_API_KEY, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.6 } })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { last = (j.error && j.error.message) || ('AI error ' + r.status); if (r.status === 404 || r.status === 429 || r.status >= 500 || /no longer available|not found|not supported|high demand|overloaded|unavailable/i.test(last)) continue; throw new Error(last); }
      text = ((j.candidates || [])[0] || {}).content ? j.candidates[0].content.parts.map(p => p.text).join('') : '';
      break;
    }
    if (!text) throw new Error(last);
  } else if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-4-5', max_tokens: 12000, messages: [{ role: 'user', content: prompt }] })
    });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || 'AI error');
    text = (j.content || []).map(c => c.text || '').join('');
  } else {
    throw new Error('No AI key is set (GEMINI_API_KEY or ANTHROPIC_API_KEY)');
  }
  const m = text.match(/\{[\s\S]*\}/);
  return JSON.parse(m ? m[0] : text);
}

const RULES = `Rules for every language:
- Use only the facts given; never invent features, modes, numbers, levels, awards or prices.
- Arabic is Modern Standard Arabic suited to search (not dialect); keep the game's name in Latin letters in brackets after its Arabic name the first time.
- French is natural French, not a word-for-word copy of the English.
- Never mention music, songs or soundtracks.
- Never say the game is "the best" or make claims nobody can check.`;

const STYLE = `HOW TO WRITE (this matters as much as the facts):
Voice and experience
- Write as the Box Games editor who actually opened and played the game, in the first person plural ("we", "نحن/جرّبنا", "nous"). Report what happened in the session in the past tense: what the first screen showed, what we pressed, what went well, where we failed, what surprised us. Use the screenshots and the owner's notes as the record of that session; never claim a moment that the pictures, the notes or the publisher text do not support.
- Be concrete: real names of buttons, counters, modes and levels as they appear; numbers we actually saw (a score, a level number, a timer). One honest drawback or annoyance if we saw one (an ad before the game, a fiddly control, a slow start).
- Sound like a person talking to a friend who asked "is it any good?": short and long sentences mixed, a plain opinion where we have one, no hype.
- Never use stock AI phrases. Banned in English: dive into, delve, immerse, embark, journey, thrilling, exhilarating, captivating, unleash, elevate, seamless, in conclusion, overall, whether you're a ... or a ..., look no further, game-changer, a testament to, buckle up, get ready to. Banned in Arabic: انغمس، رحلة مثيرة، تجربة لا تُنسى، عالم من المتعة، في الختام، بشكل عام، سواء كنت ... أو ...، استعد لـ، لا مثيل لها، مغامرة شيقة. Banned in French: plongez, embarquez, palpitant, captivant, en conclusion, dans l'ensemble, que vous soyez ... ou ..., ne cherchez plus.
- No sentence that would fit any other game. If a paragraph could be pasted onto another game's page, rewrite it with details from this one.

What Google rewards (people-first, helpful content)
- Answer the searcher first: the opening paragraph (2-3 sentences) says what the game is, what you do in it and whether it is worth trying, and contains the main keyword naturally.
- Main keyword: "<game name> online" / "<game name> free" in the language; secondary keywords: the genre ("car racing game", "لعبة سباق سيارات", "jeu de course"), "play in the browser", "no download", "on phone". Put the main keyword in the title, the h1, the first paragraph and one <h2>; secondary keywords where they fit. Never stuff: a keyword at most once per paragraph.
- Clear structure a reader can scan: <h2> sections in this order where they apply: what the game is; our first session (what we saw); how to play (steps as <ol><li>); controls on computer and on phone (<ul>); tips from our run (<ul>); who will enjoy it, and who may not; <h3> inside a section only when it helps.
- Short paragraphs (2-4 sentences). Each section adds something new; no repeating.
- The title: the name first, then the benefit the searcher wants (free, online, no download) in natural words, 50-62 characters, not all caps, no "|" chains.
- The description: a sentence a person would click: what you do + one concrete detail from our session + free in the browser. 140-158 characters.
- FAQ: questions people really type in search (is it free, does it work on phone, how to play / controls, how to get a higher score, can you save progress, is it safe for kids if it fits); answers 1-3 sentences, direct, from the facts.
- Arabic: Modern Standard Arabic as written on good Arabic sites (clear, not stiff, not dialect, not literal translation from English); the game's Latin name in brackets the first time. French: natural French for France, not a calque of the English.
- Never mention music, songs or soundtracks. No claims nobody can check ("the best game ever", "millions of players").
`;

const WRITE = (g) => `You write a game page for Box Games (boxgames.online), a free browser games site in English, Arabic and French.
Game: ${g.name}
Category: ${g.cat}
What the publisher says (facts you may use): ${g.about || '(nothing given)'}
Controls: ${g.controls || '(not given)'}
What the site owner saw when he played it (this is the session you report): ${g.notes || '(nothing yet: report only what the publisher text supports, and do not invent a play session)'}
Focus keyword (optional): ${g.keyword || '(choose the natural one)'}
${KW(g.kw)}
${STYLE}

Write, for each of en, ar, fr:
- name: the game's name in that language (keep the original in en and fr)
- title, desc, h1 (h1 a little longer than the name, e.g. "<name> - play free online, no download")
- body: the article as simple HTML, 650-900 words: <p>, <h2>, <h3>, <ul>/<ol><li>, <strong> sparingly; no <h1>, no images, no links, no classes
- faq: 4-6 questions, each {"q":"","a":""}
- controls: one short line
Answer with JSON only: {"name":{"en":"","ar":"","fr":""},"title":{...},"desc":{...},"h1":{...},"body":{...},"faq":{"en":[{"q":"","a":""}],"ar":[],"fr":[]},"controls":{...}}`;

const TRANSLATE = (src, from) => `Translate this Box Games game page from ${from} into the other two of en, ar, fr. Keep the HTML tags of "body" exactly; translate the words only. Adapt titles and descriptions to each language's search habits and keep their lengths (title 50-62 characters, desc 140-158). Keep the first-person play report and its concrete details; write as a native editor of that language would, not as a translator.\n${STYLE}
${RULES}
Source (${from}): ${JSON.stringify(src)}
Answer with JSON only, the same keys for each target language: {"<lang>":{"name":"","title":"","desc":"","h1":"","body":"","faq":[{"q":"","a":""}],"controls":""}}`;


// ---------------------------------------------------------------- reading a game from its Playgama page
const PG_CLID = 'p_0c7475ba-8686-4b0c-b124-759cb9eedd57';
function untagHtml(h) {
  return h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|li|h[1-6]|div)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '- ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}
function guessCat(text) {
  const t = text.toLowerCase();
  const rules = [['two-player', /2 player|two player|2-player/], ['racing', /racing|driving|\bcar\b|moto|bike|drift/], ['shooting', /shooting|shooter|sniper|\bgun/],
    ['sports', /sports|football|soccer|basketball|golf|tennis|billiard|bowling/], ['strategy', /strategy|tower defense|tycoon|idle/],
    ['puzzle', /puzzle|merge|match|sort|mahjong|logic|word/], ['action', /action|fighting|parkour|obby/]];
  for (const [c, re] of rules) if (re.test(t)) return c;
  return 'arcade';
}
async function asB64(url) {
  const r = await fetch(url); if (!r.ok) return null;
  const buf = new Uint8Array(await r.arrayBuffer()); let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return 'data:' + (r.headers.get('content-type') || 'image/png') + ';base64,' + btoa(s);
}
async function importGame(link) {
  const m = String(link || '').match(/playgama\.com\/(?:[a-z]{2}\/)?(?:export\/)?game\/([a-z0-9-]+)/i);
  if (!m) throw Object.assign(new Error('only Playgama links can be read for now (playgama.com/game/...)'), { code: 400 });
  const slug = m[1].toLowerCase();
  const r = await fetch('https://playgama.com/game/' + slug, { headers: { 'user-agent': 'Mozilla/5.0 (boxgames-admin)', 'accept-language': 'en' } });
  if (!r.ok) throw new Error('Playgama answered ' + r.status + ' for this game');
  const html = await r.text();
  const name = untagHtml(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]) || '') || slug.replace(/-/g, ' ');
  const text = untagHtml(html);
  // the description: from its "About ..." heading to the "Games You Might Like" heading
  const ai = html.search(/<h2[^>]*>\s*About /i);
  let bi = ai >= 0 ? html.slice(ai).search(/<h2[^>]*>\s*(Games You Might Like|Similar|Related|More games)/i) : -1;
  const aboutHtml = ai >= 0 ? html.slice(ai, bi > 0 ? ai + bi : ai + 20000) : '';
  const about = (untagHtml(aboutHtml) || ((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '')).slice(0, 6000);
  const meta = (k) => ((text.match(new RegExp(k + ':\\s*([^\\n]+)')) || [])[1] || '').trim();
  const orient = meta('Game Orientation'), cats = meta('Categories');
  const portrait = /portrait/i.test(orient) && !/landscape/i.test(orient);
  const ctl = about.match(/Controls\s*\n([\s\S]*?)(\n(?:Games You|Tips|Similar)[^\n]*|$)/);
  const img = (kind) => (html.match(new RegExp('https://static\\.playgama\\.com/p-img/pg/' + slug + '/' + kind + '/[a-f0-9]+')) || [])[0];
  // the cover: the page's own "cover art" picture, never the "_og" share picture (it has Playgama's frame and name on it)
  const PV = /https:\/\/static\.playgama\.com\/p-img\/pg\/preview\/([a-f0-9]+)(?![a-f0-9])/;
  const art = (html.match(/<img\b[^>]*>/gi) || []).find((t) => /cover art/i.test(t) && PV.test(t));
  const pv = (art && art.match(PV)) || html.match(PV);
  const icon = img('icon'), cover = img('big_preview') || img('big-preview') || (pv ? 'https://static.playgama.com/p-img/pg/preview/' + pv[1] : null);
  return {
    slug, name, cat: guessCat(cats + ' ' + name), cats, orientation: orient, developer: meta('Developer'),
    embed: 'https://playgama.com/export/game/' + slug + '?clid=' + PG_CLID,
    w: portrait ? 720 : 1280, h: portrait ? 1280 : 720,
    about, controls: ctl ? ctl[1].trim().slice(0, 800) : '',
    icon: icon ? await asB64(icon + '?width=512') : null, cover: cover ? await asB64(cover + '?width=1280') : null
  };
}

// ---------------------------------------------------------------- the calls
export async function onRequest({ request, env, params }) {
  if (!env.ADMIN_KEY) return json({ error: 'ADMIN_KEY is not set in Cloudflare (Production)' }, 503);
  if (!same(request.headers.get('x-admin-key') || '', env.ADMIN_KEY)) return json({ error: 'wrong key' }, 401);
  const what = (params.path || []).join('/');
  const url = new URL(request.url);
  const needGh = () => { if (!(env.GITHUB_TOKEN && env.GITHUB_REPO)) throw Object.assign(new Error('GITHUB_TOKEN / GITHUB_REPO are not set in Cloudflare'), { code: 503 }); };
  try {
    if (what === 'check' && request.method === 'GET') {
      return json({ ok: true, ai: !!(env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY), github: !!(env.GITHUB_TOKEN && env.GITHUB_REPO), branch: branch(env) });
    }
    if (what === 'meta' && request.method === 'GET') {
      needGh();
      const sub = await readJson(env, 'generator/v3/subtags.json');
      const tags = {};
      for (const c of CATS) tags[c] = ((sub && sub.cats && sub.cats[c] && sub.cats[c].tags) || []).map(t => ({ slug: t.slug, label: t.label }));
      return json({ cats: CATS, tags, places: AD_PLACES });
    }
    if (what === 'game' && request.method === 'GET') {
      needGh();
      const slug = url.searchParams.get('slug') || '';
      if (!SLUG.test(slug)) return json({ error: 'bad slug' }, 400);
      const [base, edit] = await Promise.all([readJson(env, 'data/v3/games/' + slug + '.json'), readJson(env, 'data/v3/edits/' + slug + '.json')]);
      if (!base) return json({ error: 'no game with this slug' }, 404);
      return json({ base, edit });
    }
    if (what === 'save' && request.method === 'POST') {
      needGh();
      const { slug, kind, record, files, publish_at } = await request.json();
      if (!SLUG.test(slug || '')) return json({ error: 'bad slug (small English letters, numbers and -)' }, 400);
      if (!record || typeof record !== 'object') return json({ error: 'nothing to save' }, 400);
      if (record.cat && !CATS.includes(record.cat)) return json({ error: 'bad category' }, 400);
      const out = [];
      for (const f of files || []) {
        if (!FILE_OK.test(f.path || '') || f.path.indexOf('..') >= 0) return json({ error: 'bad file name: ' + f.path }, 400);
        if (!f.data || f.data.length > 4 * 1024 * 1024) return json({ error: 'a picture is too big (4 MB at most): ' + f.path }, 400);
        out.push({ path: f.path, data: f.data });
      }
      // 29 Dec 2026 (Mohamed: «anything done from the panel gets wiped»): a save used to replace the whole file with
      // the form, so whatever the form does not show (pictures in the article, a name or picture changed since the
      // form was opened, the downloads of our own games) was lost, and a form opened on an old copy put old text
      // back. Now the save is laid over the file as it is on GitHub at this moment: only what the form sends changes.
      const curPath = (kind === 'added' ? 'data/v3/games/' : 'data/v3/edits/') + slug + '.json';
      const cur = (kind === 'added' || kind === 'edit') ? await readJson(env, curPath) : null;
      const rec = Object.assign({}, cur || {}, record, { slug, at: new Date().toISOString() });
      if (kind === 'added') {
        if (!/^https:\/\//.test(rec.embed || '')) return json({ error: 'the game link must start with https://' }, 400);
        if (!(rec.name && rec.name.en)) return json({ error: 'the English name is needed' }, 400);
        if (!rec.icon) return json({ error: 'a logo is needed' }, 400);
        if (!CATS.includes(rec.cat)) return json({ error: 'pick a category' }, 400);
        rec.added = true;
        // a publish time in the future: the game waits in data/v3/scheduled/ and the GitHub job that runs about
        // every half hour moves it to data/v3/games/ once the time has come (generator/v3/publish_scheduled.py)
        const when = publish_at ? new Date(publish_at) : null;
        if (when && isNaN(when)) return json({ error: 'bad publish time' }, 400);
        if (when && when.getTime() > Date.now() + 5 * 60000) {
          rec.publish_at = when.toISOString();
          out.push({ path: 'data/v3/scheduled/' + slug + '.json', data: b64(JSON.stringify(rec, null, 1)) });
          const sha = await commit(env, out, 'admin: scheduled ' + slug + ' for ' + rec.publish_at + ' [CF-Pages-Skip]');
          return json({ ok: true, slug, commit: sha, scheduled: rec.publish_at });
        }
        out.push({ path: 'data/v3/games/' + slug + '.json', data: b64(JSON.stringify(rec, null, 1)) });
      } else if (kind === 'edit') {
        delete rec.added;
        out.push({ path: 'data/v3/edits/' + slug + '.json', data: b64(JSON.stringify(rec, null, 1)) });
      } else {
        return json({ error: 'kind must be added or edit' }, 400);
      }
      const sha = await commit(env, out, 'admin: ' + (kind === 'added' ? 'game ' : 'changes to ') + slug);
      return json({ ok: true, slug, commit: sha, branch: branch(env) });
    }
    if (what === 'scheduled' && request.method === 'GET') {
      needGh();
      const r = await gh(env, '/contents/data/v3/scheduled?ref=' + encodeURIComponent(branch(env)), { method: 'GET' });
      const list = r.ok && Array.isArray(r.body) ? r.body.filter(f => /\.json$/.test(f.name)) : [];
      const items = [];
      for (const f of list.slice(0, 60)) {
        const d = await readJson(env, 'data/v3/scheduled/' + f.name).catch(() => null);
        if (d) items.push({ slug: d.slug, name: (d.name && (d.name.ar || d.name.en)) || d.slug, publish_at: d.publish_at });
      }
      items.sort((a, b) => String(a.publish_at).localeCompare(String(b.publish_at)));
      return json({ items });
    }
    if (what === 'scheduled' && request.method === 'POST') {
      needGh();
      const { cancel, now } = await request.json();
      const slug = cancel || now;
      if (!SLUG.test(slug || '')) return json({ error: 'bad slug' }, 400);
      const d = await readJson(env, 'data/v3/scheduled/' + slug + '.json');
      if (!d) return json({ error: 'not scheduled' }, 404);
      const br = branch(env);
      const cur = await gh(env, '/contents/data/v3/scheduled/' + slug + '.json?ref=' + encodeURIComponent(br), { method: 'GET' });
      if (now) {   // publish it now: one commit that adds the game and removes the schedule
        delete d.publish_at; d.at = new Date().toISOString();
        await commit(env, [{ path: 'data/v3/games/' + slug + '.json', data: b64(JSON.stringify(d, null, 1)) }], 'admin: game ' + slug);
      }
      await gh(env, '/contents/data/v3/scheduled/' + slug + '.json', { method: 'DELETE', body: JSON.stringify({ message: 'admin: ' + (now ? 'published' : 'cancelled') + ' schedule ' + slug + ' [CF-Pages-Skip]', sha: cur.body.sha, branch: br }) });
      return json({ ok: true });
    }
    if (what === 'ads' && request.method === 'GET') {
      needGh();
      return json((await readJson(env, 'data/v3/ads.json')) || { slots: {} });
    }
    if (what === 'ads' && request.method === 'POST') {
      needGh();
      const { slots } = await request.json();
      const clean = {};
      for (const k of AD_PLACES) {
        const s = (slots || {})[k] || {};
        clean[k] = { on: s.on !== false, mode: s.mode === 'code' ? 'code' : 'playgama', code: String(s.code || '').slice(0, 20000) };
      }
      const sha = await commit(env, [{ path: 'data/v3/ads.json', data: b64(JSON.stringify({ slots: clean, at: new Date().toISOString() }, null, 1)) }], 'admin: ad settings');
      return json({ ok: true, commit: sha });
    }
    if (what === 'import' && request.method === 'GET') {
      const got = await importGame(url.searchParams.get('url'));
      const have = await readJson(env, 'data/v3/games/' + got.slug + '.json').catch(() => null);
      got.exists = !!have;
      return json(got);
    }
    if (what === 'queue' && request.method === 'GET') {
      needGh();
      return json((await readJson(env, 'data/v3/queue.json')) || { settings: { every_minutes: 240, mode: 'auto', min_words: 550 }, items: [] });
    }
    if (what === 'queue' && request.method === 'POST') {
      needGh();
      const { add, notes, settings, remove, retry, approve, reject, now, redo } = await request.json();
      const q = (await readJson(env, 'data/v3/queue.json')) || { settings: { every_minutes: 240, mode: 'auto', min_words: 550 }, items: [] };
      const out = [];
      if (settings) {
        q.settings = { every_minutes: Math.max(15, Math.min(10080, parseInt(settings.every_minutes, 10) || 240)), mode: settings.mode === 'approve' ? 'approve' : 'auto',
                       min_words: Math.max(300, Math.min(2000, parseInt(settings.min_words, 10) || 550)), paused: !!settings.paused };
      }
      const seen = new Set(q.items.map(x => (x.url.match(/game\/([a-z0-9-]+)/i) || [])[1]));
      for (const line of String(add || '').split(/\n+/)) {
        const u = line.trim(); const m = u.match(/playgama\.com\/(?:[a-z]{2}\/)?(?:export\/)?game\/([a-z0-9-]+)/i);
        if (!m || seen.has(m[1].toLowerCase())) continue;
        seen.add(m[1].toLowerCase());
        q.items.push({ url: 'https://playgama.com/game/' + m[1].toLowerCase(), notes: notes || '', status: 'waiting', added_at: new Date().toISOString() });
      }
      // «انشرها كاملة دلوقتي»: the link goes first in line marked now, so the next run makes it whatever the interval,
      // pause or approve mode; redo lets it rewrite a game that is already on the site
      let nowItem = null;
      if (now) {
        const m = String(now).match(/playgama\.com\/(?:[a-z]{2}\/)?(?:export\/)?game\/([a-z0-9-]+)/i);
        if (!m) return json({ error: 'not a Playgama game link' }, 400);
        const u = 'https://playgama.com/game/' + m[1].toLowerCase();
        q.items = q.items.filter(x => x.url !== u);
        nowItem = { url: u, notes: notes || '', status: 'waiting', now: true, redo: !!redo, added_at: new Date().toISOString() };
        q.items.unshift(nowItem);
      }
      if (remove) q.items = q.items.filter(x => x.url !== remove);
      if (retry) q.items.forEach(x => { if (x.url === retry) { x.status = 'waiting'; x.reason = ''; } });
      if (reject) q.items.forEach(x => { if (x.url === reject) { x.status = 'rejected'; } });
      if (approve) {
        const it = q.items.find(x => x.url === approve && x.status === 'ready');
        if (!it || !it.slug) return json({ error: 'nothing ready for this link' }, 400);
        const d = await readJson(env, 'data/v3/drafts/' + it.slug + '.json');
        if (!d) return json({ error: 'the draft is missing' }, 404);
        d.at = new Date().toISOString();
        out.push({ path: 'data/v3/games/' + it.slug + '.json', data: b64(JSON.stringify(d, null, 1)) });
        it.status = 'published';
      }
      out.push({ path: 'data/v3/queue.json', data: b64(JSON.stringify(q, null, 1)) });
      const sha = await commit(env, out, approve ? 'admin: publish ' + approve : nowItem ? 'admin: make now ' + nowItem.url : 'admin: auto-publish queue');
      let started = null;
      if (nowItem) {
        // start the GitHub job right away (the token needs Actions: write); without it the 15-minute check picks it up
        const d = await gh(env, '/actions/workflows/auto-publish.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: branch(env), inputs: { force: true } }) });
        started = true;   // when the token may not start it, saving the queue starts it (push trigger in auto-publish.yml)
      }
      return json({ ok: true, commit: sha, queue: q, started });
    }
    if (what === 'write' && request.method === 'POST') {
      const g = await request.json();
      if (!g.name) return json({ error: 'the game name is needed' }, 400);
      g.kw = await keywords(g.name, g.cat);
      const out = await ask(env, WRITE(g));
      out.keywords = g.kw;
      return json(out);
    }
    if (what === 'translate' && request.method === 'POST') {
      const { from, src } = await request.json();
      if (!['en', 'ar', 'fr'].includes(from) || !src) return json({ error: 'from and src are needed' }, 400);
      return json(await ask(env, TRANSLATE(src, from)));
    }
    return json({ error: 'not found' }, 404);
  } catch (e) {
    return json({ error: String(e.message || e) }, e.code || 500);
  }
}
