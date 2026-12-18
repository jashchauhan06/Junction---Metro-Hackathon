import Icon from './Icon';
import LiveClusterMap from './LiveClusterMap';

/** Dashboard Nearby suppliers card powered by real-time Hingna MIDC Leaflet map. */
export default function NearbySuppliersCard({
  suppliers,
  selectedSupplierId,
  onSelectSupplier,
  onOpenMap,
}) {
  return (
    <div className="col-span-5 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col p-1">
      <div className="px-5 py-3 flex justify-between items-center">
        <h2 className="font-bold text-lg text-gray-900">Nearby suppliers</h2>
        <button
          type="button"
          onClick={onOpenMap}
          className="text-brand-500 text-sm font-medium hover:underline flex items-center gap-1.5 cursor-pointer"
        >
          Open map <Icon name="external-link" className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 p-1 min-h-[300px]">
        <LiveClusterMap
          nodes={suppliers}
          selectedId={selectedSupplierId}
          onSelectNode={onSelectSupplier}
          className="h-full min-h-[300px]"
        />
      </div>
    </div>
  );
}
