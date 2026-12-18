import Icon from './Icon';

const icons = { Bearings: 'circle-dot', Sensors: 'cpu', Valves: 'cog', Seals: 'disc', Belts: 'link-2' };
export default function InventoryActivityCard({ metrics, inventory, onOpenInventory }) {
  const low = inventory.filter(i => i.qty <= i.reserveMin);
  const max = Math.max(1, ...metrics.categories.map(c => c.count));
  return <section className="flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">Inventory & activity</h2>
      <button onClick={onOpenInventory} className="text-xs font-semibold text-brand-600">{metrics.units.toLocaleString('en-IN')} total units</button></div>
    <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-3">{metrics.categories.length ? metrics.categories.map(c => <div key={c.label} className="flex items-center gap-2 text-sm">
        <Icon name={icons[c.label] || 'package'} className="h-4 w-4 shrink-0 text-gray-500" /><span className="w-16 truncate text-gray-700">{c.label}</span>
        <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100"><span className="block h-full rounded-full bg-brand-500" style={{ width: `${c.count / max * 100}%` }} /></span>
        <span className="w-10 text-right font-semibold">{c.count}</span></div>) : <p className="text-sm text-gray-500">No inventory yet.</p>}
        {low.length > 0 && <button onClick={onOpenInventory} className="text-xs font-semibold text-red-600">{low.length} low-stock items</button>}
      </div>
      <div className="space-y-3 border-l border-gray-100 pl-4"><h3 className="text-xs font-semibold uppercase text-gray-500">Recent activity</h3>
        {metrics.events.length ? metrics.events.map(e => <div key={e.id} className="flex gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.tone === 'green' ? 'bg-green-500' : e.tone === 'amber' ? 'bg-amber-500' : 'bg-brand-500'}`} />
          <div><p className="text-sm font-medium text-gray-800">{e.text}</p><time className="text-xs text-gray-500">{new Date(e.at).toLocaleString('en-IN')}</time></div></div>) : <p className="text-sm text-gray-500">Activity will appear as you use the workspace.</p>}
      </div>
    </div>
  </section>;
}
