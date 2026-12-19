// /api/admin/* — the back of the admin page (/admin/). Every call needs the admin key.
//
// Settings (Cloudflare Pages > Settings > Variables and Secrets, for Production and Preview):
//   ADMIN_KEY       the password typed on the admin page (a long random string)
//   GITHUB_TOKEN    a fine-grained GitHub token: this repo only, "Contents: Read and write"
//   GITHUB_REPO     owner/name, e.g. mohamed-mostafa94/minigames-portal
//   SITE_BRANCH     the branch a new game is written to (main for the live site)
//   GEMINI_API_KEY  or ANTHROPIC_API_KEY: for the "write the description" button (one is enough)
//   AI_MODEL        optional: the model name to use
//
// POST /api/admin/describe  {name, cat, about, controls, notes} -> {title, desc, body, controls} in en/ar/fr (a draft)
// POST /api/admin/save      {game, icon?:{data(base64), ext}} -> writes data/v3/games/<slug>.json (+ the icon) to GitHub;
//                           the repo's build (GitHub Actions) then makes the pages and Cloudflare publishes them.
// GET  /api/admin/check     {ok, ai, github}: what is set up

const SLUG = /^[a-z0-9][a-z0-9-]{1,79}$/;
const CATS = ['action', 'arcade', 'puzzle', 'racing', 'shooting', 'sports', 'strategy', 'two-player'];

function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
}
function same(a, b) {   // compare without leaking the length of the match through timing
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function b64(str) { return btoa(unescape(encodeURIComponent(str))); }

async function gh(env, path, init) {
  const r = await fetch('https://api.github.com/repos/' + env.GITHUB_REPO + path, Object.assign({}, init, {
    headers: { 'authorization': 'Bearer ' + env.GITHUB_TOKEN, 'accept': 'application/vnd.github+json', 'user-agent': 'boxgames-admin', 'content-type': 'application/json' }
  }));
  const body = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, body };
}
async function putFile(env, path, content64, message) {
  const branch = env.SITE_BRANCH || 'main';
  const cur = await gh(env, '/contents/' + path + '?ref=' + encodeURIComponent(branch), { method: 'GET' });
  const sha = cur.ok ? cur.body.sha : undefined;
  return gh(env, '/contents/' + path, { method: 'PUT', body: JSON.stringify({ message, content: content64, branch, sha }) });
}

const PROMPT = (g) => `You write game pages for Box Games, a free browser games site in English, Arabic and French.
Game: ${g.name}
Category: ${g.cat}
What the publisher says about it: ${g.about || '(nothing given)'}
Controls: ${g.controls || '(not given)'}
What the site owner saw when he played it: ${g.notes || '(nothing yet)'}

Write, for each of en, ar, fr:
- title: the page title, 50-65 characters, the game's name first
- desc: a meta description, 140-160 characters
- body: 4-6 short paragraphs (300-450 words) on what the game is, how to play, the controls on computer and phone, tips, and who will enjoy it. Use only the facts above; never invent features, numbers or levels. Where the owner's notes say what he saw, include it plainly.
- controls: one short line
Arabic is Modern Standard Arabic suited to search, not dialect; keep the game's name in Latin letters in brackets after its Arabic name. Never mention music.
Answer with JSON only: {"title":{"en":"","ar":"","fr":""},"desc":{...},"body":{...},"controls":{...}}`;

async function describe(env, g) {
  const prompt = PROMPT(g);
  let text = '';
  if (env.GEMINI_API_KEY) {
    const model = env.AI_MODEL || 'gemini-2.5-flash';
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + env.GEMINI_API_KEY, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.6 } })
    });
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || 'AI error');
    text = ((j.candidates || [])[0] || {}).content ? j.candidates[0].content.parts.map(p => p.text).join('') : '';
  } else if (env.ANTHROPIC_API_KEY) {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: env.AI_MODEL || 'claude-sonnet-4-5', max_tokens: 4000, messages: [{ role: 'user', content: prompt }] })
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

export async function onRequest({ request, env, params }) {
  if (!env.ADMIN_KEY) return json({ error: 'ADMIN_KEY is not set in Cloudflare' }, 503);
  if (!same(request.headers.get('x-admin-key') || '', env.ADMIN_KEY)) return json({ error: 'wrong key' }, 401);
  const what = (params.path || []).join('/');
  try {
    if (what === 'check' && request.method === 'GET') {
      return json({ ok: true, ai: !!(env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY), github: !!(env.GITHUB_TOKEN && env.GITHUB_REPO), branch: env.SITE_BRANCH || 'main' });
    }
    if (what === 'describe' && request.method === 'POST') {
      const g = await request.json();
      if (!g.name) return json({ error: 'name is needed' }, 400);
      return json(await describe(env, g));
    }
    if (what === 'save' && request.method === 'POST') {
      if (!(env.GITHUB_TOKEN && env.GITHUB_REPO)) return json({ error: 'GITHUB_TOKEN / GITHUB_REPO are not set' }, 503);
      const { game, icon } = await request.json();
      if (!game || !SLUG.test(game.slug || '')) return json({ error: 'bad slug' }, 400);
      if (!CATS.includes(game.cat)) return json({ error: 'bad category' }, 400);
      if (!/^https:\/\//.test(game.embed || '')) return json({ error: 'the game link must start with https://' }, 400);
      if (!(game.name && game.name.en)) return json({ error: 'the English name is needed' }, 400);
      if (icon && icon.data) {
        const ext = /^(webp|png|jpg|jpeg)$/.test(icon.ext) ? icon.ext : 'png';
        const path = 'assets/icons/added/' + game.slug + '.' + ext;
        const r = await putFile(env, path, icon.data, 'admin: logo for ' + game.slug);
        if (!r.ok) return json({ error: 'GitHub refused the logo: ' + (r.body.message || r.status) }, 502);
        game.icon = '/' + path;
      }
      if (!game.icon) return json({ error: 'a logo is needed' }, 400);
      const rec = Object.assign({ added: true, at: new Date().toISOString() }, game);
      const r = await putFile(env, 'data/v3/games/' + game.slug + '.json', b64(JSON.stringify(rec, null, 1)), 'admin: add ' + game.slug);
      if (!r.ok) return json({ error: 'GitHub refused the game: ' + (r.body.message || r.status) }, 502);
      return json({ ok: true, slug: game.slug, branch: env.SITE_BRANCH || 'main' });
    }
    return json({ error: 'not found' }, 404);
  } catch (e) {
    return json({ error: String(e.message || e) }, 500);
  }
}
