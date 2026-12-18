import { useEffect, useState } from 'react';
import Icon from './Icon';
import PartImage from './PartImage';
import { LIVE_REQUEST } from '../data/dashboardData';

function formatCountdown(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

/** Live urgent spare part request card with ticking SLA timer and supplier offers. */
export default function LiveRequestCard({
  suppliers,
  selectedSupplierId,
  onSelectSupplier,
  reservedSupplierId,
  onReserve,
}) {
  const [secondsLeft, setSecondsLeft] = useState(LIVE_REQUEST.initialSeconds);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedTime = formatCountdown(secondsLeft);
  const isReserved = reservedSupplierId === selectedSupplierId;

  return (
    <div className="col-span-7 bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-white">
        <div className="flex items-center gap-3">
          <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
          <h2 className="font-bold text-lg text-gray-900">Live request</h2>
          <span className="bg-red-100 text-red-600 text-xs font-semibold px-2.5 py-1 rounded-md">
            Urgent
          </span>
        </div>
        <div className="text-gray-500 text-sm flex items-center gap-1.5 font-medium tabular-nums">
          <Icon name="clock" className="w-4 h-4 text-gray-400" /> {formattedTime}
        </div>
      </div>

      <div className="p-6 flex-1 flex flex-col">
        {/* Product Info */}
        <div className="flex gap-6 mb-8">
          <PartImage
            sku={LIVE_REQUEST.partCode}
            name={LIVE_REQUEST.description}
            imageUrl={LIVE_REQUEST.imageUrl}
            className="w-32 h-32 p-2.5"
            iconClassName="w-10 h-10 text-gray-400"
          />
          <div className="flex-1 pt-1">
            <h3 className="text-2xl font-bold text-gray-900 mb-1">{LIVE_REQUEST.partCode}</h3>
            <p className="text-gray-500 mb-3">{LIVE_REQUEST.description}</p>
            <div className="text-sm font-medium text-gray-700">
              Quantity {LIVE_REQUEST.quantity}{' '}
              <span className="text-gray-300 mx-2">•</span> {LIVE_REQUEST.urgencyWindow}
            </div>
          </div>

          {/* SLA Timer */}
          <div className="text-center self-start">
            <div className="text-xs text-gray-500 mb-2 font-medium uppercase tracking-wide">
              SLA (time remaining)
            </div>
            <div className="bg-brand-50 text-brand-600 text-xl font-bold py-2 px-4 rounded-lg border border-brand-100 tabular-nums">
              {formattedTime}
            </div>
          </div>
        </div>

        {/* Suppliers Table */}
        <table className="w-full text-sm">
          <thead>
            <tr className="text-gray-500 border-b border-gray-100">
              <th className="font-medium pb-3 text-left w-1/3">Supplier</th>
              <th className="font-medium pb-3 text-left">Distance</th>
              <th className="font-medium pb-3 text-left">Arrival</th>
              <th className="font-medium pb-3 text-left">Price</th>
              <th className="font-medium pb-3 text-right" />
            </tr>
          </thead>
          <tbody>
            {suppliers.map((supplier, idx) => {
              const isLast = idx === suppliers.length - 1;
              return (
                <tr
                  key={supplier.id}
                  onClick={() => onSelectSupplier(supplier.id)}
                  className={`cursor-pointer hover:bg-gray-50/70 transition-colors ${
                    isLast ? '' : 'border-b border-gray-50'
                  }`}
                >
                  <td className="py-3 font-semibold text-gray-900 flex items-center gap-2">
                    <div className="w-2.5 h-2.5 bg-green-500 rounded-full" />
                    {supplier.name}
                  </td>
                  <td className="py-3 text-gray-600">{supplier.distance}</td>
                  <td
                    className={`py-3 ${
                      supplier.arrivalFast ? 'font-semibold text-green-600' : 'text-gray-900'
                    }`}
                  >
                    {supplier.arrival}
                  </td>
                  <td className="py-3 font-semibold">{supplier.price}</td>
                  <td className="py-3 text-right">
                    <input
                      type="radio"
                      name="supplier"
                      checked={selectedSupplierId === supplier.id}
                      onChange={() => onSelectSupplier(supplier.id)}
                      aria-label={`Select ${supplier.name}`}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-gray-100 flex justify-between items-center bg-gray-50/50 mt-auto">
        <span className="text-sm text-gray-500 font-medium">
          {suppliers.length} offers received
        </span>
        <button
          type="button"
          onClick={() => onReserve(selectedSupplierId)}
          className="bg-brand-500 hover:bg-brand-600 text-white font-medium px-5 py-2 rounded-lg flex items-center gap-2 transition shadow-sm cursor-pointer"
        >
          {isReserved ? 'Part reserved' : 'Reserve part'}
          <Icon name="arrow-right" className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
