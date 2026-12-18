import { useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';
import { canConfirm, isPickup, isTerminal, orderQuantity } from '../services/orderLifecycle';

function invoiceText(order) {
  return ['SPAREGRID INVOICE', `Invoice: ${order.invoiceNo || order.id}`, `Order: ${order.id}`,
    `Date: ${order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : 'Sample order'}`,
    `${order.type === 'sale' ? 'Buyer' : 'Supplier'}: ${order.counterparty}`, `Part: ${order.partCode}`,
    `Description: ${order.partName}`, `Quantity: ${orderQuantity(order)}`, `Total: ${order.amount}`,
    `Delivery: ${order.mode}`, `Status: ${order.stage}`].join('\n');
}

function InvoiceDialog({ order, onClose }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([invoiceText(order)], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = `${order.invoiceNo || order.id}.txt`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <section role="dialog" aria-modal="true" aria-label="Order invoice" className="invoice-print w-full max-w-md space-y-4 rounded-xl bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold">Order invoice</h2><button aria-label="Close invoice" onClick={onClose}><Icon name="x" className="h-5 w-5" /></button></div>
      <pre className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 font-sans text-sm leading-6 text-gray-700">{invoiceText(order)}</pre>
      <p className="text-xs text-gray-500">Order summary for your records.</p>
      <div className="flex gap-2"><button onClick={download} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white">Download invoice</button>
        <button onClick={() => window.print()} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold">Print / Save PDF</button></div>
    </section>
  </div>;
}

function OrderCard({ order, onAdvanceStage, onConfirmHandover, onCancel, onInvoice }) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const stages = ['Reserved', isPickup(order) ? 'Ready for Pickup' : 'Dispatched', 'Handover Confirmed'];
  const current = stages.indexOf(order.stage);
  const terminal = isTerminal(order);
  const confirm = async e => { e.preventDefault(); setError((await onConfirmHandover(order.id, otp)) || ''); };
  return <article className="space-y-5 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <PartImage sku={order.partCode} name={order.partName} className="h-12 w-12" />
        <div><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-gray-400">{order.id}</span>
          <h3 className="text-lg font-bold text-gray-900">{order.partCode}</h3>
          <span className="rounded bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700">{order.mode}</span></div>
          <p className="text-sm text-gray-600">{order.partName} · Qty {orderQuantity(order)}</p>
          <p className="text-sm text-gray-600">{order.type === 'sale' ? 'Buyer' : 'Supplier'} · <strong>{order.counterparty}</strong></p></div>
      </div>
      <div className="flex items-center gap-4"><div className="text-right"><div className="font-bold text-gray-900">{order.amount}</div><div className="text-xs text-gray-500">{order.eta}</div></div>
        <button onClick={() => onInvoice(order)} className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold"><Icon name="receipt" className="h-4 w-4" /> Invoice</button></div>
    </div>
    {order.stage !== 'Cancelled' && <div className="grid grid-cols-3 gap-3">{stages.map((stage, i) => <div key={stage} className="space-y-1.5">
      <div className={`h-1.5 rounded-full ${i <= current ? order.stage === 'Handover Confirmed' ? 'bg-green-500' : 'bg-brand-500' : 'bg-gray-100'}`} />
      <div className={`text-xs font-medium ${i <= current ? 'text-gray-900' : 'text-gray-400'}`}>{stage}</div></div>)}</div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
      <span className={`rounded-md px-2.5 py-1 text-xs font-semibold ${order.stage === 'Handover Confirmed' ? 'bg-green-50 text-green-700' : order.stage === 'Cancelled' ? 'bg-gray-100 text-gray-600' : 'bg-brand-50 text-brand-700'}`}>{order.stage}</span>
      {order.stage === 'Reserved' && <div className="flex flex-wrap gap-2">
        {cancelling ? <><span className="self-center text-xs text-gray-600">Cancel this order?</span><button onClick={() => { onCancel(order.id); setCancelling(false); }} className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white">Yes, cancel</button><button onClick={() => setCancelling(false)} className="rounded-lg border px-3 py-2 text-xs">Keep order</button></> : <>
          <button onClick={() => setCancelling(true)} className="rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold">Cancel order</button>
          <button onClick={() => onAdvanceStage(order.id)} className="rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white">{isPickup(order) ? 'Mark ready for pickup' : 'Mark dispatched'}</button></>}
      </div>}
      {canConfirm(order) && <form onSubmit={confirm} className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setShowCode(v => !v)} className="text-xs font-semibold text-brand-600">{showCode ? 'Hide code' : 'Show local handover code'}</button>
        {showCode && <span className="text-sm font-bold">{order.otp}</span>}
        <input aria-label="Handover code" placeholder="4-digit code" inputMode="numeric" pattern="[0-9]{4}" required maxLength={4} value={otp}
          onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setError(''); }} className="w-28 rounded-lg border border-gray-300 px-2 py-2 text-sm" />
        <button className="rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white">Confirm handover</button>
      </form>}
    </div>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {order.stage === 'Handover Confirmed' && <p className="text-xs text-green-700">Inventory updated at handover.</p>}
  </article>;
}

export default function OrdersPage({ orders, onConfirmHandover, onAdvanceStage, onCancel }) {
  const [tab, setTab] = useState('purchase');
  const [status, setStatus] = useState('All');
  const [query, setQuery] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const visible = orders.filter(o => o.type === tab && (status === 'All' || o.stage === status) &&
    `${o.id} ${o.partCode} ${o.partName} ${o.counterparty} ${o.invoiceNo}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="inline-flex rounded-lg bg-gray-100 p-1">{[['purchase', 'Purchases'], ['sale', 'Sales / Dispatches']].map(([type, label]) =>
        <button key={type} onClick={() => setTab(type)} className={`rounded-md px-3 py-2 text-sm font-semibold ${tab === type ? 'bg-sidebar text-white' : 'text-gray-600'}`}>
          {label} ({orders.filter(o => o.type === type).length})</button>)}</div>
      <div className="flex flex-wrap gap-2"><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search orders or suppliers..." className="rounded-lg border border-gray-300 px-3 py-2 text-sm" />
        <select aria-label="Filter order status" value={status} onChange={e => setStatus(e.target.value)} className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
          {['All', 'Reserved', 'Dispatched', 'Ready for Pickup', 'Handover Confirmed', 'Cancelled'].map(s => <option key={s}>{s}</option>)}</select></div>
    </div>
    <div className="space-y-4">{visible.length ? visible.map(order => <OrderCard key={order.id} order={order} onAdvanceStage={onAdvanceStage}
      onConfirmHandover={onConfirmHandover} onCancel={onCancel} onInvoice={setInvoiceOrder} />) : <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">No orders match this view. Reserve a part from Find parts or Requests to create an order.</p>}</div>
    {invoiceOrder && <InvoiceDialog order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />}
  </div>;
}
