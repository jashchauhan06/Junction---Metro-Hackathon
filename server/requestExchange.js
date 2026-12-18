import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { CATALOG_PARTS, NAGPUR_CITY_NODES } from '../src/data/pagesData.js';
import { PILOT_SUPPLIERS } from '../src/data/pilotDashboard.js';

const normalize = value => String(value ?? '').normalize('NFKC').toUpperCase().replace(/\s+/g, '');
const areas = [ ['Hingna', 'ngp-hingna'], ['Butibori', 'ngp-butibori'], ['MIHAN', 'ngp-mihan'], ['Kalmeshwar', 'ngp-kalmeshwar'], ['Sitabuldi', 'ngp-sitabuldi'] ];
function coordinates(area) {
  const entry = areas.find(([name]) => String(area).toLowerCase().includes(name.toLowerCase()));
  return NAGPUR_CITY_NODES.find(n => n.id === entry?.[1])?.coords;
}
function distanceKm(a, b) {
  if (normalize(a) === normalize(b) && normalize(a)) return 0;
  const p = coordinates(a), q = coordinates(b);
  if (!p || !q) return null;
  const rad = n => n * Math.PI / 180;
  const h = Math.sin(rad(q[0] - p[0]) / 2) ** 2 + Math.cos(rad(p[0])) * Math.cos(rad(q[0])) * Math.sin(rad(q[1] - p[1]) / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(h)) * 10) / 10;
}
function supplierDistance(r, id, ws) {
  const pilot = r.buyerId === 'ws-1' && PILOT_SUPPLIERS.find(s => s.id === id);
  return pilot ? pilot.distanceKm : distanceKm(r.area, ws?.area);
}
export function seedPilot(db) {
  if (db.pilotSeeded || process.env.EXCHANGE_DEMO_DATA === '0') return;
  db.pilotSeeded = true;
  db.pilotStartedAt = new Date().toISOString();
  for (const s of PILOT_SUPPLIERS) {
    if (db.workspaces[s.id]) continue;
    const stock = CATALOG_PARTS.flatMap(p => p.offers.filter(o => o.supplier === s.name)
      .map(o => ({ sku: p.sku, qty: o.stock })));
    db.workspaces[s.id] = { name: s.name, area: 'Hingna MIDC', stock, demo: true };
  }
  for (const [index, part] of [CATALOG_PARTS[0], CATALOG_PARTS[1], CATALOG_PARTS[2]].entries()) {
    const r = { id: `PILOT-REQ-00${index + 1}`, buyerId: 'ws-1', buyerName: db.workspaces['ws-1'].name,
      area: db.workspaces['ws-1'].area, partCode: part.sku, partName: part.name, qty: index === 0 ? 2 : 1,
      radiusKm: 8, urgency: index === 0 ? 'SOS Urgent' : 'Normal', deadline: 'Need within 45 min',
      status: 'Open', offers: [], demo: true, createdAt: new Date(Date.now() - (index + 1) * 60000).toISOString() };
    db.requests.unshift(r);
    for (const o of part.offers) {
      const supplier = PILOT_SUPPLIERS.find(s => s.name === o.supplier);
      if (supplier && eligible(db, r, supplier.id)) {
        exchangeAction(db, { action: 'quote', workspaceId: supplier.id, requestId: r.id, unitPrice: o.price, etaMin: o.etaMin });
      }
    }
  }
}
function available(db, workspaceId, code) {
  const item = db.workspaces[workspaceId]?.stock.find(s => normalize(s.sku) === normalize(code));
  if (!item) return 0;
  const committed = db.requests.filter(r => r.status === 'Accepted' && r.supplierId === workspaceId && normalize(r.partCode) === normalize(code)).reduce((sum, r) => sum + r.qty, 0);
  return Math.max(0, item.qty - committed);
}
function eligible(db, r, id) {
  const ws = db.workspaces[id];
  if (!ws || id === r.buyerId || (r.targetName && normalize(r.targetName) !== normalize(ws.name))) return false;
  const distance = supplierDistance(r, id, ws);
  return distance !== null && distance <= r.radiusKm && available(db, id, r.partCode) >= r.qty;
}
export function view(db, id) {
  return db.requests.flatMap(r => {
    if (r.buyerId === id) return [{ ...r, direction: 'outgoing', offers: r.offers.map(o => ({ ...o, distanceKm: supplierDistance(r, o.supplierId, db.workspaces[o.supplierId]) })) }];
    const ownOffer = r.offers.find(o => o.supplierId === id);
    if (!(r.status === 'Open' && eligible(db, r, id)) && !ownOffer && r.supplierId !== id) return [];
    if (r.status === 'Accepted' && r.supplierId !== id) return [];
    return [{ ...r, direction: 'incoming', buyer: r.buyerName, yourStock: available(db, id, r.partCode),
      quoted: !!ownOffer, quotedPrice: ownOffer ? `₹${ownOffer.unitPrice} / unit` : '',
      offers: ownOffer ? [ownOffer] : [], distanceKm: distanceKm(r.area, db.workspaces[id]?.area) }];
  });
}
const fail = message => { throw new Error(message); };
export function dashboardView(db, id) {
  const workspace = db.workspaces[id];
  const coords = workspace && coordinates(workspace.area);
  if (!coords) return { hub: null, suppliers: [] };
  const hub = { name: workspace.name, coords, area: workspace.area };
  const suppliers = Object.entries(db.workspaces).filter(([key]) => key !== id).flatMap(([key, ws]) => {
    const location = coordinates(ws.area), distance = distanceKm(workspace.area, ws.area);
    if (!location || distance === null) return [];
    const units = ws.stock.reduce((sum, item) => sum + available(db, key, item.sku), 0);
    const pilot = id === 'ws-1' && ws.demo && PILOT_SUPPLIERS.find(s => s.id === key);
    const km = pilot ? pilot.distanceKm : distance;
    return [{ id: key, name: ws.name, area: ws.area, coords: pilot ? pilot.coords : location, distanceKm: km, demo: !!pilot,
      distance: `~${km} km`, publicUnits: units, status: units ? (pilot ? 'Confirmed stock' : 'Published stock') : 'No public stock' }];
  }).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 12);
  return { hub, suppliers, pilotDemo: id === 'ws-1' && !!db.pilotSeeded, pilotStartedAt: db.pilotStartedAt };
}
export function exchangeAction(db, body) {
  const { action, workspaceId: id } = body;
  if (typeof id !== 'string' || !/^[\w-]{1,100}$/.test(id) || ['__proto__', 'constructor', 'prototype'].includes(id)) fail('Invalid workspace.');
  if (action === 'publish') {
    if (!body.name?.trim() || !body.area?.trim() || !Array.isArray(body.stock)) fail('Workspace name, area and stock are required.');
    db.workspaces[id] = { name: body.name.trim().slice(0, 150), area: body.area.trim().slice(0, 150), stock: body.stock
      .filter(s => typeof s.sku === 'string' && s.sku.trim() && Number.isSafeInteger(s.qty) && s.qty > 0)
      .map(s => ({ sku: s.sku.trim().slice(0, 150), qty: s.qty })) };
  } else {
    const ws = db.workspaces[id];
    if (!ws) fail('Publish your workspace first.');
    if (action === 'create') {
      const { partCode, partName, qty, radiusKm, urgency, deadline, targetName, clientKey } = body;
      if (typeof partCode !== 'string' || !partCode.trim() || !Number.isSafeInteger(qty) || qty < 1 || !Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 500) fail('Enter a part code, positive quantity and radius up to 500 km.');
      if (clientKey && db.requests.some(r => r.buyerId === id && r.clientKey === clientKey)) return view(db, id);
      db.requests.unshift({ id: `REQ-${randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase()}`, buyerId: id, buyerName: ws.name, area: ws.area,
        partCode: partCode.trim().slice(0, 150), partName: String(partName || partCode).slice(0, 200), qty, radiusKm,
        urgency: urgency === 'SOS Urgent' ? urgency : 'Normal', deadline: String(deadline || '').slice(0, 100),
        targetName: String(targetName || '').slice(0, 150), clientKey, status: 'Open', offers: [], createdAt: new Date().toISOString() });
      const created = db.requests[0];
      if (id === 'ws-1' && db.pilotSeeded) {
        for (const supplier of PILOT_SUPPLIERS) {
          if (!db.workspaces[supplier.id]?.demo || !eligible(db, created, supplier.id)) continue;
          const part = CATALOG_PARTS.find(p => normalize(p.sku) === normalize(partCode));
          const offer = part?.offers.find(o => o.supplier === supplier.name);
          if (offer) exchangeAction(db, { action: 'quote', workspaceId: supplier.id, requestId: created.id, unitPrice: offer.price, etaMin: offer.etaMin });
        }
      }
    } else {
      const r = db.requests.find(r => r.id === body.requestId);
      if (!r) fail('Request not found.');
      if (action === 'quote') {
        if (r.status !== 'Open' || !eligible(db, r, id)) fail('Request is closed or stock is unavailable.');
        const price = Number(body.unitPrice), eta = Number(body.etaMin);
        if (!Number.isFinite(price) || price <= 0 || !Number.isSafeInteger(eta) || eta < 1) fail('Enter a positive unit price and ETA in minutes.');
        const offer = { id, supplierId: id, supplier: ws.name, unitPrice: price, etaMin: eta, price: `₹${price.toLocaleString('en-IN')}`,
          eta: `${eta} min`, distanceKm: supplierDistance(r, id, ws), ...(ws.demo ? { demo: true } : {}) };
        r.offers = [...r.offers.filter(o => o.supplierId !== id), offer];
      } else {
        if (action === 'complete') {
          if (r.status !== 'Accepted' || r.supplierId !== id) fail('Only the selected supplier can complete this request.');
          r.status = 'Completed'; r.completedAt = new Date().toISOString();
        } else if (action === 'cancel' && r.status === 'Accepted' && [r.buyerId, r.supplierId].includes(id)) {
          r.status = 'Cancelled';
        } else {
          if (r.buyerId !== id || r.status !== 'Open') fail('Only the buyer can change an open request.');
          if (action === 'expand') r.radiusKm = Math.min(500, r.radiusKm + 5);
          else if (action === 'cancel') r.status = 'Cancelled';
          else if (action === 'accept') {
            const offer = r.offers.find(o => o.supplierId === body.supplierId);
            if (!offer || !eligible(db, r, offer.supplierId)) fail('This offer is no longer available.');
            r.status = 'Accepted'; r.supplierId = offer.supplierId; r.acceptedOffer = offer; r.acceptedAt = new Date().toISOString();
          } else fail('Unknown action.');
        }
      }
    }
  }
  return view(db, id);
}

