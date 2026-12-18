import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { BORROW_POOL, INITIAL_BORROW_AGREEMENTS } from '../src/data/pagesData.js';

const fail = message => { throw new Error(message); };
const clean = value => String(value || '').trim().slice(0, 150);
const validId = id => typeof id === 'string' && /^[\w-]{1,100}$/.test(id);
export function initialBorrowData() {
  return {
    listings: BORROW_POOL.map(p => ({ ...p, ownerId: `pilot-${p.id}`, demo: true, available: true })),
    agreements: INITIAL_BORROW_AGREEMENTS.map(a => ({ ...a, workspaceId: 'ws-1', manual: true, demo: true })),
  };
}
export function borrowView(db, id) {
  return {
    listings: db.listings.filter(l => l.available || l.ownerId === id).map(l => ({
      ...l, reserved: db.agreements.some(a => a.listingId === l.id && ['Active', 'Return requested'].includes(a.status)),
    })),
    agreements: db.agreements.filter(a => a.workspaceId === id || a.ownerId === id).map(a => ({
      ...a, role: a.manual && a.role ? a.role : a.ownerId === id ? 'Supplied by you' : 'Borrowed by you',
    })),
  };
}
export function borrowAction(db, body) {
  const { workspaceId: id, action } = body;
  if (!validId(id)) fail('Invalid workspace.');
  const name = clean(body.workspaceName) || id;
  const now = new Date().toISOString();
  if (action === 'list' || action === 'manual') {
    const partCode = clean(body.partCode), partName = clean(body.partName);
    const mode = clean(body.mode);
    if (!partCode || !partName || !['Borrow & Return', 'Take Now, Replace Later'].includes(mode)) fail('Enter a part, description and valid mode.');
    if (action === 'list') {
      db.listings.unshift({ id: randomUUID(), partCode, partName, mode, owner: name, ownerId: id, distance: 'Workspace listing', available: true, createdAt: now });
    } else {
      const dueDate = clean(body.dueDate), counterparty = clean(body.counterparty);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !counterparty) fail('Enter a partner and due date.');
      db.agreements.unshift({ id: `BRW-${randomUUID().slice(0, 8).toUpperCase()}`, workspaceId: id, partCode, partName, mode,
        counterparty, dueDate, status: 'Active', manual: true, createdAt: now });
    }
  } else if (action === 'request') {
    const l = db.listings.find(x => x.id === body.listingId);
    if (!l?.available || l.ownerId === id) fail('Listing is unavailable.');
    const dueDate = clean(body.dueDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || dueDate < now.slice(0, 10)) fail('Choose a valid future due date.');
    if (db.agreements.some(a => a.listingId === l.id && (['Active', 'Return requested'].includes(a.status) || (a.workspaceId === id && a.status === 'Pending')))) fail('This item already has an active or pending request.');
    db.agreements.unshift({ id: `BRW-${randomUUID().slice(0, 8).toUpperCase()}`, listingId: l.id, workspaceId: id, borrower: name,
      ownerId: l.ownerId, counterparty: l.owner, partCode: l.partCode, partName: l.partName, mode: l.mode, dueDate,
      status: l.demo ? 'Active' : 'Pending', demo: !!l.demo, createdAt: now });
  } else if (action === 'withdraw') {
    const l = db.listings.find(x => x.id === body.listingId);
    if (!l || l.ownerId !== id) fail('Listing not found.');
    if (db.agreements.some(a => a.listingId === l.id && ['Pending', 'Active', 'Return requested'].includes(a.status))) fail('Resolve requests before withdrawing.');
    l.available = false;
  } else {
    const a = db.agreements.find(x => x.id === body.agreementId);
    if (!a || ![a.workspaceId, a.ownerId].includes(id)) fail('Agreement not found.');
    if (['approve', 'decline'].includes(action) && a.ownerId === id && a.status === 'Pending') {
      if (action === 'approve' && db.agreements.some(x => x.id !== a.id && x.listingId === a.listingId && ['Active', 'Return requested'].includes(x.status))) fail('Item already on loan.');
      a.status = action === 'approve' ? 'Active' : 'Declined';
    } else if (action === 'return' && a.workspaceId === id && a.status === 'Active') {
      a.status = a.manual || a.demo ? 'Returned' : 'Return requested';
    } else if (action === 'confirmReturn' && a.ownerId === id && a.status === 'Return requested') {
      a.status = 'Returned';
    } else if (action === 'cancel' && a.workspaceId === id && a.status === 'Pending') {
      a.status = 'Cancelled';
    } else fail('This action is unavailable for the agreement.');
    a.updatedAt = now;
  }
  return borrowView(db, id);
}

export function borrowExchangePlugin() {
  const dir = resolve(process.env.EXCHANGE_DATA_DIR || '.data');
  const file = resolve(dir, 'borrow-exchange.json');
  function middleware(req, res, next) {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/api/borrow') return next();
    const reply = (code, data) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)); };
    const load = () => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return initialBorrowData(); throw e; } };
    if (req.method === 'GET') {
      try { return reply(200, borrowView(load(), url.searchParams.get('workspaceId'))); }
      catch { return reply(500, { error: 'Could not load borrow exchange.' }); }
    }
    if (req.method !== 'POST') return reply(405, { error: 'Method not allowed.' });
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 100000) req.destroy(); });
    req.on('end', () => {
      try {
        const db = load(), result = borrowAction(db, JSON.parse(raw));
        mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.tmp`, JSON.stringify(db)); renameSync(`${file}.tmp`, file);
        reply(200, result);
      } catch (e) { reply(400, { error: e.message || 'Borrow exchange failed.' }); }
    });
  }
  return { name: 'borrow-exchange', configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); } };
}
