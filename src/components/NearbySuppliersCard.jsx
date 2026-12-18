import { useState } from 'react';
import Icon from './Icon';
import LiveClusterMap from './LiveClusterMap';

export default function NearbySuppliersCard({ network, onOpenMap }) {
  const [selectedId, setSelectedId] = useState('');
  const selected = network.suppliers.find(s => s.id === selectedId) || network.suppliers[0];
  return <section className="min-w-0 col-span-full flex flex-col rounded-xl border border-gray-200 bg-white p-2 shadow-sm xl:col-span-5">
    <div className="flex items-center justify-between gap-2 px-3 py-3"><h2 className="text-lg font-bold">Nearby suppliers</h2>
      <button onClick={onOpenMap} className="flex items-center gap-1 text-sm font-medium text-brand-600">Open map <Icon name="external-link" className="h-4 w-4" /></button></div>
    {network.hub ? <LiveClusterMap key={network.hub.coords.join(',')} hubLocation={network.hub} nodes={network.suppliers} selectedId={selected?.id}
      onSelectNode={setSelectedId} scope="nagpur" className="min-h-[300px] flex-1" /> : <div className="grid min-h-[300px] place-items-center rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">This workspace area has no mapped coordinates.</div>}
    <div className="px-3 py-2 text-xs text-gray-500">{selected ? `${selected.name} · ${selected.publicUnits} available units · ${selected.demo ? 'pilot supplier' : 'area-level location'}` : 'No other mapped workspaces have published stock yet.'}</div>
  </section>;
}
