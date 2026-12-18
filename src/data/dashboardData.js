export const PRIMARY_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
  { id: 'find-parts', label: 'Find parts', icon: 'search' },
  { id: 'industrial-map', label: 'Industrial map', icon: 'map-pinned' },
  { id: 'requests', label: 'Requests', icon: 'clipboard-list', badge: 3 },
  { id: 'inventory', label: 'Inventory', icon: 'package' },
  { id: 'orders', label: 'Orders', icon: 'shopping-bag' },
  { id: 'borrow-exchange', label: 'Borrow & exchange', icon: 'arrow-left-right' },
];

export const SECONDARY_NAV_ITEMS = [
  { id: 'messages', label: 'Messages', icon: 'message-square' },
  { id: 'analytics', label: 'Analytics', icon: 'bar-chart-3' },
];

export const KPI_STATS = [
  {
    id: 'active-requests',
    label: 'Active requests',
    value: '3',
    subtext: '1 urgent',
    subtextTone: 'danger',
    icon: 'clipboard-list',
  },
  {
    id: 'parts-in-stock',
    label: 'Parts in stock',
    value: '1,248',
    subtext: '86 categories',
    subtextTone: 'muted',
    icon: 'boxes',
  },
  {
    id: 'avg-sourcing-time',
    label: 'Avg. sourcing time',
    value: '24 min',
    subtext: '12%',
    subtextTone: 'positive-down',
    icon: 'clock',
  },
  {
    id: 'est-savings',
    label: 'Est. savings',
    value: '₹2.4L',
    subtext: 'This month',
    subtextTone: 'muted',
    icon: 'badge-indian-rupee',
  },
];

export const LIVE_REQUEST = {
  partCode: 'SKF 6205-2RS',
  description: 'Deep groove ball bearing',
  quantity: 2,
  urgencyWindow: 'Need within 45 min',
  initialSeconds: 4 * 60 + 32,
  imageUrl: '/images/parts/skf-6205-2rs.png',
};

export const PLANT_LOCATION = {
  name: 'Vidarbha Tools',
  area: 'Hingna MIDC, Nagpur',
  coords: [21.1128, 78.9785],
};

export const SUPPLIERS = [
  {
    id: 'apex',
    name: 'Apex Bearings',
    distance: '4.2 km',
    distanceKm: 4.2,
    arrival: '20 min',
    etaMin: 20,
    arrivalFast: true,
    price: '₹500',
    status: 'Confirmed stock',
    coords: [21.1246, 79.0005],
    routeCoords: [
      [21.1246, 79.0005],
      [21.1228, 78.9952],
      [21.1182, 78.9918],
      [21.1162, 78.9854],
      [21.1128, 78.9785],
    ],
  },
  {
    id: 'metro',
    name: 'Metro Spares',
    distance: '6.8 km',
    distanceKm: 6.8,
    arrival: '35 min',
    etaMin: 35,
    arrivalFast: false,
    price: '₹460',
    status: 'Confirmed stock',
    coords: [21.1282, 78.9908],
    routeCoords: [
      [21.1282, 78.9908],
      [21.1235, 78.9885],
      [21.1195, 78.9838],
      [21.1156, 78.9812],
      [21.1128, 78.9785],
    ],
  },
  {
    id: 'shakti',
    name: 'Shakti Tools',
    distance: '2.1 km',
    distanceKm: 2.1,
    arrival: '50 min',
    etaMin: 50,
    arrivalFast: false,
    price: '₹450',
    status: 'Pending quote',
    coords: [21.1048, 78.9956],
    routeCoords: [
      [21.1048, 78.9956],
      [21.1072, 78.9902],
      [21.1095, 78.9845],
      [21.1128, 78.9785],
    ],
  },
];

export const SOURCING_SERIES = {
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  maxValue: 40,
  requests: [4, 10.67, 17.33, 14.67, 24, 26.67, 37.33],
  fulfilled: [1.33, 4, 6.67, 6.67, 9.33, 10.67, 17.33],
};

export const INVENTORY_CATEGORIES = [
  { id: 'bearings', label: 'Bearings', count: 462, percent: 75, icon: 'circle-dot' },
  { id: 'sensors', label: 'Sensors', count: 318, percent: 55, icon: 'cpu' },
  { id: 'valves', label: 'Valves', count: 214, percent: 40, icon: 'cog' },
  { id: 'seals', label: 'Seals', count: 128, percent: 28, icon: 'disc' },
  { id: 'belts', label: 'Belts', count: 126, percent: 25, icon: 'link-2' },
];

export const ACTIVITY_FEED = [
  {
    id: 'act-1',
    text: 'Apex Bearings confirmed availability for SKF 6205-2RS',
    time: 'Just now',
    tone: 'brand',
    icon: 'truck',
  },
  {
    id: 'act-2',
    text: '12 parts imported via CSV',
    time: '18 min ago',
    tone: 'green',
    icon: 'file-spreadsheet',
  },
  {
    id: 'act-3',
    text: 'Low stock alert: SKF 6205-2RS below min threshold',
    time: '1 hr ago',
    tone: 'amber',
    icon: 'triangle-alert',
  },
];
