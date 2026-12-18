import Icon from './Icon';
import { formatRupees } from '../services/orderLifecycle';

const compactRupees = value => value >= 100000 ? `₹${Number((value / 100000).toFixed(2))}L` : formatRupees(value);

export default function StatsRow({ metrics, onNavigate }) {
  const stats = [
    ['Active requests', metrics.open, `${metrics.urgent} urgent`, 'clipboard-list', 'requests'],
    ['Parts in stock', metrics.units.toLocaleString('en-IN'), `${metrics.categoryCount ?? metrics.categories.length} categories${metrics.pilotDemo ? ' · pilot snapshot' : ''}`, 'boxes', 'inventory'],
    ['Avg. sourcing time', metrics.averageMinutes === null ? '—' : `${metrics.averageMinutes} min`, metrics.pilotDemo ? 'Includes pilot baseline' : 'To quote acceptance', 'clock', 'requests'],
    ['Est. savings', metrics.savings === null ? '—' : compactRupees(metrics.savings), metrics.pilotDemo ? 'Includes pilot baseline' : 'Vs highest quote · this month', 'badge-indian-rupee', 'orders'],
  ];
  return <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([label, value, detail, icon, page]) =>
    <button key={label} onClick={() => onNavigate(page)} className="flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 text-left shadow-sm hover:border-brand-300">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-100 bg-gray-50 text-gray-500"><Icon name={icon} className="h-5 w-5" /></span>
      <span><span className="mb-1 block text-sm text-gray-500">{label}</span><span className="flex flex-wrap items-end gap-2">
        <span className="text-3xl font-bold text-gray-900">{value}</span><span className={`pb-1 text-xs font-semibold ${label === 'Active requests' && metrics.urgent ? 'text-red-600' : 'text-gray-500'}`}>{detail}</span></span></span>
    </button>)}</div>;
}
