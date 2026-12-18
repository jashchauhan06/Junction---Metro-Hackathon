import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import StatsRow from './components/StatsRow';
import LiveRequestCard from './components/LiveRequestCard';
import NearbySuppliersCard from './components/NearbySuppliersCard';
import SourcingPerformanceCard from './components/SourcingPerformanceCard';
import InventoryActivityCard from './components/InventoryActivityCard';
import Icon from './components/Icon';
import { AddPartModal, RaiseSosModal } from './components/QuickModals';
import { PageSkeleton } from './components/Skeletons';
import { getPublicWorkspaceStock, mergeInventory } from './services/inventoryImport';
import { createOrder, advanceOrder, confirmOrder, applyOrderStock, isTerminal, parseRupees, orderQuantity } from './services/orderLifecycle';
import { useRequestExchange } from './services/useRequestExchange';
import { dashboardMetrics } from './services/dashboardMetrics';
const FindPartsPage = lazy(() => import('./pages/FindPartsPage'));
const IndustrialMapPage = lazy(() => import('./pages/IndustrialMapPage'));
const RequestsPage = lazy(() => import('./pages/RequestsPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const BorrowExchangePage = lazy(() => import('./pages/BorrowExchangePage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const AuthContainer = lazy(() => import('./components/auth/AuthContainer'));
const ResetPassword = lazy(() => import('./components/auth/ResetPassword'));
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  PRIMARY_NAV_ITEMS,
  SECONDARY_NAV_ITEMS,
} from './data/dashboardData';
import {
  INITIAL_BORROW_AGREEMENTS,
  INITIAL_INVENTORY,
  INITIAL_ORDERS,
  INITIAL_REQUESTS,
  INITIAL_THREADS,
} from './data/pagesData';

const ALL_NAV_ITEMS = [
  ...PRIMARY_NAV_ITEMS,
  ...SECONDARY_NAV_ITEMS,
  { id: 'settings', label: 'Settings' },
];

function PageLoadingBoundary({ page, children }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 220);
    return () => window.clearTimeout(timer);
  }, []);
  const fallback = <PageSkeleton page={page} />;
  return ready ? <Suspense fallback={fallback}>{children}</Suspense> : fallback;
}

function loadLocalList(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return Array.isArray(value) ? value : fallback;
  } catch { return fallback; }
}

