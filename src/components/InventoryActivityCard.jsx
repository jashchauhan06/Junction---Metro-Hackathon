import Icon from './Icon';
import { ACTIVITY_FEED, INVENTORY_CATEGORIES } from '../data/dashboardData';

const ACTIVITY_TONES = {
  brand: {
    container: 'bg-brand-50 border-brand-100',
    icon: 'text-brand-500',
  },
  green: {
    container: 'bg-green-50 border-green-100',
    icon: 'text-green-600',
  },
  amber: {
    container: 'bg-amber-50 border-amber-100',
    icon: 'text-amber-600',
  },
};

/** Combined inventory stock bars and recent activity timeline card. */
export default function InventoryActivityCard() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-bold text-lg text-gray-900">Inventory & activity</h2>
        <span className="text-xs font-medium text-gray-500">1,248 total units</span>
      </div>

      <div className="flex-1 grid grid-cols-12 gap-6 items-stretch">
        {/* Left: Inventory Bars */}
        <div className="col-span-6 flex flex-col justify-between gap-3.5 py-0.5">
          {INVENTORY_CATEGORIES.map((cat) => (
            <div key={cat.id} className="flex items-center gap-3">
              <Icon name={cat.icon} className="w-4 h-4 text-gray-500 flex-shrink-0" />
              <span className="text-sm font-medium text-gray-700 w-[66px] flex-shrink-0">
                {cat.label}
              </span>
              <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand-500 rounded-full"
                  style={{ width: `${cat.percent}%` }}
                />
              </div>
              <span className="text-sm font-semibold text-gray-900 w-9 text-right tabular-nums flex-shrink-0">
                {cat.count}
              </span>
            </div>
          ))}
        </div>

        {/* Right: Activity Feed */}
        <div className="col-span-6 border-l border-gray-100 pl-6 flex flex-col justify-between gap-4 py-0.5">
          {ACTIVITY_FEED.map((item) => {
            const toneStyle = ACTIVITY_TONES[item.tone] ?? ACTIVITY_TONES.brand;
            return (
              <div key={item.id} className="flex items-start gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border ${toneStyle.container}`}
                >
                  <Icon name={item.icon} className={`w-4 h-4 ${toneStyle.icon}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-900 font-medium leading-snug">
                    {item.text}
                  </p>
                  <span className="text-xs text-gray-400 mt-0.5 block">{item.time}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
