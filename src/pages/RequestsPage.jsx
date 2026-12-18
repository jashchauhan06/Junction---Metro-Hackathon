import { useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';
import { CATALOG_PARTS } from '../data/pagesData';
import { matchSuppliers } from '../services/supplierMatching';

/** Manage outgoing & incoming spare-part requests, broadcast SOS, expand radius, and reserve live offers. */
export default function RequestsPage({
  requests,
  onCreateRequest,
  onExpandRadius,
  onReserveOffer,
  onQuoteIncoming,
  onOpenChat,
}) {
  const [tab, setTab] = useState('outgoing'); // 'outgoing' | 'incoming' | 'new'
  const [partCode, setPartCode] = useState('');
  const [partName, setPartName] = useState('');
  const [qty, setQty] = useState(1);
  const [urgency, setUrgency] = useState('SOS Urgent');
  const [deadline, setDeadline] = useState('Need within 45 min');
  const [radiusKm, setRadiusKm] = useState(5);
  const [quotePrices, setQuotePrices] = useState({});

  const outgoing = requests.filter((r) => r.direction === 'outgoing');
  const incoming = requests.filter((r) => r.direction === 'incoming');

  const handleSubmitRequest = (e) => {
    e.preventDefault();
    if (!partCode.trim()) return;
    onCreateRequest({
      partCode: partCode.trim(),
      partName: partName.trim() || 'Industrial Spare Part',
      qty: Number(qty) || 1,
      urgency,
      deadline,
      radiusKm,
    });
    setPartCode('');
    setPartName('');
    setQty(1);
    setTab('outgoing');
  };

  return (
    <div className="space-y-6">
      {/* Top Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('outgoing')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'outgoing' ? 'bg-sidebar text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Outgoing ({outgoing.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('incoming')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              tab === 'incoming' ? 'bg-sidebar text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Incoming SOS ({incoming.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('new')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
              tab === 'new' ? 'bg-brand-500 text-white' : 'text-brand-600 hover:bg-brand-50'
            }`}
          >
            <Icon name="radio" className="w-4 h-4" />
            New SOS / Request
          </button>
        </div>
      </div>

      {/* Outgoing Tab */}
      {tab === 'outgoing' && (
        <div className="space-y-4">
          {outgoing.map((req) => (
            <div
              key={req.id}
              className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PartImage
                    sku={req.partCode}
                    name={req.partName}
                    className="w-11 h-11"
                    iconClassName="w-5 h-5 text-gray-400"
                  />
                  <span className="text-xs font-bold text-gray-400">{req.id}</span>
                  <h3 className="text-lg font-bold text-gray-900">{req.partCode}</h3>
                  <span className="text-sm text-gray-500">{req.partName}{req.targetName ? ' · Requested from '+req.targetName : ''}</span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                      req.urgency === 'SOS Urgent'
                        ? 'bg-red-100 text-red-600'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {req.urgency}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs">
                  <span className="text-gray-500 font-medium">
                    Qty {req.qty} • {req.deadline} • Radius {req.radiusKm} km
                  </span>
                  <button
                    type="button"
                    onClick={() => onExpandRadius(req.id)}
                    className="px-2.5 py-1 rounded-md border border-gray-200 font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Expand +5 km
                  </button>
                  <span className="px-2.5 py-1 rounded-md bg-brand-50 text-brand-600 font-semibold">
                    {req.status}
                  </span>
                </div>
              </div>

              <div className="px-6 py-3">
                {req.offers.length === 0 ? (
                  <div className="space-y-2 py-2">
                    {matchSuppliers(req, CATALOG_PARTS).length ? (
                      <>
                        <p className="text-xs font-semibold text-gray-500">Suggested suppliers · sample inventory, confirmation required</p>
                        {matchSuppliers(req, CATALOG_PARTS).map((supplier) => (
                          <div key={supplier.supplier} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3 text-sm">
                            <span className="font-semibold text-gray-900">{supplier.supplier}</span>
                            <span className="text-gray-600">{supplier.stock} listed · {supplier.distanceKm} km · ~{supplier.etaMin} min</span>
                            <button type="button" onClick={() => onOpenChat?.(supplier.supplier)} className="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold text-gray-700">Contact supplier</button>
                          </div>
                        ))}
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">No exact catalog match with enough stock within {req.radiusKm} km. Try expanding the radius or checking the part number.</p>
                    )}
                  </div>
                ) : (
                  <table className="w-full text-sm">
                    <tbody>
                      {req.offers.map((offer, idx) => (
                        <tr
                          key={offer.id}
                          className={idx === req.offers.length - 1 ? '' : 'border-b border-gray-50'}
                        >
                          <td className="py-2.5 font-semibold text-gray-900 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-green-500" />
                            {offer.supplier}
                            {offer.compatible && (
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-green-50 text-green-700">
                                Spec verified
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 text-gray-500">{offer.distance}</td>
                          <td className="py-2.5 text-green-600 font-semibold">{offer.eta}</td>
                          <td className="py-2.5 font-bold text-gray-900">{offer.price}</td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => onReserveOffer(req.id, offer)}
                              disabled={req.status === 'Reserved'}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                req.status === 'Reserved'
                                  ? 'bg-gray-100 text-gray-500 cursor-default'
                                  : 'bg-brand-500 hover:bg-brand-600 text-white'
                              }`}
                            >
                              {req.status === 'Reserved' ? 'Reserved' : 'Reserve Part'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Incoming Tab */}
      {tab === 'incoming' && (
        <div className="space-y-4">
          {incoming.map((req) => (
            <div
              key={req.id}
              className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <PartImage
                  sku={req.partCode}
                  name={req.partName}
                  className="w-12 h-12"
                  iconClassName="w-5 h-5 text-gray-400"
                />
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-bold text-gray-400">{req.id}</span>
                    <h3 className="text-base font-bold text-gray-900">{req.partCode}</h3>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        req.urgency === 'SOS Urgent'
                          ? 'bg-red-100 text-red-600'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {req.urgency}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-0.5">
                    {req.partName} • Qty {req.qty} • Requested by{' '}
                    <strong>{req.buyer}</strong> ({req.distance})
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {req.deadline} • Your stock: <strong>{req.yourStock} units</strong>
                  </p>
                </div>
              </div>

              {req.quoted ? (
                <span className="px-3.5 py-2 rounded-lg bg-green-50 text-green-700 text-xs font-semibold border border-green-100">
                  Offer sent ({req.quotedPrice})
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Price (e.g. ₹1,400)"
                    value={quotePrices[req.id] || ''}
                    onChange={(e) =>
                      setQuotePrices((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-36 focus:outline-none focus:border-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onQuoteIncoming(req.id, quotePrices[req.id] || '₹1,400')
                    }
                    className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold cursor-pointer"
                  >
                    Confirm &amp; Quote
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New Request / SOS Form */}
      {tab === 'new' && (
        <form onSubmit={handleSubmitRequest} className="bg-white border rounded-xl p-6 space-y-4">
          <h3 className="font-bold">Raise a spare-part request</h3>
          <div className="grid grid-cols-2 gap-4">
            <label>Part code<input required className="w-full border rounded p-2" value={partCode} onChange={e=>setPartCode(e.target.value)} /></label>
            <label>Part name<input className="w-full border rounded p-2" value={partName} onChange={e=>setPartName(e.target.value)} /></label>
            <label>Quantity<input type="number" min="1" required className="w-full border rounded p-2" value={qty} onChange={e=>setQty(e.target.value)} /></label>
            <label>Urgency<select className="w-full border rounded p-2" value={urgency} onChange={e=>setUrgency(e.target.value)}><option>SOS Urgent</option><option>Normal</option></select></label>
            <label>Deadline<input className="w-full border rounded p-2" value={deadline} onChange={e=>setDeadline(e.target.value)} /></label>
            <label>Radius (km)<input type="number" min="1" className="w-full border rounded p-2" value={radiusKm} onChange={e=>setRadiusKm(e.target.value)} /></label>
          </div>
          <button className="bg-brand-500 text-white rounded px-4 py-2">Broadcast request</button>
        </form>
      )}
    </div>
  );
}