function WorkspaceShell() {
  const { user, workspaces } = useAuth();
  const [, refreshStock] = useState(0);
  useEffect(() => {
    const refresh = () => refreshStock(n => n + 1);
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  const publicWorkspaceStock = getPublicWorkspaceStock(workspaces, user?.workspaceId, localStorage, INITIAL_INVENTORY);
  const inventoryKey = user?.workspaceId && user.workspaceId !== 'ws-1'
    ? `sparegrid_inventory_v1_${user.workspaceId}` : 'sparegrid_inventory_v1';
  const ordersKey = `sparegrid_orders_v1_${user?.workspaceId || 'ws-1'}`;
  const requestsKey = user?.workspaceId && user.workspaceId !== 'ws-1' ? `sparegrid_requests_v1_${user.workspaceId}` : 'sparegrid_requests_v1';
  const [activeNav, setActiveNav] = useState('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  useEffect(() => {
    if (!mobileNavOpen) return;
    const previousFocus = document.activeElement;
    document.querySelector('.workspace-sidebar button[aria-label="Close navigation"]')?.focus();
    const closeOnEscape = event => { if (event.key === 'Escape') setMobileNavOpen(false); };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => { if (desktop.matches) setMobileNavOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    desktop.addEventListener('change', closeOnDesktop);
    return () => { window.removeEventListener('keydown', closeOnEscape); desktop.removeEventListener('change', closeOnDesktop); previousFocus?.focus?.(); };
  }, [mobileNavOpen]);

  // Shared domain states across pages
  const [inventory, setInventory] = useState(() => loadLocalList(inventoryKey, inventoryKey === 'sparegrid_inventory_v1' ? INITIAL_INVENTORY : []));
  const { requests, network, action: exchangeAction, connectionError, ready } = useRequestExchange(user, inventory);
  const migratedRequests = useRef(false);
  const [orders, setOrders] = useState(() => loadLocalList(ordersKey, user?.workspaceId === 'ws-1' ? INITIAL_ORDERS : []));
  const [agreements, setAgreements] = useState(INITIAL_BORROW_AGREEMENTS);
  const [threads, setThreads] = useState(() => loadLocalList('sparegrid_threads_v1', INITIAL_THREADS));
  const [activeThreadId, setActiveThreadId] = useState(INITIAL_THREADS[0].id);
  const notificationsKey = `sparegrid_notifications_v1_${user?.workspaceId || 'ws-1'}`;
  const [notifications, setNotifications] = useState(() => loadLocalList(notificationsKey, []));
  const metrics = dashboardMetrics({ requests, inventory, orders, notifications,
    pilotDemo: network.pilotDemo, pilotStartedAt: network.pilotStartedAt });

  // Quick modals
  const [addPartOpen, setAddPartOpen] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosTarget, setSosTarget] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('sparegrid_threads_v1', JSON.stringify(threads));
      localStorage.setItem(inventoryKey, JSON.stringify(inventory));
      localStorage.setItem(ordersKey, JSON.stringify(orders));
      localStorage.setItem(notificationsKey, JSON.stringify(notifications));
    } catch { /* Browser storage may be disabled. */ }
  }, [threads, inventory, inventoryKey, orders, ordersKey, notifications, notificationsKey]);

  useEffect(() => {
    if (!ready || migratedRequests.current) return;
    migratedRequests.current = true;
    const legacy = loadLocalList(requestsKey, []).filter(r => r.direction === 'outgoing' &&
      !INITIAL_REQUESTS.some(seed => seed.id === r.id) && !['Reserved', 'Cancelled'].includes(r.status));
    (async () => {
      for (const r of legacy) {
        try { await exchangeAction('create', { ...r, clientKey: `legacy:${r.id}` }); } catch { /* Original remains in local storage. */ }
      }
    })();
  }, [ready, requestsKey, exchangeAction]);

  useEffect(() => {
    const accepted = requests.filter(r => ['Accepted', 'Completed'].includes(r.status) && r.acceptedOffer);
    const cancelled = new Set(requests.filter(r => r.status === 'Cancelled').map(r => `exchange:${r.id}`));
    if (!accepted.length && !cancelled.size) return;
    setOrders(prev => {
      const next = prev.map(o => cancelled.has(o.sourceKey) && !isTerminal(o) ? { ...o, stage: 'Cancelled', eta: 'Cancelled' } : o);
      for (const r of accepted) {
        const sourceKey = `exchange:${r.id}`;
        if (next.some(o => o.sourceKey === sourceKey)) continue;
        next.unshift(createOrder({ type: r.direction === 'incoming' ? 'sale' : 'purchase',
          counterparty: r.direction === 'incoming' ? r.buyerName : r.acceptedOffer.supplier,
          partCode: r.partCode, partName: r.partName, qty: r.qty, total: r.acceptedOffer.unitPrice * r.qty,
          mode: 'Buyer Self-Pickup', eta: r.acceptedOffer.eta, sourceKey }));
      }
      return next.length === prev.length && next.every((o, i) => o === prev[i]) ? prev : next;
    });
  }, [requests]);

  const currentNav = ALL_NAV_ITEMS.find((item) => item.id === activeNav);
  const currentSection = activeNav === 'dashboard' ? 'Overview' : currentNav?.label ?? 'Overview';
  const outgoingCount = requests.filter(r => r.direction === 'outgoing' && r.status === 'Open').length;

  const pushNotification = (title, detail) => {
    setNotifications((prev) => [
      { id: `n-${crypto.getRandomValues(new Uint32Array(1))[0]}`, title, detail, time: 'Just now', createdAt: new Date().toISOString(), unread: true },
      ...prev,
    ]);
  };

  const handleAddPart = (newPart) => {
    setInventory((prev) => {
      const existing = prev.find(item => item.sku.trim().toUpperCase().replace(/\s+/g, ' ') === newPart.sku.trim().toUpperCase().replace(/\s+/g, ' '));
      return mergeInventory(prev, [{ ...newPart, qty: (existing?.qty || 0) + newPart.qty }], 'Manual entry');
    });
    pushNotification(`Added ${newPart.sku} to stock`, `${newPart.qty} units in ${newPart.category}`);
  };

  const handleCreateRequest = async newReq => {
    try {
      await exchangeAction('create', newReq);
      pushNotification(`Request created: ${newReq.partCode}`, `${newReq.radiusKm} km radius`);
      return '';
    } catch (error) { return error.message; }
  };

  const reserveOrder = (details) => {
    if (details.sourceKey && orders.some(o => o.sourceKey === details.sourceKey && !isTerminal(o))) return false;
    const order = createOrder(details);
    setOrders(prev => [order, ...prev]);
    pushNotification(`Reserved ${order.partCode}`, order.counterparty);
    return true;
  };

  const handleReserveFromFindParts = ({ part, offer }) => {
    reserveOrder({ counterparty: offer.supplier, partCode: part.sku, partName: part.name,
      qty: 1, total: offer.price, eta: `${offer.etaMin} min away`, sourceKey: `catalog:${part.sku}:${offer.supplier}` });
  };

  const confirmHandover = async (id, otp) => {
    const order = orders.find(o => o.id === id);
    if (!order) return 'Order not found.';
    try {
      const completed = confirmOrder(order, otp);
      const updatedStock = applyOrderStock(inventory, order);
      if (order.type === 'sale' && order.sourceKey?.startsWith('exchange:')) {
        const requestId = order.sourceKey.slice('exchange:'.length);
        if (requests.find(r => r.id === requestId)?.status !== 'Completed') await exchangeAction('complete', { requestId });
      }
      setInventory(updatedStock);
      setOrders(prev => prev.map(o => o.id === id ? completed : o));
      pushNotification(`Handover confirmed (${id})`, 'Inventory updated');
      return null;
    } catch (error) { return error.message; }
  };

  const cancelOrder = async id => {
    const order = orders.find(o => o.id === id && o.stage === 'Reserved');
    if (!order) return;
    if (order.sourceKey?.startsWith('exchange:')) {
      try { await exchangeAction('cancel', { requestId: order.sourceKey.slice(9) }); }
      catch (error) { pushNotification('Could not cancel order', error.message); return; }
    }
    setOrders(prev => prev.map(o => o.id === id ? { ...o, stage: 'Cancelled', eta: 'Cancelled' } : o));
    pushNotification(`Cancelled ${id}`, order.partCode);
  };

  const handleOpenChatWithPartner = (partnerName) => {
    const existing = threads.find((t) => t.partner.toLowerCase() === partnerName.toLowerCase());
    if (existing) {
      setActiveThreadId(existing.id);
    } else {
      const newThread = {
        id: `msg-${Date.now()}`,
        partner: partnerName,
        area: user?.industrialArea || 'Hingna MIDC',
        requestTag: 'Direct Inquiry',
        unread: 0,
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'me',
            text: `Hi ${partnerName}, checking spare availability for immediate pickup.`,
            time: 'Just now',
          },
        ],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
    }
    setActiveNav('messages');
  };

  const renderPageContent = () => {
    switch (activeNav) {
      case 'find-parts':
        return (
          <FindPartsPage
            workspaceStock={publicWorkspaceStock}
            onReserveOffer={handleReserveFromFindParts}
            onOpenChat={handleOpenChatWithPartner}
          />
        );
      case 'industrial-map':
        return (
          <IndustrialMapPage
            network={network}
            onOpenChat={handleOpenChatWithPartner}
            onRaiseSos={(node) => {setSosTarget(node);setSosModalOpen(true);}}
          />
        );
      case 'requests':
        return (
          <RequestsPage
            requests={requests}
            connectionError={connectionError}
            ready={ready}
            onOpenChat={handleOpenChatWithPartner}
            onCreateRequest={handleCreateRequest}
            onAction={async (type, fields) => {
              try { await exchangeAction(type, fields); return ''; } catch (error) { return error.message; }
            }}
          />
        );
      case 'inventory':
        return (
          <InventoryPage
            inventory={inventory}
            onAdjustQty={(id, delta) =>
              setInventory((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, qty: Math.max(0, item.qty + delta), freshness: 'Quantity updated', updatedAt: Date.now() } : item
                )
              )
            }
            onTogglePrivate={(id) =>
              setInventory((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, privateMatch: !item.privateMatch } : item
                )
              )
            }
            onImportRows={(rows, source) => {
              setInventory(prev => mergeInventory(prev, rows, source));
              pushNotification(`Imported ${rows.length} stock rows`, source);
            }}
            onOpenAddPart={() => setAddPartOpen(true)}
          />
        );
      case 'orders':
        return (
          <OrdersPage
            orders={orders}
            onAdvanceStage={(orderId) =>
              setOrders((prev) =>
                prev.map((o) => o.id === orderId ? advanceOrder(o) : o)
              )
            }
            onConfirmHandover={confirmHandover}
            onCancel={cancelOrder}
          />
        );
      case 'borrow-exchange':
        return (
          <BorrowExchangePage
            agreements={agreements}
            onMarkReturned={(id) =>
              setAgreements((prev) =>
                prev.map((a) => (a.id === id ? { ...a, status: 'Returned' } : a))
              )
            }
            onCreateAgreement={(agr) =>
              setAgreements((prev) => [
                {
                  id: `BRW-${Math.floor(302 + Math.random() * 90)}`,
                  ...agr,
                  role: 'Borrowed by you',
                  deposit: 'MIDC Trust Verified',
                  status: 'Active',
                },
                ...prev,
              ])
            }
          />
        );
      case 'messages':
        return (
          <MessagesPage
            threads={threads}
            activeThreadId={activeThreadId}
            onSelectThread={(id) => {
              setActiveThreadId(id);
              setThreads((prev) =>
                prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t))
              );
            }}
            onSendMessage={(threadId, text) =>
              setThreads((prev) =>
                prev.map((t) =>
                  t.id === threadId
                    ? {
                        ...t,
                        messages: [
                          ...t.messages,
                          { id: `m-${Date.now()}`, sender: 'me', text, time: 'Just now' },
                        ],
                      }
                    : t
                )
              )
            }
            onAcceptOffer={(partner, offer) => {
              const qty = orderQuantity({ partName: offer.part });
              const partCode = offer.part.replace(/\s*[×x]\s*\d+\s*$/i, '').trim();
              reserveOrder({ counterparty: partner, partCode, partName: partCode, qty, total: offer.total,
                eta: offer.eta, sourceKey: `message:${partner}:${offer.part}` });
              setActiveNav('orders');
            }}
          />
        );
      case 'settings':
        return <SettingsPage />;
      case 'dashboard':
      default:
        return (
          <>
            <StatsRow metrics={metrics} onNavigate={setActiveNav} />

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-12 xl:gap-6 mb-6">
              <LiveRequestCard
                requests={requests}
                onOpenRequests={() => setActiveNav('requests')}
                onRaiseSos={() => setSosModalOpen(true)}
                onAccept={async (requestId, supplierId) => {
                  await exchangeAction('accept', { requestId, supplierId });
                  pushNotification('Quote accepted', requestId);
                }}
              />
              <NearbySuppliersCard
                network={network}
                onOpenMap={() => setActiveNav('industrial-map')}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6 pb-6">
              <SourcingPerformanceCard metrics={metrics} />
              <InventoryActivityCard metrics={metrics} inventory={inventory} onOpenInventory={() => setActiveNav('inventory')} />
            </div>
          </>
        );
    }
  };

  return (
    <div className="bg-gray-50 text-gray-800 flex h-dvh overflow-hidden antialiased">
      {mobileNavOpen && <button aria-label="Close navigation overlay" className="fixed inset-0 z-[60] bg-black/45 lg:hidden" onClick={() => setMobileNavOpen(false)} />}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={id => { setActiveNav(id); setMobileNavOpen(false); }}
        mobileOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        user={user}
        requestCount={outgoingCount}
      />

      <main inert={mobileNavOpen} className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <Header
          onOpenNavigation={() => setMobileNavOpen(true)}
          currentSection={currentSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={() => setActiveNav('find-parts')}
          user={user}
          onOpenProfile={() => setActiveNav('settings')}
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
        />

        <div className="workspace-content flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {/* Page Title & Quick Actions */}
          <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">
                {currentNav?.label ?? 'Dashboard'}
              </h1>
              <div className="flex items-center text-gray-500 gap-1.5">
                <Icon name="map-pin" className="w-4 h-4 text-gray-400" />
                <span>
                  {user?.industrialArea || 'Hingna MIDC'}, {user?.location || 'Nagpur'}
                </span>
              </div>
              {activeNav === 'dashboard' && metrics.pilotDemo && <p className="mt-1 text-xs font-medium text-gray-500">Pilot demo workspace · sample aggregates and simulated supplier quotes</p>}
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setAddPartOpen(true)}
                className="px-4 py-2 border border-brand-500 text-brand-500 font-medium rounded-lg flex items-center gap-2 hover:bg-brand-50 transition cursor-pointer"
              >
                <Icon name="plus" className="w-4 h-4" /> Add part
              </button>
              <button
                type="button"
                onClick={() => setSosModalOpen(true)}
                className="px-4 py-2 bg-brand-500 text-white font-medium rounded-lg flex items-center gap-2 hover:bg-brand-600 transition shadow-sm shadow-brand-500/30 cursor-pointer"
              >
                <Icon name="triangle-alert" className="w-4 h-4" /> Raise SOS
              </button>
            </div>
          </div>

          <PageLoadingBoundary key={activeNav} page={activeNav}>
            {renderPageContent()}
          </PageLoadingBoundary>
        </div>
      </main>

      <AddPartModal
        isOpen={addPartOpen}
        onClose={() => setAddPartOpen(false)}
        onAddPart={handleAddPart}
      />
      <RaiseSosModal
        isOpen={sosModalOpen}
        targetName={sosTarget?.name}
        onClose={() => {setSosModalOpen(false);setSosTarget(null);}}
        onBroadcastSos={async (req) => {
          const error = await handleCreateRequest({...req, ...(sosTarget ? {targetName:sosTarget.name} : {})});
          if (!error) setActiveNav('requests');
          return error;
        }}
      />
    </div>
  );
}

function WorkspaceRoute() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <WorkspaceShell key={user?.workspaceId || 'default'} />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<div role="status" className="p-6">Loading…</div>}>
          <Routes>
            <Route path="/" element={<WorkspaceRoute />} />
            <Route path="/login" element={<AuthContainer />} />
            <Route path="/register" element={<AuthContainer />} />
            <Route path="/signup" element={<Navigate to="/register" replace />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
