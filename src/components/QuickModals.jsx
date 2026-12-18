import { useState } from 'react';
import Icon from './Icon';

export function AddPartModal({ isOpen, onClose, onAddPart }) {
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Bearings');
  const [qty, setQty] = useState(10);
  const [reserveMin, setReserveMin] = useState(4);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!sku.trim()) return;
    onAddPart({
      sku: sku.trim(),
      name: name.trim() || 'Industrial Spare Part',
      category,
      qty: Number(qty) || 1,
      reserveMin: Number(reserveMin) || 2,
    });
    setSku('');
    setName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <h3 className="text-lg font-bold text-gray-900">Add Part to Inventory</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
          >
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">SKU / Code</label>
            <input
              type="text"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="e.g. SKF 6305-2RS"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-brand-500"
            >
              <option value="Bearings">Bearings</option>
              <option value="Sensors">Sensors</option>
              <option value="Valves">Valves</option>
              <option value="Seals">Seals</option>
              <option value="Belts">Belts</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Part Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Deep Groove Ball Bearing"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Min Reserve Alert
            </label>
            <input
              type="number"
              min="1"
              value={reserveMin}
              onChange={(e) => setReserveMin(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer"
          >
            Save to Stock
          </button>
        </div>
      </form>
    </div>
  );
}

export function RaiseSosModal({ isOpen, onClose, onBroadcastSos, targetName }) {
  const [partCode, setPartCode] = useState('');
  const [partName, setPartName] = useState('');
  const [qty, setQty] = useState(1);
  const [deadline, setDeadline] = useState('Need within 30 min');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!partCode.trim()) return;
    onBroadcastSos({
      partCode: partCode.trim(),
      partName: partName.trim() || 'Critical Line Replacement',
      qty: Number(qty) || 1,
      urgency: 'SOS Urgent',
      deadline,
      radiusKm: 5,
    });
    setPartCode('');
    setPartName('');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <Icon name="triangle-alert" className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">Raise Emergency SOS</h3>
              <p className="text-xs text-gray-500">{targetName ? 'Request from '+targetName : 'Alerts Hingna MIDC suppliers within 5 km'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
          >
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Required Part SKU / Model
          </label>
          <input
            type="text"
            value={partCode}
            onChange={(e) => setPartCode(e.target.value)}
            placeholder="e.g. OMRON E2E-X5ME1"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">Description</label>
          <input
            type="text"
            value={partName}
            onChange={(e) => setPartName(e.target.value)}
            placeholder="Inductive Proximity Sensor"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">SLA Window</label>
            <input
              type="text"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Icon name="radio" className="w-3.5 h-3.5" /> Broadcast SOS
          </button>
        </div>
      </form>
    </div>
  );
}
