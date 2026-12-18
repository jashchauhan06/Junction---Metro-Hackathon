import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';
import InventoryImportDialog from '../components/InventoryImportDialog';
import { readInventoryFile } from '../services/inventoryImport';

/** Stock management with CSV import, register/barcode scan, reserve alerts, and private matching toggle. */
export default function InventoryPage({
  inventory,
  onAdjustQty,
  onTogglePrivate,
  onImportRows,
  onOpenAddPart,
}) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [banner, setBanner] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [importing, setImporting] = useState(false);

  const categories = ['All', ...new Set(inventory.map(item => item.category).filter(Boolean))];
  const freshness = item => {
    if (!item.updatedAt) return item.freshness;
    const minutes = Math.max(0, Math.floor((Date.now() - item.updatedAt) / 60000));
    return `${item.freshness} · ${minutes < 1 ? 'just now' : minutes < 60 ? `${minutes}m ago` : minutes < 1440 ? `${Math.floor(minutes / 60)}h ago` : `${Math.floor(minutes / 1440)}d ago`}`;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      const catOk = categoryFilter === 'All' || item.category === categoryFilter;
      const qOk =
        !q ||
        item.sku.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [inventory, search, categoryFilter]);

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true); setBanner(null);
    try {
      const rows = await readInventoryFile(file);
      if (!rows.length) throw new Error('No inventory rows found.');
      setDialog({ rows, source: 'CSV / Excel import' });
    } catch (error) { setBanner({ error: true, text: error.message || 'Could not read file.' }); }
    finally { setImporting(false); }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
              <Icon name="search" className="w-4 h-4 text-gray-400" />
            </div>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter SKU or part name..."
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50 focus:outline-none focus:border-brand-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select aria-label="Filter by category" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700">
              {categories.map(category => <option key={category} value={category}>{category === 'All' ? 'All categories' : category}</option>)}
            </select>
            <label className="px-3.5 py-2 border border-gray-300 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer">
              <Icon name="file-spreadsheet" className="w-4 h-4 text-green-600" />
              Import CSV / Excel
              <input
                type="file"
                accept=".csv,.xlsx"
                disabled={importing}
                onChange={handleCsvUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setDialog({ source: 'Register scan' })}
              className="px-3.5 py-2 border border-gray-300 hover:bg-gray-50 rounded-lg text-xs font-semibold text-gray-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Icon name="scan-line" className="w-4 h-4 text-brand-500" />
              Scan Register / Barcode
            </button>

            <button
              type="button"
              onClick={onOpenAddPart}
              className="px-3.5 py-2 bg-brand-500 hover:bg-brand-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Icon name="plus" className="w-4 h-4" />
              Add Part
            </button>
          </div>
        </div>
        <a href={`${import.meta.env.BASE_URL}inventory-template.csv`} download className="mt-3 inline-block text-xs font-semibold text-brand-600 hover:underline">Download CSV template</a>

        {importing && <p role="status" className="mt-3 text-sm text-gray-600">Reading inventory file…</p>}
        {banner && (
          <div role={banner.error ? 'alert' : 'status'} className={`mt-3 p-2.5 rounded-lg text-xs font-medium flex items-center justify-between ${banner.error ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            <span>{banner.text}</span>
            <button aria-label="Dismiss message" onClick={() => setBanner(null)}><Icon name="x" className="w-4 h-4" /></button>
          </div>
        )}
      </div>
      <div className="inventory-table bg-white border border-gray-200 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-gray-500 bg-gray-50">
            <tr>{['Part','Category','Condition','Quantity','Freshness','Matching'].map(h => <th key={h} className="px-5 py-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {!filtered.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500">No inventory items match this view.</td></tr>}
            {filtered.map((item, idx) => {
              const isLow = item.qty <= item.reserveMin;
              return (
                <tr
                  key={item.id}
                  className={idx === filtered.length - 1 ? '' : 'border-b border-gray-100'}
                >
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <PartImage
                        sku={item.sku}
                        name={item.name}
                        category={item.category}
                        className="w-10 h-10 p-1"
                        iconClassName="w-4 h-4 text-gray-400"
                      />
                      <div>
                        <div className="font-bold text-gray-900">{item.sku}</div>
                        <div className="text-xs text-gray-500">{item.name}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="Category" className="py-3.5 px-4 text-gray-600">{item.category}</td>
                  <td data-label="Condition" className="py-3.5 px-4 text-gray-600">{item.condition}</td>
                  <td data-label="Quantity" className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.sku} quantity`}
                        disabled={item.qty === 0}
                        onClick={() => onAdjustQty(item.id, -1)}
                        className="w-6 h-6 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                      >
                        <Icon name="minus" className="w-3 h-3" />
                      </button>
                      <span className="font-bold text-gray-900 w-7 text-center tabular-nums">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.sku} quantity`}
                        onClick={() => onAdjustQty(item.id, 1)}
                        className="w-6 h-6 rounded border border-gray-200 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                      >
                        <Icon name="plus" className="w-3 h-3" />
                      </button>
                      {isLow && (
                        <span className="ml-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-600">
                          Low (min {item.reserveMin})
                        </span>
                      )}
                    </div>
                  </td>
                  <td data-label="Freshness" className="py-3.5 px-4 text-xs text-gray-500">{freshness(item)}</td>
                  <td data-label="Matching" className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onTogglePrivate(item.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                        item.privateMatch
                          ? 'bg-slate-100 text-slate-700'
                          : 'bg-green-50 text-green-700'
                      }`}
                    >
                      <Icon name={item.privateMatch ? 'lock' : 'check'} className="w-3 h-3" />
                      {item.privateMatch ? 'Private Only' : 'Public Match'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {dialog && <InventoryImportDialog initialRows={dialog.rows} source={dialog.source} onClose={() => setDialog(null)} onConfirm={(rows, source) => {
        onImportRows(rows, source); setDialog(null); setBanner({ text: `Saved ${rows.length} inventory rows.` });
      }} />}
    </div>
  );
}
