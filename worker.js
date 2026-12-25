// Tungsten suite site worker.
// Serves the static site from the ASSETS binding and counts anonymous events
// in D1: one row per day, app and event. No cookies, no IDs, no IP addresses.

const APPS = new Set(['site', 'xray', 'write', 'calc', 'openpolyglot']);
const EVENTS = new Set(['page_view', 'return_visit', 'scan_started', 'scan_finished', 'task_done']);

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type'
};

let schemaReady = null;

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }
  });
}

function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.prepare(
      'CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, app TEXT NOT NULL, event TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, app, event))'
    ).run().catch(() => {});
  }
  return schemaReady;
}

async function recordEvent(env, app, event) {
  if (!env.DB) return false;
  await ensureSchema(env);
  const day = new Date().toISOString().slice(0, 10);
  await env.DB.prepare(
    'INSERT INTO counts (day, app, event, n) VALUES (?, ?, ?, 1) ON CONFLICT(day, app, event) DO UPDATE SET n = n + 1'
  ).bind(day, app, event).run();
  return true;
}

async function readStats(env) {
  if (!env.DB) return { available: false, days: 30, apps: {} };
  await ensureSchema(env);
  const { results } = await env.DB.prepare(
    "SELECT app, event, SUM(n) AS n FROM counts WHERE day >= date('now', '-30 days') GROUP BY app, event ORDER BY app, event"
  ).all();
  const apps = {};
  for (const row of results || []) {
    if (!apps[row.app]) apps[row.app] = {};
    apps[row.app][row.event] = Number(row.n) || 0;
  }
  return { available: true, days: 30, apps };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/event') {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
      if (request.method !== 'POST') return json({ error: 'Use POST.' }, 405, CORS);
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Send JSON.' }, 400, CORS);
      }
      const app = String(body && body.app || '');
      const event = String(body && body.event || '');
      if (!APPS.has(app) || !EVENTS.has(event)) return json({ error: 'Unknown app or event.' }, 400, CORS);
      try {
        const stored = await recordEvent(env, app, event);
        return json({ ok: true, stored }, 200, CORS);
      } catch {
        return json({ ok: false, stored: false }, 200, CORS);
      }
    }

    if (url.pathname === '/api/stats') {
      try {
        return json(await readStats(env), 200, CORS);
      } catch {
        return json({ available: false, days: 30, apps: {} }, 200, CORS);
      }
    }

    // Single-file downloads: /downloads/<name>.html is stored without the .html
    // suffix (assets redirect .html to the extensionless URL), so serve it here
    // with a download filename that keeps the .html extension.
    const download = url.pathname.match(/^\/downloads\/([a-z0-9-]+)\.html$/);
    if (download) {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = '/downloads/' + download[1];
      const response = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
      if (response.ok) {
        const headers = new Headers(response.headers);
        headers.set('content-type', 'text/html; charset=utf-8');
        headers.set('content-disposition', 'attachment; filename="' + download[1] + '.html"');
        return new Response(response.body, { status: 200, headers });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
