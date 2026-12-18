import { SOURCING_SERIES } from '../data/dashboardData';

const VIEWBOX_WIDTH = 500;
const VIEWBOX_HEIGHT = 150;
const Y_TICKS = [40, 30, 20, 10, 0];

function buildPoints(values, maxValue) {
  const count = values.length - 1;
  return values.map((val, idx) => {
    const xPct = (idx / count) * 100;
    const yPct = (1 - val / maxValue) * 100;
    const xSvg = +(idx / count * VIEWBOX_WIDTH).toFixed(2);
    const ySvg = +((1 - val / maxValue) * VIEWBOX_HEIGHT).toFixed(2);
    return { xPct, yPct, xSvg, ySvg, value: val };
  });
}

function toLinePath(points) {
  return points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.xSvg} ${p.ySvg}`).join(' ');
}

function toAreaPath(points) {
  const line = toLinePath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return `${line} L ${last.xSvg} ${VIEWBOX_HEIGHT} L ${first.xSvg} ${VIEWBOX_HEIGHT} Z`;
}

/** Dual-series Sourcing performance line chart with crisp circular data points. */
export default function SourcingPerformanceCard() {
  const { days, maxValue, requests, fulfilled } = SOURCING_SERIES;
  const requestPoints = buildPoints(requests, maxValue);
  const fulfilledPoints = buildPoints(fulfilled, maxValue);

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h2 className="font-bold text-lg text-gray-900">Sourcing performance</h2>
        <div className="flex items-center gap-4 text-sm font-medium text-gray-600">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-brand-500" /> Requests
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-full bg-[#1e293b]" /> Fulfilled
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-start gap-3">
        {/* Y-axis labels */}
        <div className="w-6 relative h-44 text-xs text-gray-400 font-medium text-right select-none flex-shrink-0">
          {Y_TICKS.map((tick, idx) => {
            const topPct = (idx / (Y_TICKS.length - 1)) * 100;
            return (
              <span
                key={tick}
                style={{ top: `${topPct}%` }}
                className="absolute right-0 -translate-y-1/2"
              >
                {tick}
              </span>
            );
          })}
        </div>

        {/* Plot Area & X-axis */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="relative h-44 mx-3">
            <svg
              className="w-full h-full overflow-visible"
              viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="requestsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {Y_TICKS.map((tick, idx) => {
                const y = (idx / (Y_TICKS.length - 1)) * VIEWBOX_HEIGHT;
                const isBaseline = idx === Y_TICKS.length - 1;
                return (
                  <line
                    key={tick}
                    x1="0"
                    y1={y}
                    x2={VIEWBOX_WIDTH}
                    y2={y}
                    stroke={isBaseline ? '#e5e7eb' : '#f3f4f6'}
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

              <path d={toAreaPath(requestPoints)} fill="url(#requestsGradient)" />

              <path
                d={toLinePath(requestPoints)}
                fill="none"
                stroke="#ea580c"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="chart-line"
              />

              <path
                d={toLinePath(fulfilledPoints)}
                fill="none"
                stroke="#1e293b"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                className="chart-line"
              />
            </svg>

            {requestPoints.map((pt, idx) => (
              <div
                key={`req-${days[idx]}`}
                className="absolute w-2.5 h-2.5 rounded-full bg-brand-600 ring-2 ring-white -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
              />
            ))}

            {fulfilledPoints.map((pt, idx) => (
              <div
                key={`ful-${days[idx]}`}
                className="absolute w-2.5 h-2.5 rounded-full bg-[#1e293b] ring-2 ring-white -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={{ left: `${pt.xPct}%`, top: `${pt.yPct}%` }}
              />
            ))}
          </div>

          {/* X-axis labels */}
          <div className="relative h-4 mt-3 mx-3 text-xs text-gray-500 font-medium select-none">
            {days.map((day, idx) => {
              const leftPct = (idx / (days.length - 1)) * 100;
              return (
                <span
                  key={day}
                  style={{ left: `${leftPct}%` }}
                  className="absolute -translate-x-1/2"
                >
                  {day}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
