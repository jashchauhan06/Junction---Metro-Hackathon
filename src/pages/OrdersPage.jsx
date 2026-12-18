import { useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';

const STAGES = ['Reserved', 'Dispatched', 'Ready for Pickup', 'Handover Confirmed'];

/** Purchase & sale orders with dispatch tracking, invoice details, and OTP handover verification. */
export default function OrdersPage({ orders, onConfirmHandover, onAdvanceStage }) {
  const [tab, setTab] = useState('purchase'); // 'purchase' | 'sale'
  const [otpInputs, setOtpInputs] = useState({});
  const [otpErrors, setOtpErrors] = useState({});
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  const visibleOrders = orders.filter((o) => o.type === tab);

  const handleVerifyOtp = (order) => {
    const entered = (otpInputs[order.id] || '').trim();
    if (entered !== order.otp) {
      setOtpErrors((prev) => ({ ...prev, [order.id]: `Invalid OTP (demo: ${order.otp})` }));
      return;
    }
    setOtpErrors((prev) => ({ ...prev, [order.id]: null }));
    onConfirmHandover(order.id);
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setTab('purchase')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'purchase' ? 'bg-sidebar text-white' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Purchases ({orders.filter((o) => o.type === 'purchase').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('sale')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'sale' ? 'bg-sidebar text-white' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Sales / Dispatches ({orders.filter((o) => o.type === 'sale').length})
        </button>
      </div>

      <div className="space-y-4">
        {visibleOrders.map((order) => {
          const currentStep = STAGES.indexOf(order.stage);
          const isCompleted = order.stage === 'Handover Confirmed';

          return (
            <div
              key={order.id}
              className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <PartImage
                    sku={order.partCode}
                    name={order.partName}
                    className="w-12 h-12"
                    iconClassName="w-5 h-5 text-gray-400"
                  />
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-gray-400">{order.id}</span>
                      <h3 className="text-lg font-bold text-gray-900">{order.partCode}</h3>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-gray-100 text-gray-700">
                        {order.mode}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mt-0.5">
                      {order.partName} • {tab === 'purchase' ? 'Supplier' : 'Buyer'}:{' '}
                      <strong>{order.counterparty}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-lg font-bold text-gray-900 tabular-nums">
                      {order.amount}
                    </div>
                    <div className="text-xs text-gray-500">{order.eta}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    className="px-3 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Icon name="receipt" className="w-3.5 h-3.5" /> Invoice
                  </button>
                </div>
              </div>

              {/* Lifecycle Stepper */}
              <div className="grid grid-cols-4 gap-3">
                {STAGES.map((stage, idx) => {
                  const done = idx <= currentStep;
                  return (
                    <div key={stage} className="space-y-1.5">
                      <div
                        className={`h-1.5 rounded-full ${
                          done ? (isCompleted ? 'bg-green-500' : 'bg-brand-500') : 'bg-gray-100'
                        }`}
                      />
                      <div
                        className={`text-xs font-medium ${
                          done ? 'text-gray-900' : 'text-gray-400'
                        }`}
                      >
                        {stage}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* OTP Handover Bar */}
              <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                {isCompleted ? (
                  <div className="flex items-center gap-2 text-sm font-semibold text-green-600">
                    <Icon name="check-circle-2" className="w-4 h-4" />
                    Handover confirmed • Stock &amp; savings updated
                  </div>
                ) : (
                  <>
                    <div className="text-xs text-gray-500">
                      Handover OTP: <strong className="text-gray-900">{order.otp}</strong> (share
                      with rider/counter upon inspection)
                    </div>

                    <div className="flex items-center gap-2">
                      {order.stage === 'Reserved' && (
                        <button
                          type="button"
                          onClick={() => onAdvanceStage(order.id)}
                          className="px-3.5 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                        >
                          Mark Dispatched
                        </button>
                      )}
                      <input
                        type="text"
                        placeholder="Enter OTP"
                        maxLength={4}
                        value={otpInputs[order.id] || ''}
                        onChange={(e) =>
                          setOtpInputs((prev) => ({ ...prev, [order.id]: e.target.value }))
                        }
                        className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs w-24 focus:outline-none focus:border-brand-500 tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => handleVerifyOtp(order)}
                        className="px-3.5 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm Handover
                      </button>
                    </div>
                  </>
                )}
              </div>

              {otpErrors[order.id] && (
                <p className="text-xs font-medium text-red-600">{otpErrors[order.id]}</p>
              )}
            </div>
          );
        })}
      </div>

      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 grid place-items-center">
          <div className="bg-white rounded-xl p-6 space-y-3">
            <h2 className="font-bold">Invoice {invoiceOrder.invoiceNo}</h2>
            <p>{invoiceOrder.partName}</p><p>{invoiceOrder.amount}</p>
            <button className="border rounded px-4 py-2" onClick={()=>setInvoiceOrder(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