export function requestExchangePlugin() {
  const dir = resolve(process.env.EXCHANGE_DATA_DIR || '.data');
  const file = resolve(dir, 'request-exchange.json');
  function middleware(req, res, next) {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname !== '/api/exchange') return next();
    const reply = (status, data) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(data)); };
    const load = () => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return { workspaces: {}, requests: [] }; throw e; } };
    if (req.method === 'GET') {
      try { const db = load(), id = url.searchParams.get('workspaceId'); return reply(200, { requests: view(db, id), dashboard: dashboardView(db, id) }); } catch { return reply(500, { error: 'Could not read exchange data.' }); }
    }
    if (req.method !== 'POST') return reply(405, { error: 'Method not allowed.' });
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 2_000_000) req.destroy(); });
    req.on('end', () => {
      try {
        const body = JSON.parse(raw), db = load();
        if (body.action === 'publish' && body.workspaceId === 'ws-1') {
          // Initialize the primary workspace before creating the pilot records.
          exchangeAction(db, body);
          seedPilot(db);
        }
        const requests = exchangeAction(db, body);
        mkdirSync(dir, { recursive: true }); writeFileSync(`${file}.tmp`, JSON.stringify(db)); renameSync(`${file}.tmp`, file);
        reply(200, { requests, dashboard: dashboardView(db, body.workspaceId) });
      } catch (e) { reply(400, { error: e.message || 'Request failed.' }); }
    });
  }
  return { name: 'request-exchange', configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); } };
}
