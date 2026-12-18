import { neon } from '@neondatabase/serverless';
import { dashboardView, exchangeAction, seedPilot, view } from './requestExchange.js';
import { borrowAction, borrowView, initialBorrowData } from './borrowExchange.js';

let client;
let initialized;
async function database() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) throw new Error('Database is not configured. Set DATABASE_URL in Vercel.');
  if (!client) {
    client = (async () => {
      if (new URL(url).password) return neon(url);
      // Vercel's Neon integration can supply a passwordless URL and an
      // integration token. Obtain a fresh token whenever the pool connects.
      const [{ Pool }, { parseIntoClientConfig }, { getIntegrationToken }, { attachDatabasePool }] = await Promise.all([
        import('pg'), import('pg-connection-string'), import('@vercel/integrations'), import('@vercel/functions'),
      ]);
      const pool = new Pool({ ...parseIntoClientConfig(url), password: () => getIntegrationToken('neon') });
      attachDatabasePool(pool);
      return async (parts, ...values) => {
        const query = parts.reduce((text, part, i) => text + (i ? `$${i}` : '') + part, '');
        return (await pool.query(query, values)).rows;
      };
    })().catch(error => { client = undefined; throw error; });
  }
  return client;
}
async function prepare(sql) {
  if (!initialized) {
    initialized = sql`CREATE TABLE IF NOT EXISTS sparegrid_exchange_state (
      name text PRIMARY KEY, revision integer NOT NULL DEFAULT 0, data jsonb NOT NULL
    )`.catch(error => { initialized = undefined; throw error; });
  }
  await initialized;
}

// A revision check prevents simultaneous functions from overwriting each other.
async function readState(name, initial) {
  const sql = await database();
  await prepare(sql);
  await sql`INSERT INTO sparegrid_exchange_state (name, data)
    VALUES (${name}, ${JSON.stringify(initial)}::jsonb) ON CONFLICT (name) DO NOTHING`;
  const [row] = await sql`SELECT revision, data FROM sparegrid_exchange_state WHERE name = ${name}`;
  return row;
}
async function saveState(name, revision, data) {
  const sql = await database();
  const rows = await sql`UPDATE sparegrid_exchange_state SET data = ${JSON.stringify(data)}::jsonb,
    revision = revision + 1 WHERE name = ${name} AND revision = ${revision} RETURNING revision`;
  return rows.length === 1;
}
const postgresStore = { read: readState, save: saveState };

export async function hostedAction(kind, method, id, body, store = postgresStore) {
  const initial = kind === 'borrow' ? initialBorrowData() : { workspaces: {}, requests: [] };
  for (let attempt = 0; attempt < 8; attempt++) {
    const { revision, data } = await store.read(kind, initial);
    const db = structuredClone(data);
    if (method === 'GET') return kind === 'borrow' ? borrowView(db, id)
      : { requests: view(db, id), dashboard: dashboardView(db, id) };
    let result;
    try {
      if (kind === 'borrow') result = borrowAction(db, body);
      else {
        if (body.action === 'publish' && body.workspaceId === 'ws-1') {
          exchangeAction(db, body);
          seedPilot(db);
        }
        const requests = exchangeAction(db, body);
        result = { requests, dashboard: dashboardView(db, body.workspaceId) };
      }
    } catch (error) {
      error.validation = true;
      throw error;
    }
    if (await store.save(kind, revision, db)) return result;
  }
  const error = new Error('Exchange is busy. Please retry.');
  error.conflict = true;
  throw error;
}

export async function hostedHandler(kind, req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status, data) => { res.statusCode = status; res.end(JSON.stringify(data)); };
  if (!['GET', 'POST'].includes(req.method)) return reply(405, { error: 'Method not allowed.' });
  try {
    const url = new URL(req.url, 'http://localhost');
    let body;
    if (req.method === 'POST') {
      if (req.body && typeof req.body === 'object') body = req.body;
      else if (typeof req.body === 'string') body = JSON.parse(req.body);
      else {
        let raw = '';
        for await (const chunk of req) {
          raw += chunk;
          if (raw.length > 2_000_000) return reply(413, { error: 'Request too large.' });
        }
        body = JSON.parse(raw);
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { error: 'Invalid request.' });
    }
    const result = await hostedAction(kind, req.method, url.searchParams.get('workspaceId'), body);
    return reply(200, result);
  } catch (error) {
    if (error instanceof SyntaxError) return reply(400, { error: 'Invalid JSON.' });
    if (error.validation) return reply(400, { error: error.message });
    if (error.conflict) return reply(409, { error: error.message });
    if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) return reply(503, { error: 'Database is not configured. Set DATABASE_URL in Vercel.' });
    console.error('Exchange storage unavailable:', error.message);
    return reply(503, { error: 'Exchange storage is unavailable. Check the database connection.' });
  }
}
