import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

function getInitials(name = 'Workspace User') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function UserAvatar({ user, sizeClass = 'h-8 w-8 text-xs' }) {
  const cleanUrl =
    user?.avatarUrl && !user.avatarUrl.includes('pravatar.cc') ? user.avatarUrl : '';
  if (cleanUrl) {
    return (
      <img
        src={cleanUrl}
        alt={user?.name || 'Profile'}
        className={`${sizeClass} rounded-full border border-gray-200 object-cover`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-sidebar text-white font-semibold flex items-center justify-center flex-shrink-0 ring-1 ring-gray-200 select-none`}
    >
      {getInitials(user?.name)}
    </div>
  );
}

/** Top header bar with breadcrumb, global search, notifications popover, and profile menu. */
export default function Header({
  currentSection,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  user,
  notifications = [],
  onMarkAllRead,
  onOpenProfile,
  onOpenNavigation,
}) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const { signOut } = useAuth();
  useEffect(() => {
    if (!profileOpen) return;
    const closeOutside = event => { if (!profileRef.current?.contains(event.target)) setProfileOpen(false); };
    const closeOnEscape = event => { if (event.key === 'Escape') setProfileOpen(false); };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => { document.removeEventListener('pointerdown', closeOutside); document.removeEventListener('keydown', closeOnEscape); };
  }, [profileOpen]);
  const unreadCount = notifications.filter((n) => n.unread).length;

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      setSearchOpen(false);
      onSearchSubmit?.();
    }
  };

  return (
    <header className="workspace-header min-h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 flex-shrink-0 relative z-30">
      <div className="flex min-w-0 items-center gap-2 text-sm text-gray-500">
        <button type="button" aria-label="Open navigation" onClick={onOpenNavigation} className="lg:hidden flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-700"><Icon name="menu" className="h-5 w-5" /></button>
        <span className="hidden sm:inline">Workspace <span className="mx-2">/</span></span>{' '}
        <span className="text-gray-900 font-medium">{currentSection}</span>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 lg:gap-6">
        <button type="button" aria-label="Toggle search" aria-expanded={searchOpen} onClick={() => setSearchOpen(v => !v)} className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-gray-600"><Icon name="search" className="h-5 w-5" /></button>
        <div className={`header-search relative ${searchOpen ? 'search-open' : ''}`}>
          <div className="pointer-events-none absolute inset-y-0 left-0 pl-3 flex items-center">
            <Icon name="search" className="w-4 h-4 text-gray-400" />
          </div>
          <input
            type="search"
            aria-label="Search anything"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search anything"
            className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500 w-full md:w-48 lg:w-64 bg-gray-50"
          />
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => { setNotifOpen(prev => !prev); setProfileOpen(false); }}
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
              <div className="mobile-popover absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-30 overflow-hidden">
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

        <div ref={profileRef} className="relative border-l border-gray-200 pl-2 sm:pl-4 lg:pl-6">
          <button type="button" aria-label="Profile menu" aria-expanded={profileOpen} aria-controls="profile-card"
            onClick={() => { setProfileOpen(v => !v); setNotifOpen(false); }} className="flex items-center gap-3 rounded-lg text-sm font-medium hover:text-brand-600 cursor-pointer">
            <UserAvatar user={user} sizeClass="h-8 w-8 text-xs" />
            <span className="hidden lg:inline">{user?.name || 'Workspace user'}</span><Icon name="chevron-down" className="hidden lg:block h-4 w-4 text-gray-500" />
          </button>
          {profileOpen && <section id="profile-card" aria-label="Profile card" className="absolute right-0 top-full z-40 mt-3 w-72 rounded-xl border border-gray-200 bg-white p-4 shadow-xl">
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
              <UserAvatar user={user} sizeClass="h-12 w-12 text-base" />
              <div className="min-w-0"><div className="font-bold text-gray-900">{user?.name}</div><div className="break-all text-xs text-gray-500">{user?.email}</div></div>
            </div>
            <div className="space-y-1 py-3 text-sm"><div className="font-semibold text-gray-800">{user?.company}</div>
              <div className="text-xs text-gray-500">{user?.designation || 'Workspace member'}</div>
              <div className="text-xs text-gray-500">{user?.industrialArea}, {user?.location}</div></div>
            <div className="space-y-1 border-t border-gray-100 pt-2">
              <button type="button" onClick={() => { setProfileOpen(false); onOpenProfile?.(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-gray-700 hover:bg-gray-50"><Icon name="settings" className="h-4 w-4" /> Profile settings</button>
              <button type="button" onClick={() => { setProfileOpen(false); signOut(); navigate('/login', { replace: true }); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"><Icon name="log-out" className="h-4 w-4" /> Log out</button>
            </div>
          </section>}
        </div>
      </div>
    </header>
  );
}
