import { useEffect, useState } from 'react';
import Icon from './Icon';
import PartImage from './PartImage';

function remaining(request, now) {
  const minutes = String(request?.deadline || '').match(/(\d+)\s*(?:min|minute)/i)?.[1];
  if (!minutes || !request.createdAt) return null;
  const seconds = Math.max(0, Math.ceil((Date.parse(request.createdAt) + Number(minutes) * 60000 - now) / 1000));
  if (!Number.isFinite(seconds)) return null;
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}

export default function LiveRequestCard({ requests, onOpenRequests, onRaiseSos, onAccept }) {
  const open = requests.filter(r => r.direction === 'outgoing' && r.status === 'Open');
  const [requestId, setRequestId] = useState('');
  const request = open.find(r => r.id === requestId) || [...open].sort((a, b) => Number(b.urgency === 'SOS Urgent') - Number(a.urgency === 'SOS Urgent'))[0];
  const [selected, setSelected] = useState('');
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const offers = [...(request?.offers || [])].sort((a, b) => a.etaMin - b.etaMin);
  const selectedId = offers.some(o => o.supplierId === selected) ? selected : offers[0]?.supplierId;
  const countdown = remaining(request, now);
  async function accept() {
    if (!request || !selectedId) return;
    setBusy(true); setError('');
    try { await onAccept(request.id, selectedId); } catch (e) { setError(e.message || 'Could not accept quote.'); }
    finally { setBusy(false); }
  }
  return <section className="min-w-0 col-span-full flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm xl:col-span-7">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-6 py-4"><div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 rounded-full bg-brand-500" /><h2 className="text-lg font-bold">Live request</h2>
      {request?.urgency === 'SOS Urgent' && <span className="rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-700">Urgent</span>}
      {request?.demo && <span className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-600">Pilot</span>}</div>
      <button onClick={onOpenRequests} className="text-xs font-semibold text-brand-600">All requests ({open.length})</button></div>
    {request ? <><div className="flex-1 space-y-5 p-6">
      {open.length > 1 && <select aria-label="Select live request" value={request.id} onChange={e => { setRequestId(e.target.value); setSelected(''); setError(''); }} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
        {open.map(r => <option key={r.id} value={r.id}>{r.partCode} · {r.id}</option>)}</select>}
      <div className="flex flex-wrap items-start gap-4"><PartImage sku={request.partCode} name={request.partName} className="h-24 w-24" />
        <div className="flex-1"><h3 className="text-xl font-bold">{request.partCode}</h3><p className="text-sm text-gray-600">{request.partName}</p>
          <p className="mt-2 text-sm text-gray-700">Quantity {request.qty} · {request.deadline}</p></div>
        {countdown && <div className="rounded-lg bg-brand-50 px-3 py-2 text-center"><div className="text-xs text-gray-500">SLA remaining</div><strong className="text-brand-600 tabular-nums">{countdown}</strong></div>}
      </div>
      {offers.length ? <div className="live-offers"><table className="w-full text-left text-sm"><thead className="text-xs text-gray-500"><tr>{['Supplier', 'Distance', 'Arrival', 'Unit price', 'Select'].map(h => <th key={h} className="pb-2 pr-2">{h}</th>)}</tr></thead>
        <tbody>{offers.map(o => <tr key={o.supplierId} className="border-t border-gray-100"><td className="py-3 pr-2 font-semibold">{o.supplier}</td><td className="pr-2" data-label="Distance">~{o.distanceKm ?? '—'} km</td><td className="pr-2" data-label="Arrival">{o.eta}</td><td className="pr-2" data-label="Unit price">{o.price}</td>
          <td><input type="radio" name={`offer-${request.id}`} aria-label={`Select ${o.supplier}`} checked={selectedId === o.supplierId} onChange={() => setSelected(o.supplierId)} /></td></tr>)}</tbody></table></div> : <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">Waiting for supplier quotes.</p>}
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </div><div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-6 py-4"><span className="text-sm text-gray-500">{offers.length} offers received</span>
      <button disabled={!selectedId || busy} onClick={accept} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Accept quote</button></div></> :
      <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"><Icon name="radio" className="h-8 w-8 text-gray-400" />
        <p className="text-sm text-gray-500">No open requests in this workspace.</p><button onClick={onRaiseSos} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white">Raise SOS</button></div>}
  </section>;
}
