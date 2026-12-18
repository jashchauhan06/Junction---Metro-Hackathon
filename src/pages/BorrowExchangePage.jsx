import { useState } from 'react';
import Icon from '../components/Icon';
import PartImage from '../components/PartImage';
import { BORROW_POOL } from '../data/pagesData';

/** Borrow reusable tools or exchange/replace spare parts with nearby MIDC factories. */
export default function BorrowExchangePage({ agreements, onMarkReturned, onCreateAgreement }) {
  const [tab, setTab] = useState('agreements'); // 'agreements' | 'pool' | 'new'
  const [partCode, setPartCode] = useState('');
  const [partName, setPartName] = useState('');
  const [counterparty, setCounterparty] = useState('Mahalaxmi Auto Works');
  const [mode, setMode] = useState('Borrow & Return');
  const [dueDate, setDueDate] = useState('Dec 26, 2026');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!partCode.trim()) return;
    onCreateAgreement({
      partCode: partCode.trim(),
      partName: partName.trim() || 'Industrial Part / Tool',
      counterparty,
      mode,
      dueDate,
    });
    setPartCode('');
    setPartName('');
    setTab('agreements');
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex max-w-full flex-wrap bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setTab('agreements')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'agreements' ? 'bg-sidebar text-white' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Agreements ({agreements.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('pool')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
            tab === 'pool' ? 'bg-sidebar text-white' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Available to Borrow ({BORROW_POOL.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('new')}
          className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
            tab === 'new' ? 'bg-brand-500 text-white' : 'text-brand-600 hover:bg-brand-50'
          }`}
        >
          <Icon name="arrow-left-right" className="w-4 h-4" />
          New Exchange
        </button>
      </div>

      {tab === 'agreements' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agreements.map((agr) => {
            const isReturned = agr.status === 'Returned';
            return (
              <div
                key={agr.id}
                className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-400">{agr.id}</span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        isReturned
                          ? 'bg-green-50 text-green-700'
                          : 'bg-brand-50 text-brand-600'
                      }`}
                    >
                      {agr.status}
                    </span>
                  </div>
                  <div className="flex items-start gap-3.5 mt-2">
                    <PartImage
                      sku={agr.partCode}
                      name={agr.partName}
                      className="w-12 h-12"
                      iconClassName="w-5 h-5 text-gray-400"
                    />
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{agr.partCode}</h3>
                      <p className="text-sm text-gray-600">{agr.partName}</p>
                    </div>
                  </div>

                  <div className="mt-3 p-3 rounded-lg bg-gray-50 border border-gray-100 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Mode</span>
                      <span className="font-semibold text-gray-800">{agr.mode}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Partner</span>
                      <span className="font-semibold text-gray-800">{agr.counterparty}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Due Date</span>
                      <span className="font-semibold text-gray-800">{agr.dueDate}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                  <span className="text-xs text-gray-500">{agr.role}</span>
                  {!isReturned && (
                    <button
                      type="button"
                      onClick={() => onMarkReturned(agr.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-sidebar hover:bg-sidebar-hover text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Return / Replaced
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'pool' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BORROW_POOL.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-gray-200 rounded-xl shadow-sm p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <PartImage
                  sku={item.partCode}
                  name={item.partName}
                  className="w-12 h-12"
                  iconClassName="w-5 h-5 text-gray-400"
                />
                <div>
                  <span className="text-[11px] font-semibold text-brand-600 uppercase">
                    {item.mode}
                  </span>
                  <h3 className="text-base font-bold text-gray-900 mt-0.5">{item.partCode}</h3>
                  <p className="text-sm text-gray-600">{item.partName}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {item.owner} • {item.distance}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onCreateAgreement({
                    partCode: item.partCode,
                    partName: item.partName,
                    counterparty: item.owner,
                    mode: item.mode,
                    dueDate: 'Dec 22, 2026',
                  });
                  setTab('agreements');
                }}
                className="px-4 py-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Request Borrow
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'new' && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-xl shadow-sm p-6 max-w-xl space-y-4"
        >
          <h3 className="font-bold text-gray-900">Create Borrow / Exchange Agreement</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Part / Tool Code
              </label>
              <input
                type="text"
                value={partCode}
                onChange={(e) => setPartCode(e.target.value)}
                placeholder="e.g. SKF TMFT 36"
                className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                Description
              </label>
              <input
                type="text"
                value={partName}
                onChange={(e) => setPartName(e.target.value)}
                placeholder="Bearing Fitting Kit"
                className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Mode</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-brand-500"
              >
                <option value="Borrow & Return">Borrow &amp; Return</option>
                <option value="Take Now, Replace Later">Take Now, Replace Later</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Partner</label>
              <input
                type="text"
                value={counterparty}
                onChange={(e) => setCounterparty(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Due Date</label>
              <input
                type="text"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold cursor-pointer"
          >
            Create Agreement
          </button>
        </form>
      )}
    </div>
  );
}
