import Icon from '../components/Icon';
import { ANALYTICS_DATA } from '../data/pagesData';

/** Sourcing time, fulfilment rate, downtime savings, demand trends, and supplier SLA analytics. */
export default function AnalyticsPage() {
  const maxDemand = Math.max(...ANALYTICS_DATA.demandByCategory.map((d) => d.requests));

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-4 gap-4">
        {ANALYTICS_DATA.kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-lg bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center flex-shrink-0">
              <Icon name={kpi.icon} className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-medium text-gray-500">{kpi.label}</div>
              <div className="text-2xl font-bold text-gray-900 mt-1 tabular-nums">
                {kpi.value}
              </div>
              <div className="text-xs font-medium text-green-600 mt-0.5">{kpi.delta}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Middle Charts */}
      <div className="grid grid-cols-12 gap-6">
        {/* Category Demand vs Fulfilled */}
        <div className="col-span-6 bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-bold text-gray-900">Demand vs Fulfilment by Category</h3>
            <span className="text-xs text-gray-400">Last 30 days</span>
          </div>

          <div className="space-y-4">
            {ANALYTICS_DATA.demandByCategory.map((row) => (
              <div key={row.category} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-gray-700">{row.category}</span>
                  <span className="text-gray-500 tabular-nums">
                    {row.fulfilled} / {row.requests} fulfilled
                  </span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden relative">
                  <div
                    className="h-full bg-brand-100 rounded-full"
                    style={{ width: `${(row.requests / maxDemand) * 100}%` }}
                  />
                  <div
                    className="h-full bg-brand-500 rounded-full absolute top-0 left-0"
                    style={{ width: `${(row.fulfilled / maxDemand) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Supplier SLA Leaderboard */}
        <div className="col-span-6 bg-white border border-gray-200 rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900">Top MIDC Supplier Performance</h3>
            <Icon name="award" className="w-5 h-5 text-brand-500" />
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 border-b border-gray-100">
                <th className="py-2 text-left font-medium">Supplier</th>
                <th className="py-2 text-left font-medium">Fulfilled</th>
                <th className="py-2 text-left font-medium">On-Time SLA</th>
                <th className="py-2 text-right font-medium">Avg ETA</th>
              </tr>
            </thead>
            <tbody>
              {ANALYTICS_DATA.supplierLeaderboard.map((sup, idx) => (
                <tr
                  key={sup.name}
                  className={
                    idx === ANALYTICS_DATA.supplierLeaderboard.length - 1
                      ? ''
                      : 'border-b border-gray-50'
                  }
                >
                  <td className="py-3 font-semibold text-gray-900">{sup.name}</td>
                  <td className="py-3 text-gray-600 tabular-nums">{sup.fulfilled} orders</td>
                  <td className="py-3 font-semibold text-green-600 tabular-nums">
                    {sup.slaScore}
                  </td>
                  <td className="py-3 text-right font-medium text-gray-700 tabular-nums">
                    {sup.avgEta}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Shortages Alert */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6">
        <h3 className="font-bold text-gray-900 mb-4">Recurring Stock Shortages</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ANALYTICS_DATA.shortages.map((item) => (
            <div
              key={item.sku}
              className="p-4 rounded-xl bg-red-50/50 border border-red-100 flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-gray-900">{item.sku}</div>
                <div className="text-xs text-gray-600">{item.name}</div>
                <div className="text-xs text-red-600 font-semibold mt-1">
                  {item.current} in stock (min reserve {item.min})
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500">Cluster avg lead</div>
                <div className="text-sm font-bold text-gray-900">{item.avgLead}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
