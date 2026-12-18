// Illustrative pilot aggregates from the original dashboard. These are shown
// only in the demo workspace, alongside changes made during the session.
export const PILOT_SNAPSHOT = {
  units: 1248,
  categories: [
    { label: 'Bearings', count: 462 }, { label: 'Sensors', count: 318 },
    { label: 'Valves', count: 214 }, { label: 'Seals', count: 128 }, { label: 'Belts', count: 126 },
  ],
  averageMinutes: 24,
  savings: 240000,
  days: [
    { requests: 4, fulfilled: 1 }, { requests: 11, fulfilled: 4 },
    { requests: 17, fulfilled: 7 }, { requests: 15, fulfilled: 7 },
    { requests: 24, fulfilled: 9 }, { requests: 27, fulfilled: 11 },
    { requests: 37, fulfilled: 17 },
  ],
};

export const PILOT_SUPPLIERS = [
  { id: 'demo-apex', name: 'Apex Bearings', coords: [21.1246, 79.0005], distanceKm: 4.2, etaMin: 20, price: 500 },
  { id: 'demo-metro', name: 'Metro Spares', coords: [21.1282, 78.9908], distanceKm: 6.8, etaMin: 35, price: 460 },
  { id: 'demo-shakti', name: 'Shakti Tools', coords: [21.1048, 78.9956], distanceKm: 2.1, etaMin: 50, price: 450 },
  { id: 'demo-pneumatics', name: 'Vidarbha Pneumatics', coords: [21.1195, 78.9678], distanceKm: 2.9, etaMin: 18, price: 2250 },
];

export const PILOT_ACTIVITY = [
  { text: 'Apex Bearings confirmed availability for SKF 6205-2RS', minutesAgo: 0, tone: 'brand' },
  { text: '12 parts imported via CSV', minutesAgo: 18, tone: 'green' },
  { text: 'Low stock alert: SKF 6205-2RS below min threshold', minutesAgo: 60, tone: 'amber' },
];
