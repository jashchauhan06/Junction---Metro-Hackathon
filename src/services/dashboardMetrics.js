import { PILOT_ACTIVITY, PILOT_SNAPSHOT } from '../data/pilotDashboard.js';
import { INITIAL_INVENTORY } from '../data/pagesData.js';

const dayKey = date => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
export function dashboardMetrics({ requests, inventory, orders, notifications, pilotDemo = false, pilotStartedAt }, now = new Date()) {
  const outgoing = requests.filter(r => r.direction === 'outgoing');
  const open = outgoing.filter(r => r.status === 'Open');
  let units = inventory.reduce((sum, item) => sum + item.qty, 0);
  let categories = Object.entries(inventory.reduce((counts, item) => {
    const category = item.category || 'Other'; counts[category] = (counts[category] || 0) + item.qty; return counts;
  }, {})).sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }));
  let categoryCount = categories.length;
  if (pilotDemo) {
    const baseline = new Map(PILOT_SNAPSHOT.categories.map(c => [c.label, c.count]));
    const initial = new Map();
    for (const item of INITIAL_INVENTORY) initial.set(item.category, (initial.get(item.category) || 0) + item.qty);
    const current = new Map(categories.map(c => [c.label, c.count]));
    for (const label of new Set([...initial.keys(), ...current.keys()])) {
      baseline.set(label, Math.max(0, (baseline.get(label) || 0) + (current.get(label) || 0) - (initial.get(label) || 0)));
    }
    units = Math.max(0, PILOT_SNAPSHOT.units + units - INITIAL_INVENTORY.reduce((n, i) => n + i.qty, 0));
    categoryCount = 86 + [...current.keys()].filter(k => !initial.has(k)).length;
    categories = [...baseline].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
  }
  const accepted = outgoing.filter(r => r.acceptedAt && r.createdAt && Number.isFinite(Date.parse(r.acceptedAt) - Date.parse(r.createdAt)));
  const minutes = accepted.map(r => Math.max(0, (Date.parse(r.acceptedAt) - Date.parse(r.createdAt)) / 60000));
  const month = `${now.getFullYear()}-${now.getMonth()}`;
  const comparisons = accepted.filter(r => { const d = new Date(r.acceptedAt); return `${d.getFullYear()}-${d.getMonth()}` === month && r.offers?.length > 1 && r.acceptedOffer; });
  const savings = comparisons.reduce((sum, r) => sum + Math.max(0, Math.max(...r.offers.map(o => o.unitPrice)) - r.acceptedOffer.unitPrice) * r.qty, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now); date.setDate(date.getDate() - (6 - i));
    const key = dayKey(date);
    const sampleDay = pilotDemo && pilotStartedAt ? Math.round((new Date(dayKeyToDate(pilotStartedAt)) - new Date(dayKeyToDate(date))) / 86400000) : -1;
    const sample = sampleDay >= 0 && sampleDay < 7 ? PILOT_SNAPSHOT.days[6 - sampleDay] : null;
    return { label: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      requests: (sample?.requests || 0) + outgoing.filter(r => !r.demo && r.createdAt && dayKey(new Date(r.createdAt)) === key).length,
      fulfilled: (sample?.fulfilled || 0) + outgoing.filter(r => !r.demo && r.completedAt && dayKey(new Date(r.completedAt)) === key).length };
  });
  const events = [
    ...(pilotDemo && pilotStartedAt ? PILOT_ACTIVITY.map((e, i) => ({
      id: `pilot-activity-${i}`, text: `Pilot · ${e.text}`, tone: e.tone,
      at: new Date(Date.parse(pilotStartedAt) - e.minutesAgo * 60000).toISOString(),
    })) : []),
    ...requests.flatMap(r => [
      ...(r.createdAt ? [{ id: `${r.id}-created`, text: `${r.direction === 'incoming' ? 'Incoming' : 'Created'} request for ${r.partCode}`, at: r.createdAt, tone: 'brand' }] : []),
      ...(r.acceptedAt ? [{ id: `${r.id}-accepted`, text: `Quote accepted for ${r.partCode}`, at: r.acceptedAt, tone: 'green' }] : []),
      ...(r.completedAt ? [{ id: `${r.id}-completed`, text: `Handover completed for ${r.partCode}`, at: r.completedAt, tone: 'green' }] : []),
    ]),
    ...inventory.filter(i => i.updatedAt).map(i => ({ id: `stock-${i.id}`, text: `${i.freshness}: ${i.sku}`, at: i.updatedAt, tone: i.qty <= i.reserveMin ? 'amber' : 'green' })),
    ...orders.filter(o => o.createdAt).map(o => ({ id: o.id, text: `${o.type === 'sale' ? 'Sale' : 'Purchase'} ${o.id} · ${o.partCode}`, at: o.createdAt, tone: 'brand' })),
    ...notifications.filter(n => n.createdAt).map(n => ({ id: n.id, text: n.title, at: n.createdAt, tone: 'brand' })),
  ].filter(e => Number.isFinite(new Date(e.at).getTime())).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6);
  return { open: open.length, urgent: open.filter(r => r.urgency === 'SOS Urgent').length, units, categories, categoryCount, pilotDemo,
    averageMinutes: minutes.length ? Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length) : pilotDemo ? PILOT_SNAPSHOT.averageMinutes : null,
    savings: comparisons.length || pilotDemo ? savings + (pilotDemo ? PILOT_SNAPSHOT.savings : 0) : null, days, events };
}

function dayKeyToDate(value) {
  const date = new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}
