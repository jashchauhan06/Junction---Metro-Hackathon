import { useState } from 'react';
import Icon from './Icon';

/** Top header bar with breadcrumb, global search, notifications popover, and profile menu. */
export default function Header({
  currentSection,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  user,
  onSignOut,
  notifications = [],
  onMarkAllRead,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      onSearchSubmit?.();
    }
  };

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 flex-shrink-0 relative z-30">
      <div className="text-sm text-gray-500">
        Workspace <span className="mx-2">/</span>{' '}
        <span className="text-gray-900 font-medium">{currentSection}</span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
            <Icon name="search" className="w-4 h-4 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search anything"
            className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500 w-64 bg-gray-50"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Notifications"
            className="relative cursor-pointer p-1 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <Icon name="bell" className="w-5 h-5" />
            {unreadCount > 0 && (
              <div className="absolute top-0.5 right-0.5 w-2.5 h-2.5 bg-brand-500 rounded-full border-2 border-white" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-30 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-900">Notifications</span>
                  <button
                    type="button"
                    onClick={() => onMarkAllRead?.()}
                    className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 text-xs ${item.unread ? 'bg-brand-50/40' : 'bg-white'}`}
                    >
                      <div className="font-semibold text-gray-900">{item.title}</div>
                      <div className="text-gray-500 mt-0.5">{item.detail}</div>
                      <div className="text-[11px] text-gray-400 mt-1">{item.time}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 border-l pl-6">
          <img
            src={user?.avatarUrl || 'https://i.pravatar.cc/150?img=11'}
            alt="Profile"
            className="w-8 h-8 rounded-full border border-gray-200"
          />
          <span className="text-sm font-medium">{user?.name || 'Jash Chauhan'}</span>
          <button
            type="button"
            onClick={onSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="ml-1 p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <Icon name="log-out" className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
