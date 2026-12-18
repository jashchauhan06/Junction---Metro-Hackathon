import Icon from './Icon';
import { KPI_STATS } from '../data/dashboardData';

function StatSubtext({ subtext, tone }) {
  if (tone === 'danger') {
    return <span className="text-sm font-semibold text-red-600 pb-1">{subtext}</span>;
  }
  if (tone === 'positive-down') {
    return (
      <span className="text-sm font-semibold text-green-600 pb-1 border-l pl-3 flex items-center gap-1">
        <Icon name="arrow-down" className="w-3.5 h-3.5" /> {subtext}
      </span>
    );
  }
  return <span className="text-sm text-gray-500 pb-1 border-l pl-3">{subtext}</span>;
}

/** Four-column KPI summary row. */
export default function StatsRow() {
  return (
    <div className="grid grid-cols-4 gap-4 mb-6">
      {KPI_STATS.map((stat) => (
        <div
          key={stat.id}
          className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-500 flex-shrink-0">
            <Icon name={stat.icon} className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm text-gray-500 mb-1">{stat.label}</div>
            <div className="flex items-end gap-3">
              <span className="text-3xl font-bold text-gray-900">{stat.value}</span>
              <StatSubtext subtext={stat.subtext} tone={stat.subtextTone} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
