// /api/contact — the contact form on /contact/, in all three languages.
//
// POST { name, email, message, website }
//   website is the honeypot: a hidden field a person never fills and a script usually does.
//
// Sends through Cloudflare Email Sending (the zone is onboarded for it, with DKIM and DMARC
// on cf-bounce.boxgames.online), from contact@boxgames.online to the inbox in CONTACT_TO.
// The visitor's address goes in Reply-To, so answering the message answers the visitor.
//
// What is stored: nothing about the message. The rate-limit table holds a SHA-256 of the
// address and of the IP with a timestamp, and rows older than an hour are deleted on the
// next write. No body, no name, no address in the clear.
//
// Failure is always visible to the sender: the page shows the address to write to instead.

// The inbox the form writes to. Env CONTACT_TO overrides it, which is how the delivery test
// runs against a second address without editing code; production leaves it unset.
const DEFAULT_CONTACT_TO = 'almostafa20151@gmail.com';
const CONTACT_FROM = 'contact@boxgames.online';
const ACCOUNT_ID = 'fe283904279170c4406de508cc52767f';

const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 5000;

const PER_IP_PER_HOUR = 3;
const PER_ADDRESS_PER_HOUR = 2;
const WINDOW_MS = 60 * 60 * 1000;

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[A-Za-z]{2,}$/;

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// One statement per attempt: prune the window, count what is inside it, then record this one.
// D1 has no cross-statement transaction here, so the order is prune, count, insert: a lost
// race costs one extra allowance, which is the harmless direction to fail in.
async function overLimit(env, key, max) {
  if (!env.DB) return false; // no store: the honeypot and the length caps still apply
  const now = Date.now();
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS contact_rl (k TEXT NOT NULL, ts INTEGER NOT NULL)').run();
    await env.DB.prepare('DELETE FROM contact_rl WHERE ts < ?1').bind(now - WINDOW_MS).run();
    const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM contact_rl WHERE k = ?1').bind(key).first();
    const n = (row && Number(row.n)) || 0;
    if (n >= max) return true;
    await env.DB.prepare('INSERT INTO contact_rl (k, ts) VALUES (?1, ?2)').bind(key, now).run();
    return false;
  } catch (e) {
    return false; // a broken store must not take the form down with it
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const onRequestPost = async ({ request, env }) => {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: 'bad_request' }, 400);
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim();
  const message = String(body.message || '').trim();
  const honeypot = String(body.website || '').trim();

  // A filled honeypot gets the same answer as a real message and is thrown away. Telling a
  // bot it was caught only teaches it to try again with the field empty.
  if (honeypot) return json({ ok: true });

  if (!name || name.length > MAX_NAME) return json({ error: 'bad_name' }, 400);
  if (!EMAIL_RE.test(email) || email.length > MAX_EMAIL) return json({ error: 'bad_email' }, 400);
  if (message.length < 10 || message.length > MAX_MESSAGE) return json({ error: 'bad_message' }, 400);

  if (!env.CF_EMAIL_TOKEN) return json({ error: 'not_configured' }, 503);

  if (await overLimit(env, 'ip:' + (await sha256(ip)), PER_IP_PER_HOUR)) {
    return json({ error: 'rate_ip' }, 429);
  }
  if (await overLimit(env, 'ad:' + (await sha256(email.toLowerCase())), PER_ADDRESS_PER_HOUR)) {
    return json({ error: 'rate_address' }, 429);
  }

  const text =
    'Name: ' + name + '\n' +
    'Email: ' + email + '\n' +
    'Language: ' + String(body.lang || '') + '\n' +
    'Page: ' + String(body.page || '') + '\n\n' +
    message + '\n';

  const html =
    '<p><b>Name:</b> ' + escapeHtml(name) + '<br>' +
    '<b>Email:</b> ' + escapeHtml(email) + '<br>' +
    '<b>Language:</b> ' + escapeHtml(String(body.lang || '')) + '<br>' +
    '<b>Page:</b> ' + escapeHtml(String(body.page || '')) + '</p>' +
    '<pre style="white-space:pre-wrap;font:inherit">' + escapeHtml(message) + '</pre>';

  let res;
  try {
    res = await fetch('https://api.cloudflare.com/client/v4/accounts/' + ACCOUNT_ID + '/email/sending/send', {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + env.CF_EMAIL_TOKEN,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        to: env.CONTACT_TO || DEFAULT_CONTACT_TO,
        from: { address: CONTACT_FROM, name: 'Box Games contact form' },
        reply_to: email,
        subject: 'Box Games contact form: ' + name.slice(0, 60),
        text,
        html
      })
    });
  } catch (e) {
    return json({ error: 'send_failed' }, 502);
  }

  const out = await res.json().catch(() => null);
  if (!res.ok || !out || out.success === false) {
    const code = out && out.errors && out.errors[0] ? out.errors[0].message : 'http_' + res.status;
    return json({ error: 'send_failed', detail: code }, 502);
  }
  return json({ ok: true });
};

export const onRequest = async ({ request }) => {
  if (request.method === 'POST') return json({ error: 'method' }, 405);
  return json({ error: 'method' }, 405);
};
