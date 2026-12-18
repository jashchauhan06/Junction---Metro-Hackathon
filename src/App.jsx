import { lazy, Suspense, useEffect, useState } from 'react';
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
const FindPartsPage = lazy(() => import('./pages/FindPartsPage'));
const IndustrialMapPage = lazy(() => import('./pages/IndustrialMapPage'));
const RequestsPage = lazy(() => import('./pages/RequestsPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const OrdersPage = lazy(() => import('./pages/OrdersPage'));
const BorrowExchangePage = lazy(() => import('./pages/BorrowExchangePage'));
const MessagesPage = lazy(() => import('./pages/MessagesPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  PRIMARY_NAV_ITEMS,
  SECONDARY_NAV_ITEMS,
  SUPPLIERS,
} from './data/dashboardData';
import {
  INITIAL_BORROW_AGREEMENTS,
  INITIAL_INVENTORY,
  INITIAL_NOTIFICATIONS,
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
  const [activeNav, setActiveNav] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSupplierId, setSelectedSupplierId] = useState(SUPPLIERS[0].id);
  const [reservedSupplierId, setReservedSupplierId] = useState(null);

  // Shared domain states across pages
  const [requests, setRequests] = useState(() => loadLocalList('sparegrid_requests_v1', INITIAL_REQUESTS));
  const [inventory, setInventory] = useState(() => loadLocalList(inventoryKey, inventoryKey === 'sparegrid_inventory_v1' ? INITIAL_INVENTORY : []));
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [agreements, setAgreements] = useState(INITIAL_BORROW_AGREEMENTS);
  const [threads, setThreads] = useState(() => loadLocalList('sparegrid_threads_v1', INITIAL_THREADS));
  const [activeThreadId, setActiveThreadId] = useState(INITIAL_THREADS[0].id);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  // Quick modals
  const [addPartOpen, setAddPartOpen] = useState(false);
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosTarget, setSosTarget] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('sparegrid_requests_v1', JSON.stringify(requests));
      localStorage.setItem('sparegrid_threads_v1', JSON.stringify(threads));
      localStorage.setItem(inventoryKey, JSON.stringify(inventory));
    } catch { /* Browser storage may be disabled. */ }
  }, [requests, threads, inventory, inventoryKey]);

  const currentNav = ALL_NAV_ITEMS.find((item) => item.id === activeNav);
  const currentSection = activeNav === 'dashboard' ? 'Overview' : currentNav?.label ?? 'Overview';
  const outgoingCount = requests.filter((r) => r.direction === 'outgoing').length;

  const pushNotification = (title, detail) => {
    setNotifications((prev) => [
      { id: `n-${Date.now()}`, title, detail, time: 'Just now', unread: true },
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

  const handleCreateRequest = (newReq) => {
    const id = `REQ-${Math.floor(905 + Math.random() * 90)}`;
    setRequests((prev) => [
      {
        id,
        direction: 'outgoing',
        ...newReq,
        status: 'Broadcasting SOS',
        location: `${user?.industrialArea || 'Hingna MIDC'}, ${user?.location || 'Nagpur'}`,
        offers: [],
      },
      ...prev,
    ]);
    pushNotification(`Broadcast ${id}: ${newReq.partCode}`, `${newReq.urgency} â€¢ ${newReq.radiusKm} km radius`);
  };

  const handleReserveFromFindParts = ({ part, offer }) => {
    setOrders((prev) => [
      {
        id: `ORD-${Math.floor(4420 + Math.random() * 80)}`,
        type: 'purchase',
        counterparty: offer.supplier,
        partCode: part.sku,
        partName: `${part.name} Ã— 1`,
        amount: `â‚¹${offer.price.toLocaleString('en-IN')}`,
        mode: 'Express Dispatch',
        eta: `${offer.etaMin} min away`,
        stage: 'Reserved',
        otp: '5284',
        invoiceNo: `INV-2026-${Math.floor(4420 + Math.random() * 80)}`,
      },
      ...prev,
    ]);
    pushNotification(`Reserved ${part.sku}`, `${offer.supplier} â€¢ â‚¹${offer.price}`);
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
            onOpenChat={handleOpenChatWithPartner}
            onRaiseSos={(node) => {setSosTarget(node);setSosModalOpen(true);}}
          />
        );
      case 'requests':
        return (
          <RequestsPage
            requests={requests}
            onOpenChat={handleOpenChatWithPartner}
            onCreateRequest={handleCreateRequest}
            onExpandRadius={(reqId) =>
              setRequests((prev) =>
                prev.map((r) => (r.id === reqId ? { ...r, radiusKm: r.radiusKm + 5 } : r))
              )
            }
            onReserveOffer={(reqId, offer) => {
              setRequests((prev) =>
                prev.map((r) => (r.id === reqId ? { ...r, status: 'Reserved' } : r))
              );
              pushNotification(`Reserved offer from ${offer.supplier}`, `${offer.price} â€¢ ${offer.eta}`);
            }}
            onQuoteIncoming={(reqId, quotedPrice) =>
              setRequests((prev) =>
                prev.map((r) => (r.id === reqId ? { ...r, quoted: true, quotedPrice } : r))
              )
            }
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
                prev.map((o) => (o.id === orderId ? { ...o, stage: 'Dispatched' } : o))
              )
            }
            onConfirmHandover={(orderId) => {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === orderId
                    ? { ...o, stage: 'Handover Confirmed', eta: 'Completed' }
                    : o
                )
              );
              pushNotification(`Handover confirmed (${orderId})`, 'Stock & savings updated');
            }}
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
              pushNotification(`Offer reserved with ${partner}`, `${offer.part} â€¢ ${offer.total}`);
              setActiveNav('orders');
            }}
          />
        );
      case 'analytics':
        return <AnalyticsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'dashboard':
      default:
        return (
          <>
            <StatsRow />

            <div className="grid grid-cols-12 gap-6 mb-6">
              <LiveRequestCard
                suppliers={SUPPLIERS}
                selectedSupplierId={selectedSupplierId}
                onSelectSupplier={setSelectedSupplierId}
                reservedSupplierId={reservedSupplierId}
                onReserve={setReservedSupplierId}
              />
              <NearbySuppliersCard
                suppliers={SUPPLIERS}
                selectedSupplierId={selectedSupplierId}
                onSelectSupplier={setSelectedSupplierId}
                onOpenMap={() => setActiveNav('industrial-map')}
              />
            </div>

            <div className="grid grid-cols-2 gap-6 pb-6">
              <SourcingPerformanceCard />
              <InventoryActivityCard />
            </div>
          </>
        );
    }
  };

  return (
    <div className="bg-gray-50 text-gray-800 flex h-screen overflow-hidden antialiased">
      <Sidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        user={user}
        requestCount={outgoingCount}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden">
        <Header
          currentSection={currentSection}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchSubmit={() => setActiveNav('find-parts')}
          user={user}
          notifications={notifications}
          onMarkAllRead={() =>
            setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
          }
        />

        <div className="flex-1 overflow-y-auto p-8">
          {/* Page Title & Quick Actions */}
          <div className="flex justify-between items-end mb-6">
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
            </div>
            <div className="flex gap-3">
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
        onBroadcastSos={(req) => {
          handleCreateRequest({...req, ...(sosTarget ? {targetName:sosTarget.name} : {})});
          setActiveNav('requests');
        }}
      />
    </div>
  );
}

function WorkspaceRoute() {
  const { user } = useAuth();
  return <WorkspaceShell key={user?.workspaceId || 'default'} />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WorkspaceRoute />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
