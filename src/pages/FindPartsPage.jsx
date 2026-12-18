import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';
import { CATALOG_PARTS } from '../data/pagesData';

const CATEGORIES = ['All', 'Bearings', 'Sensors', 'Valves', 'Belts', 'Seals'];

/** Hyperlocal part search with AI image identification, compatibility chips, and supplier comparison. */
export default function FindPartsPage({ onReserveOffer, onOpenChat, workspaceStock = [] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState('eta'); // 'eta' | 'price' | 'distance'
  const [aiImageScanned, setAiImageScanned] = useState(false);
  const [reservedKey, setReservedKey] = useState(null);
  const publicMatches = workspaceStock.filter(item =>
    (category === 'All' || item.category === category) &&
    `${item.sku} ${item.name} ${item.workspace}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  const filteredParts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOG_PARTS.filter((part) => {
      const matchesCat = category === 'All' || part.category === category;
      const matchesQuery =
        !q ||
        part.sku.toLowerCase().includes(q) ||
        part.name.toLowerCase().includes(q) ||
        part.brand.toLowerCase().includes(q) ||
        part.specs.toLowerCase().includes(q) ||
        part.compatibleWith.some((c) => c.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    }).map((part) => ({
      ...part,
      offers: [...part.offers].sort((a, b) => {
        if (sortBy === 'price') return a.price - b.price;
        if (sortBy === 'distance') return a.distanceKm - b.distanceKm;
        return a.etaMin - b.etaMin;
      }),
    }));
  }, [query, category, sortBy]);

  const handleImageIdentify = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAiImageScanned(true);
    setQuery('SKF 6205-2RS');
    setCategory('All');
  };

  const handleReserve = (part, offer) => {
    const key = `${part.id}-${offer.supplier}`;
    setReservedKey(key);
    onReserveOffer?.({ part, offer });
  };

  return (
    <div className="space-y-6">
      {/* Search & AI Identification Bar */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center">
              <Icon name="search" className="w-4 h-4 text-gray-400" />
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setAiImageScanned(false);
              }}
              placeholder="Search by part name, SKU (e.g. SKF 6205-2RS), specs, or compatible model..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500 bg-gray-50"
            />
          </div>
          <label className="px-4 py-2.5 border border-gray-300 hover:border-brand-500 hover:bg-brand-50/50 text-gray-700 text-sm font-medium rounded-lg flex items-center gap-2 transition cursor-pointer">
            <Icon name="camera" className="w-4 h-4 text-brand-500" />
            <span>AI Identify Photo</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageIdentify}
              className="hidden"
            />
          </label>

          <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 bg-gray-50">
            <Icon name="sliders-horizontal" className="w-4 h-4 text-gray-500" />
            <span className="text-xs font-medium text-gray-500">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-sm font-medium text-gray-800 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="eta">Fastest ETA</option>
              <option value="price">Lowest Price</option>
              <option value="distance">Nearest Distance</option>
            </select>
          </div>
        </div>

        {aiImageScanned && (
          <div className="mt-3 p-3 rounded-lg bg-brand-50 border border-brand-100 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-brand-600 font-medium">
              <Icon name="sparkles" className="w-4 h-4" />
              <span>
                AI Part Match: <strong>SKF 6205-2RS (Deep Groove Ball Bearing)</strong> — 96%
                confidence
              </span>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map(cat => (
          <button key={cat} type="button" onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${category === cat ? 'bg-sidebar text-white' : 'bg-white border text-gray-600'}`}>{cat}</button>
        ))}
      </div>
      {/* Results */}
      <div className="space-y-4">
        {publicMatches.length > 0 && <section className="rounded-xl border border-gray-200 bg-white p-5 space-y-3">
          <h3 className="font-bold text-gray-900">Public workspace stock</h3>
          <p className="text-xs text-gray-500">Listed by other workspaces in this browser. Confirm availability and delivery with the supplier.</p>
          {publicMatches.map(item => <div key={`${item.workspaceId}-${item.sku}`} className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-sm">
            <div><div className="font-semibold">{item.sku} · {item.name}</div><div className="text-gray-500">{item.workspace} · {item.area} · {item.qty} listed</div></div>
            <button onClick={() => onOpenChat?.(item.workspace)} className="rounded-lg border border-gray-300 px-3 py-1.5 font-semibold">Contact</button>
          </div>)}
        </section>}
        {filteredParts.length === 0 && publicMatches.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
            <Icon name="search" className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="font-semibold text-gray-900">No matching parts found</p>
            <p className="text-sm text-gray-500 mt-1">
              Try searching by compatible SKU or broadcast a live SOS request.
            </p>
          </div>
        ) : (
          filteredParts.map((part) => (
            <div
              key={part.id}
              className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden"
            >
              <div className="p-5 border-b border-gray-100 flex flex-wrap justify-between gap-4">
                <div className="flex items-start gap-4">
                  <PartImage
                    sku={part.sku}
                    name={part.name}
                    category={part.category}
                    imageUrl={part.imageUrl}
                    className="w-16 h-16"
                    iconClassName="w-6 h-6 text-gray-400"
                  />
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="text-lg font-bold text-gray-900">{part.sku}</h3>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600">
                        {part.category}
                      </span>
                      <span className="text-xs font-medium text-gray-500">• {part.brand}</span>
                    </div>
                    <p className="text-sm text-gray-600 mt-0.5">{part.name}</p>
                    <p className="text-xs text-gray-400 mt-1">{part.specs}</p>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-center">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1.5">
                    Compatible Equivalents
                  </span>
                  <div className="flex flex-wrap gap-1.5 justify-end">
                    {part.compatibleWith.map(alt => <button key={alt} onClick={() => setQuery(alt)} className="border rounded px-2 py-1 text-xs">{alt}</button>)}
                  </div>
                </div>
              </div>
              {/* Supplier Comparison Table */}
              <div className="px-5 py-2 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-gray-500 border-b border-gray-100">
                      <th className="py-2.5 text-left font-medium">Supplier</th>
                      <th className="py-2.5 text-left font-medium">Stock</th>
                      <th className="py-2.5 text-left font-medium">Distance</th>
                      <th className="py-2.5 text-left font-medium">Est. Arrival</th>
                      <th className="py-2.5 text-left font-medium">Unit Price</th>
                      <th className="py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {part.offers.map((offer, idx) => {
                      const key = `${part.id}-${offer.supplier}`;
                      const isReserved = reservedKey === key;
                      return (
                        <tr
                          key={offer.supplier}
                          className={idx === part.offers.length - 1 ? '' : 'border-b border-gray-50'}
                        >
                          <td className="py-3 font-semibold text-gray-900 flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-green-500" />
                            <span>{offer.supplier}</span>
                            {offer.verified && (
                              <Icon
                                name="shield-check"
                                className="w-4 h-4 text-brand-500"
                              />
                            )}
                          </td>
                          <td className="py-3 text-gray-600 tabular-nums">{offer.stock} pcs</td>
                          <td className="py-3 text-gray-600 tabular-nums">
                            {offer.distanceKm} km
                          </td>
                          <td className="py-3 font-semibold text-green-600 tabular-nums">
                            {offer.etaMin} min
                          </td>
                          <td className="py-3 font-bold text-gray-900 tabular-nums">
                            ₹{offer.price.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenChat?.(offer.supplier)}
                                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                              >
                                Chat
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReserve(part, offer)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                  isReserved
                                    ? 'bg-green-600 text-white'
                                    : 'bg-brand-500 hover:bg-brand-600 text-white'
                                }`}
                              >
                                {isReserved ? 'Reserved' : 'Reserve'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
