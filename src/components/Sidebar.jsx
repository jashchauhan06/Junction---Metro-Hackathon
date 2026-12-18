import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import BrandLogo from './BrandLogo';
import { useAuth } from '../context/AuthContext';
import { PRIMARY_NAV_ITEMS, SECONDARY_NAV_ITEMS } from '../data/dashboardData';

function NavLink({ item, isActive, onSelect }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className={`w-full flex items-center justify-between px-6 py-2.5 text-left transition-colors border-l-4 ${
        isActive
          ? 'bg-sidebar-hover text-white border-brand-500'
          : 'group text-gray-300 hover:text-white hover:bg-sidebar-hover border-transparent'
      }`}
    >
      <div className="flex items-center gap-3">
        <Icon
          name={item.icon}
          className={`w-[18px] h-[18px] flex-shrink-0 transition-colors ${
            isActive ? 'text-brand-500' : 'text-gray-400 group-hover:text-white'
          }`}
        />
        <span className={isActive ? 'font-medium' : ''}>{item.label}</span>
      </div>
      {item.badge !== undefined && (
        <span className="bg-brand-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
          {item.badge}
        </span>
      )}
    </button>
  );
}

/** Left navigation sidebar with interactive workspace switcher. */
export default function Sidebar({ activeNav, onSelectNav, user, requestCount, mobileOpen = false, onClose }) {
  const { workspaces, switchWorkspace, addWorkspace } = useAuth();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [addingNew, setAddingNew] = useState(false);
  const [newCompany, setNewCompany] = useState('');
  const [newArea, setNewArea] = useState('Hingna MIDC');

  const primaryItems = PRIMARY_NAV_ITEMS.map((item) =>
    item.id === 'requests' && requestCount !== undefined
      ? { ...item, badge: requestCount }
      : item
  );

  const handleCreateWorkspace = (e) => {
    e.preventDefault();
    if (!newCompany.trim()) return;
    addWorkspace({ company: newCompany, industrialArea: newArea });
    setNewCompany('');
    setAddingNew(false);
    setSwitcherOpen(false);
  };

  return (
    <aside aria-label="Workspace navigation" className={`workspace-sidebar w-64 bg-sidebar text-gray-300 flex flex-col h-full flex-shrink-0 ${mobileOpen ? 'mobile-open' : ''}`}>
      {/* Logo */}
      <div className="h-16 flex items-center justify-between px-6 border-b border-gray-700 shrink-0">
        <BrandLogo size="md" theme="dark" />
        <button type="button" aria-label="Close navigation" onClick={onClose} className="lg:hidden p-2 text-white"><Icon name="x" className="h-5 w-5" /></button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 overflow-y-auto space-y-0.5 sidebar-scroll">
        {primaryItems.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            isActive={activeNav === item.id}
            onSelect={onSelectNav}
          />
        ))}

        <div className="my-3 border-t border-gray-700" />

        {SECONDARY_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.id}
            item={item}
            isActive={activeNav === item.id}
            onSelect={onSelectNav}
          />
        ))}
      </nav>

      {/* Bottom Settings & Workspace Switcher */}
      <div className="p-4 space-y-2 relative">
        <button
          type="button"
          onClick={() => onSelectNav('settings')}
          className={`w-full group flex items-center gap-3 px-4 py-2 text-left rounded-lg transition-colors cursor-pointer select-none ${
            activeNav === 'settings'
              ? 'bg-sidebar-hover text-white font-medium'
              : 'hover:text-white'
          }`}
        >
          <Icon
            name="settings"
            className={`w-[18px] h-[18px] transition-colors flex-shrink-0 ${
              activeNav === 'settings'
                ? 'text-brand-500'
                : 'text-gray-400 group-hover:text-white'
            }`}
          />
          <span>Settings</span>
        </button>

        {switcherOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => {
                setSwitcherOpen(false);
                setAddingNew(false);
              }}
            />
            <div className="absolute left-3 right-3 bottom-20 max-h-[calc(100dvh-7rem)] overflow-y-auto bg-[#0f172a] border border-gray-700 rounded-xl shadow-2xl z-40 p-2.5 space-y-2">
              <div className="px-2 py-1 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  Switch Workspace
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    onSelectNav('settings');
                  }}
                  className="text-[11px] font-semibold text-brand-500 hover:underline cursor-pointer"
                >
                  Manage
                </button>
              </div>

              <div className="space-y-1 max-h-44 overflow-y-auto">
                {workspaces.map((ws) => {
                  const isCurrent =
                    ws.id === user?.workspaceId ||
                    (ws.company === user?.company && ws.industrialArea === user?.industrialArea);
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => {
                        switchWorkspace(ws);
                        setSwitcherOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-sidebar-hover text-white'
                          : 'text-gray-300 hover:bg-sidebar-hover/60 hover:text-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{ws.company}</div>
                        <div className="text-[11px] text-gray-400 truncate">
                          {ws.industrialArea} • {ws.role}
                        </div>
                      </div>
                      {isCurrent && (
                        <Icon name="check" className="w-3.5 h-3.5 text-brand-500 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {addingNew ? (
                <form
                  onSubmit={handleCreateWorkspace}
                  className="pt-2 border-t border-gray-700/80 space-y-2"
                >
                  <input
                    type="text"
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="Unit / Company name"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-sidebar border border-gray-600 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-brand-500"
                    required
                    autoFocus
                  />
                  <select
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-sidebar border border-gray-600 text-xs text-white focus:outline-none focus:border-brand-500"
                  >
                    <option value="Hingna MIDC">Hingna MIDC</option>
                    <option value="Butibori MIDC">Butibori MIDC</option>
                    <option value="Kalmeshwar MIDC">Kalmeshwar MIDC</option>
                    <option value="MIHAN">MIHAN</option>
                  </select>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAddingNew(false)}
                      className="flex-1 py-1.5 rounded-lg border border-gray-600 text-[11px] font-semibold text-gray-300 hover:bg-sidebar-hover cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-1.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      Create
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingNew(true)}
                  className="w-full pt-2 border-t border-gray-700/80 py-1.5 px-2 text-left text-xs font-semibold text-brand-500 hover:text-brand-100 flex items-center gap-1.5 cursor-pointer"
                >
                  <Icon name="plus" className="w-3.5 h-3.5" /> Add Workspace Unit
                </button>
              )}
              <div className="flex gap-3 border-t border-gray-700 pt-2 text-xs font-semibold text-gray-300">
                <Link to="/login" className="hover:text-white">Sign in</Link>
                <Link to="/register" className="hover:text-white">Sign up</Link>
              </div>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => setSwitcherOpen((prev) => !prev)}
          className={`w-full text-left bg-sidebar-hover hover:bg-gray-600/60 rounded-lg p-3 flex items-center justify-between cursor-pointer select-none transition-colors ${
            switcherOpen ? 'ring-1 ring-brand-500/70' : ''
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-md bg-gray-700/60 flex items-center justify-center flex-shrink-0">
              <Icon name="factory" className="w-4 h-4 text-gray-300" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {user?.company || 'Vidarbha Tools'}
              </div>
              <div className="text-xs text-gray-400 truncate">
                {user?.industrialArea || 'Hingna MIDC'}
              </div>
            </div>
          </div>
          <Icon
            name="chevron-right"
            className={`w-4 h-4 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
              switcherOpen ? '-rotate-90 text-brand-500' : ''
            }`}
          />
        </button>
      </div>
    </aside>
  );
}
