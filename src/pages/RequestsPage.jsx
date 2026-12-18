import { useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';

const button = 'rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50';
const primary = 'rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-600 disabled:opacity-50';

export default function RequestsPage({ requests, ready, connectionError, onCreateRequest, onAction }) {
  const [tab, setTab] = useState('outgoing');
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ partCode: '', partName: '', qty: 1, urgency: 'SOS Urgent', deadline: 'Need within 45 min', radiusKm: 5 });
  const [quotes, setQuotes] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const outgoing = requests.filter(r => r.direction === 'outgoing');
  const incoming = requests.filter(r => r.direction === 'incoming');
  const list = (tab === 'incoming' ? incoming : outgoing).filter(r => (filter === 'All' || r.status === filter) &&
    `${r.id} ${r.partCode} ${r.partName} ${r.buyerName}`.toLowerCase().includes(query.trim().toLowerCase()));
  const field = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  async function run(key, task) {
    setBusy(key); setError('');
    try { const message = await task(); if (message) setError(message); return !message; }
    catch (e) { setError(e.message || 'Request failed.'); return false; }
    finally { setBusy(''); }
  }
  async function submit(e) {
    e.preventDefault();
    const ok = await run('create', () => onCreateRequest({ ...form, partCode: form.partCode.trim(), qty: Number(form.qty), radiusKm: Number(form.radiusKm) }));
    if (ok) { setForm(prev => ({ ...prev, partCode: '', partName: '', qty: 1 })); setTab('outgoing'); setFilter('All'); setQuery(''); }
  }
  const updateQuote = (id, key, value) => setQuotes(prev => ({ ...prev, [id]: { ...prev[id], [key]: value } }));
  const act = (type, requestId, fields = {}) => run(requestId, () => onAction(type, { requestId, ...fields }));
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
        {[['outgoing', `Outgoing (${outgoing.length})`], ['incoming', `Incoming SOS (${incoming.length})`], ['new', 'New SOS / Request']].map(([key, label]) =>
          <button key={key} onClick={() => { setTab(key); setError(''); setFilter('All'); setQuery(''); }} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === key ? 'bg-sidebar text-white' : 'text-gray-600 hover:bg-gray-50'}`}>{label}</button>)}
      </div>
      <span className="text-xs text-gray-500">{connectionError ? 'Exchange offline' : ready ? 'Exchange connected · refreshes automatically' : 'Connecting to exchange…'}</span>
    </div>
    {(connectionError || error) && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error || connectionError}</p>}
    {tab === 'new' ? <form onSubmit={submit} className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-bold">Raise a spare-part request</h2>
      <p className="text-sm text-gray-500">Matching workspaces with public stock inside the selected area radius can respond.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label>Part code<input required value={form.partCode} onChange={e => field('partCode', e.target.value)} className="mt-1 w-full rounded border p-2" /></label>
        <label>Part name<input value={form.partName} onChange={e => field('partName', e.target.value)} className="mt-1 w-full rounded border p-2" /></label>
        <label>Quantity<input type="number" min="1" step="1" required value={form.qty} onChange={e => field('qty', e.target.value)} className="mt-1 w-full rounded border p-2" /></label>
        <label>Urgency<select value={form.urgency} onChange={e => field('urgency', e.target.value)} className="mt-1 w-full rounded border p-2"><option>SOS Urgent</option><option>Normal</option></select></label>
        <label>Deadline<input required value={form.deadline} onChange={e => field('deadline', e.target.value)} className="mt-1 w-full rounded border p-2" /></label>
        <label>Radius (km)<input type="number" min="1" max="500" required value={form.radiusKm} onChange={e => field('radiusKm', e.target.value)} className="mt-1 w-full rounded border p-2" /></label>
      </div><button disabled={!!busy || !ready} className={primary}>Broadcast request</button>
    </form> : <>
      <div className="flex flex-wrap gap-3 rounded-xl border border-gray-200 bg-white p-4">
        <input aria-label="Search requests" placeholder="Search part or request…" value={query} onChange={e => setQuery(e.target.value)} className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <select aria-label="Request status" value={filter} onChange={e => setFilter(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
          {['All', 'Open', 'Accepted', 'Completed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>
      {!list.length && <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">{!ready ? 'Waiting for the exchange.' : tab === 'incoming' ? 'No matching incoming requests. Public inventory and radius determine eligibility.' : 'No outgoing requests match. Create a request to get started.'}</p>}
      {list.map(r => <article key={r.id} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-3">
          <PartImage sku={r.partCode} name={r.partName} className="h-11 w-11" />
          <div><div className="text-xs text-gray-400">{r.id}</div><h3 className="font-bold text-gray-900">{r.partCode}</h3><p className="text-sm text-gray-600">{r.partName}</p></div>
        </div><span className="rounded-md bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">{r.status}</span></div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-600"><span>Qty {r.qty}</span><span>{r.urgency}</span><span>{r.deadline}</span><span>Radius {r.radiusKm} km</span>
          {tab === 'incoming' && <span>Buyer · {r.buyerName} · {r.distanceKm ?? 'Unknown'} km estimated</span>}
        </div>
        {tab === 'outgoing' && r.status === 'Open' && <div className="flex flex-wrap gap-2">
          <button disabled={!!busy || r.radiusKm >= 500} onClick={() => act('expand', r.id)} className={button}>Expand +5 km</button>
          <button disabled={!!busy} onClick={() => { if (window.confirm('Cancel this request?')) act('cancel', r.id); }} className={button}>Cancel request</button>
        </div>}
        {tab === 'outgoing' && <div className="space-y-2 border-t border-gray-100 pt-3">
          <h4 className="text-sm font-semibold">Supplier quotes ({r.offers.length})</h4>
          {!r.offers.length && <p className="text-sm text-gray-500">Waiting for a matching supplier to quote.</p>}
          {[...r.offers].sort((a, b) => a.etaMin - b.etaMin).map(o => <div key={o.supplierId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 p-3 text-sm">
            <div><div className="font-semibold">{o.supplier}</div><div className="text-xs text-gray-500">{o.price} / unit · {o.eta} · {o.distanceKm ?? 'Unknown'} km estimated</div></div>
            {r.status === 'Open' && <button disabled={!!busy} onClick={() => act('accept', r.id, { supplierId: o.supplierId })} className={primary}>Accept quote</button>}
            {r.supplierId === o.supplierId && <span className="text-xs font-semibold text-green-700">Selected</span>}
          </div>)}
        </div>}
        {tab === 'incoming' && r.status === 'Open' && <div className="space-y-3 border-t border-gray-100 pt-3">
          <p className="text-xs text-gray-500">Available public stock: {r.yourStock} units {r.quoted && `· Current quote ${r.quotedPrice}`}</p>
          <div className="flex flex-wrap items-center gap-2">
            <input aria-label="Unit price" type="number" min="0.01" step="0.01" placeholder="Unit price ₹" value={quotes[r.id]?.price ?? ''} onChange={e => updateQuote(r.id, 'price', e.target.value)} className="w-32 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <input aria-label="ETA minutes" type="number" min="1" step="1" placeholder="ETA (min)" value={quotes[r.id]?.eta ?? ''} onChange={e => updateQuote(r.id, 'eta', e.target.value)} className="w-28 rounded-lg border border-gray-300 px-3 py-2 text-sm" />
            <button disabled={!!busy} onClick={() => act('quote', r.id, { unitPrice: Number(quotes[r.id]?.price), etaMin: Number(quotes[r.id]?.eta) })} className={primary}>{r.quoted ? 'Update quote' : 'Send quote'}</button>
          </div>
        </div>}
        {['Accepted', 'Completed'].includes(r.status) && <p className="text-sm font-semibold text-green-700"><Icon name="check-circle-2" className="mr-1 inline h-4 w-4" />{r.status === 'Completed' ? 'Supplier handover completed' : 'Quote accepted · track the order in Orders'}</p>}
      </article>)}
    </>}
  </div>;
}
