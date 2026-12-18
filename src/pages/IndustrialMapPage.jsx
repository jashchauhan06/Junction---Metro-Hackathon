import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import LiveClusterMap from '../components/LiveClusterMap';
import {
  INDIA_NETWORK_NODES,
  INDUSTRIAL_NODES,
  NAGPUR_CITY_NODES,
} from '../data/pagesData';

const SCOPES = [
  { id: 'workspace', label: 'Workspace suppliers' },
  { id: 'hingna', label: 'Hingna MIDC (Pilot)' },
  { id: 'nagpur', label: 'Nagpur City' },
  { id: 'india', label: 'India Network' },
];

/** Full-cluster interactive map supporting Hingna MIDC, Nagpur City, and India Network views. */
export default function IndustrialMapPage({ onOpenChat, onRaiseSos, network }) {
  const [scope, setScope] = useState('workspace');
  const [filterType, setFilterType] = useState('All');
  const [selectedId, setSelectedId] = useState(NAGPUR_CITY_NODES[0].id);

  const workspaceNodes = useMemo(() => (network?.suppliers || []).map(n => ({ ...n, type: 'Workspace',
    eta: 'Route on map', stockHighlight: [`${n.publicUnits} available public units`, 'Area-level location'] })), [network]);
  const sourceNodes = scope === 'workspace' ? workspaceNodes : scope === 'india'
      ? INDIA_NETWORK_NODES
      : scope === 'nagpur'
        ? NAGPUR_CITY_NODES
        : INDUSTRIAL_NODES;

  const types = useMemo(() => ['All', ...new Set(sourceNodes.map(n => n.type))], [sourceNodes]);
  const visibleNodes = useMemo(() => sourceNodes.filter(
    node => filterType === 'All' || node.type === filterType
  ), [sourceNodes, filterType]);

  const activeNode =
    visibleNodes.find((n) => n.id === selectedId) || visibleNodes[0];

  const handleScopeChange = (nextScope) => {
    setScope(nextScope);
    setFilterType('All');
    const nextList = nextScope === 'workspace' ? workspaceNodes : nextScope === 'india'
        ? INDIA_NETWORK_NODES
        : nextScope === 'nagpur'
          ? NAGPUR_CITY_NODES
          : INDUSTRIAL_NODES;
    setSelectedId(nextList[0]?.id);
  };

  const handleFilterChange = (type) => {
    setFilterType(type);
    const first = sourceNodes.find(n => type === 'All' || n.type === type);
    setSelectedId(first?.id);
  };

  return (
    <div className="space-y-5">
      {/* Scope Switcher & Filters */}
      <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:hidden">
        <label className="block text-xs font-semibold text-gray-600">
          Map region
          <select value={scope} onChange={e => handleScopeChange(e.target.value)}
            className="mt-1.5 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 focus:border-brand-500 focus:outline-none">
            {SCOPES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-gray-600">
          Supplier type
          <select value={filterType} onChange={e => handleFilterChange(e.target.value)}
            className="mt-1.5 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 focus:border-brand-500 focus:outline-none">
            {types.map(type => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        <div className="flex flex-wrap gap-x-3 gap-y-1.5 border-t border-gray-100 pt-3 text-xs font-medium text-gray-500">
          {[['Confirmed Stock', 'bg-green-600'], ['Partner Node', 'bg-brand-500'], ['SOS Active', 'bg-red-500']].map(([label, color]) =>
            <span key={label} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />{label}</span>)}
        </div>
      </div>
      <div className="hidden bg-white border border-gray-200 rounded-xl shadow-sm px-5 py-3.5 md:flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Map Region Switcher */}
          <div className="inline-flex bg-gray-100 rounded-lg p-1">
            {SCOPES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleScopeChange(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  scope === item.id
                    ? 'bg-brand-500 text-white shadow-xs'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {(
            <div className="flex flex-wrap items-center gap-1.5 border-l border-gray-200 pl-3">
              {types.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleFilterChange(type)}
                  aria-pressed={filterType === type}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    filterType === type
                      ? 'bg-sidebar text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-gray-500">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-600" /> Confirmed Stock
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-500" /> Partner Node
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> SOS Active
          </span>
        </div>
      </div>

      <p className="text-xs text-gray-500">{scope === 'workspace' ? 'Workspace locations use area centroids. Public stock comes from published inventory.' : 'Regional pilot locations use sample data.'} Road routes are available when the routing service responds.</p>

      {/* Map + Details Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Interactive Cluster Map */}
        <div className="xl:col-span-8 bg-white border border-gray-200 rounded-xl shadow-sm p-2 flex flex-col">
          {scope === 'workspace' && !network?.hub ? <p className="p-6 text-sm text-gray-500">Workspace location is unavailable for this area.</p> : <LiveClusterMap
            key={scope === 'workspace' ? network.hub.coords.join(',') : 'pilot'}
            hubLocation={scope === 'workspace' ? network.hub : undefined}
            nodes={visibleNodes}
            selectedId={activeNode?.id}
            onSelectNode={setSelectedId}
            scope={scope}
            className="flex-1 min-h-[360px] md:min-h-[500px]"
          />}
        </div>

        {/* Selected Node Details & Partner List */}
        <div className="xl:col-span-4 space-y-4">
          {activeNode && (
            <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-brand-600">
                    {activeNode.type}
                  </span>
                  <h3 className="text-lg font-bold text-gray-900 mt-0.5 flex items-center gap-1.5">
                    {activeNode.name}
                    {activeNode.verified && (
                      <Icon name="shield-check" className="w-4 h-4 text-brand-500" />
                    )}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">{activeNode.area}</p>
                </div>
                {activeNode.rating && <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-green-50 text-green-700">
                  ★ {activeNode.rating}
                </span>}
              </div>

              <div className="grid grid-cols-2 gap-3 my-4 p-3 rounded-lg bg-gray-50 border border-gray-100 text-xs">
                <div>
                  <div className="text-gray-400">Distance</div>
                  <div className="font-bold text-gray-900 text-sm mt-0.5">
                    {activeNode.distance}
                  </div>
                </div>
                <div>
                  <div className="text-gray-400">Est. Arrival</div>
                  <div className="font-bold text-green-600 text-sm mt-0.5">
                    {activeNode.eta}
                  </div>
                </div>
              </div>

              <div className="mb-4">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  Available Stock / Signals
                </div>
                <ul className="space-y-1.5">
                  {activeNode.stockHighlight.map((item) => (
                    <li
                      key={item}
                      className="text-sm text-gray-700 flex items-center gap-2"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenChat?.(activeNode.name)}
                  className="px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Icon name="message-square" className="w-3.5 h-3.5" /> Message
                </button>
                <button
                  type="button"
                  onClick={() => onRaiseSos?.(activeNode)}
                  className="px-3 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Icon name="navigation" className="w-3.5 h-3.5" /> Request Part
                </button>
              </div>
            </div>
          )}

          {/* Cluster Nodes List */}
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4">
            <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">
              {scope === 'workspace' ? 'Published workspaces' : scope === 'india'
                ? 'India Expansion Hubs'
                : scope === 'nagpur'
                  ? 'Nagpur Industrial Zones'
                  : 'Hingna MIDC Partners'}{' '}
              ({visibleNodes.length})
            </h4>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {visibleNodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedId(node.id)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors flex items-center justify-between cursor-pointer ${
                    node.id === activeNode?.id
                      ? 'bg-brand-50/70 border-brand-200'
                      : 'border-gray-100 hover:bg-gray-50'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{node.name}</div>
                    <div className="text-xs text-gray-500">
                      {node.type} • {node.distance}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-green-600">{node.eta}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
