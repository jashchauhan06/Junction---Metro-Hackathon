import { useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';
import { useBorrowExchange } from '../services/useBorrowExchange';

const input = 'mt-1 w-full min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm';
const primary = 'rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-50';
const secondary = 'rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50';
function futureDate() {
  const date = new Date(); date.setDate(date.getDate() + 2);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
function displayDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T12:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : value;
}

export default function BorrowExchangePage({ user }) {
  const { listings, agreements, ready, error: connectionError, action } = useBorrowExchange(user);
  const [tab, setTab] = useState('agreements');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);
  const [dueDate, setDueDate] = useState(futureDate);
  const [form, setForm] = useState({ partCode: '', partName: '', counterparty: '', mode: 'Borrow & Return', dueDate: futureDate() });
  const [filter, setFilter] = useState('All');
  const available = listings.filter(l => l.ownerId !== user.workspaceId && !l.reserved);
  const mine = listings.filter(l => l.ownerId === user.workspaceId && l.available);
  const field = (key, value) => setForm(prev => ({ ...prev, [key]: value }));
  async function run(type, fields, message) {
    setBusy(true); setError(''); setNotice('');
    try { await action(type, fields); setNotice(message); return true; }
    catch (e) { setError(e.message || 'Could not complete the action.'); return false; }
    finally { setBusy(false); }
  }
  function changeTab(value) {
    setTab(value); setSelected(null); setError(''); setNotice('');
  }
  async function submitForm(e) {
    e.preventDefault();
    const listing = tab === 'list';
    if (await run(listing ? 'list' : 'manual', form, listing ? 'Listing published.' : 'Agreement created.')) {
      setForm({ partCode: '', partName: '', counterparty: '', mode: 'Borrow & Return', dueDate: futureDate() });
      setTab(listing ? 'pool' : 'agreements');
    }
  }
  async function request(e) {
    e.preventDefault();
    if (await run('request', { listingId: selected, dueDate }, 'Borrow request recorded.')) {
      setSelected(null); setTab('agreements');
    }
  }
  const act = (type, id, message) => run(type, { agreementId: id }, message);
  return <div className="space-y-5">
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="Borrow exchange views">
      {[['agreements', `Agreements (${agreements.length})`], ['pool', `Available to Borrow (${available.length})`],
        ['new', 'New Agreement'], ['list', 'List an Item']].map(([key, label]) =>
        <button key={key} role="tab" aria-selected={tab === key} onClick={() => changeTab(key)}
          className={tab === key ? primary : secondary}>{label}</button>)}
    </div>
    {(connectionError || error) && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error || connectionError}</p>}
    {notice && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{notice}</p>}
    {!ready && <p role="status" className="text-sm text-gray-500">Connecting to borrow exchange…</p>}
    {tab === 'agreements' && <>
      <div className="flex flex-wrap gap-2">{['All', 'Pending', 'Active', 'Return requested', 'Returned'].map(s =>
        <button key={s} onClick={() => setFilter(s)} className={filter === s ? primary : secondary}>{s}</button>)}</div>
      {!agreements.filter(a => filter === 'All' || a.status === filter).length && ready && <p className="rounded-xl bg-white p-6 text-sm text-gray-500">No agreements in this view.</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {agreements.filter(a => filter === 'All' || a.status === filter).map(a => <article key={a.id} className="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold text-gray-500">{a.id}</span>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-600">{a.status}{a.demo ? ' · Pilot' : ''}</span></div>
          <div className="flex items-start gap-3"><PartImage sku={a.partCode} name={a.partName} className="h-12 w-12 shrink-0" />
            <div className="min-w-0"><h3 className="break-words font-bold">{a.partCode}</h3><p className="text-sm text-gray-600">{a.partName}</p></div></div>
          <dl className="space-y-2 rounded-lg bg-gray-50 p-3 text-sm">
            {[['Mode', a.mode], ['Partner', (a.role === 'Supplied by you' && a.borrower) || a.counterparty], ['Due date', displayDate(a.dueDate)], ['Role', a.role]].map(([label, value]) =>
              <div key={label} className="flex flex-wrap justify-between gap-2"><dt className="text-gray-500">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
          </dl>
          <div className="flex flex-wrap gap-2">
            {a.status === 'Pending' && a.role === 'Supplied by you' && <>
              <button disabled={busy} className={primary} onClick={() => act('approve', a.id, 'Request approved.')}>Approve</button>
              <button disabled={busy} className={secondary} onClick={() => act('decline', a.id, 'Request declined.')}>Decline</button></>}
            {a.status === 'Pending' && a.role === 'Borrowed by you' && <button disabled={busy} className={secondary} onClick={() => act('cancel', a.id, 'Request cancelled.')}>Cancel request</button>}
            {a.status === 'Active' && (a.role === 'Borrowed by you' || a.manual) && <button disabled={busy} className={primary}
              onClick={() => act('return', a.id, a.demo || a.manual ? 'Return recorded.' : 'Return requested from supplier.')}>
              {a.demo || a.manual ? 'Confirm Return / Replaced' : 'Request Return / Replacement'}</button>}
            {a.status === 'Return requested' && a.role === 'Supplied by you' && <button disabled={busy} className={primary}
              onClick={() => act('confirmReturn', a.id, 'Return confirmed.')}>Confirm Return / Replaced</button>}
          </div>
        </article>)}
      </div>
    </>}
    {tab === 'pool' && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {!available.length && <p className="rounded-xl bg-white p-6 text-sm text-gray-500">No items currently available.</p>}
      {available.map(l => <article key={l.id} className="space-y-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3"><PartImage sku={l.partCode} name={l.partName} className="h-12 w-12 shrink-0" />
          <div className="min-w-0"><p className="text-xs font-semibold text-brand-600">{l.mode}{l.demo ? ' · Pilot' : ''}</p>
            <h3 className="break-words font-bold">{l.partCode}</h3><p className="text-sm text-gray-600">{l.partName}</p>
            <p className="text-xs text-gray-500">{l.owner} · {l.distance}</p></div></div>
        {selected === l.id ? <form onSubmit={request} className="space-y-2">
          <label className="text-sm font-semibold">Due date<input type="date" required min={today()} value={dueDate} onChange={e => setDueDate(e.target.value)} className={input} /></label>
          <div className="flex flex-wrap gap-2"><button disabled={busy} className={primary}>Send request</button>
            <button type="button" className={secondary} onClick={() => setSelected(null)}>Cancel</button></div>
        </form> : <button className={primary} disabled={!ready} onClick={() => { setSelected(l.id); setDueDate(futureDate()); }}>Request Borrow</button>}
      </article>)}
      {mine.map(l => <article key={l.id} className="space-y-2 rounded-xl border border-gray-200 bg-white p-5">
        <p className="text-xs font-semibold text-gray-500">Your listing · {l.reserved ? 'On loan' : 'Published'}</p>
        <h3 className="font-bold">{l.partCode}</h3><p className="text-sm">{l.partName}</p>
        <button disabled={busy || l.reserved} className={secondary} onClick={async () => {
          setBusy(true); setError(''); try { await action('withdraw', { listingId: l.id }); setNotice('Listing withdrawn.'); }
          catch (e) { setError(e.message); } finally { setBusy(false); }
        }}>Withdraw listing</button>
      </article>)}
    </div>}
    {['new', 'list'].includes(tab) && <form onSubmit={submitForm} className="max-w-xl space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h3 className="text-lg font-bold">{tab === 'list' ? 'Publish a borrowable item' : 'Record an external agreement'}</h3>
      <p className="text-sm text-gray-500">{tab === 'list' ? 'Other workspaces can request this item.' : 'Record an agreement already arranged with a partner.'}</p>
      <label className="block text-sm font-semibold">Part / tool code<input required className={input} value={form.partCode} onChange={e => field('partCode', e.target.value)} /></label>
      <label className="block text-sm font-semibold">Description<input required className={input} value={form.partName} onChange={e => field('partName', e.target.value)} /></label>
      <label className="block text-sm font-semibold">Mode<select className={input} value={form.mode} onChange={e => field('mode', e.target.value)}>
        <option>Borrow &amp; Return</option><option>Take Now, Replace Later</option></select></label>
      {tab === 'new' && <><label className="block text-sm font-semibold">Partner<input required className={input} value={form.counterparty} onChange={e => field('counterparty', e.target.value)} /></label>
        <label className="block text-sm font-semibold">Due date<input required type="date" min={today()} className={input} value={form.dueDate} onChange={e => field('dueDate', e.target.value)} /></label></>}
      <button disabled={busy || !ready} className={primary}>{tab === 'list' ? 'Publish listing' : 'Create Agreement'}</button>
    </form>}
  </div>;
}
