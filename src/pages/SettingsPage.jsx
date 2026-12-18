import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import { useAuth } from '../context/AuthContext';

/** Workspace profile, verification, team roles, privacy, and SOS alert settings. */
export default function SettingsPage() {
  const { user, signUpWorkspace } = useAuth();
  const [company, setCompany] = useState(user?.company || 'Vidarbha Tools');
  const [industrialArea, setIndustrialArea] = useState(user?.industrialArea || 'Hingna MIDC');
  const [location, setLocation] = useState(user?.location || 'Nagpur');
  const [gstin, setGstin] = useState(user?.gstin || '27AABCV4821K1Z5');
  const [privateMatching, setPrivateMatching] = useState(true);
  const [sosAlerts, setSosAlerts] = useState(user?.sosAlerts ?? true);
  const [autoExpand, setAutoExpand] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setCompany(user?.company || 'Vidarbha Tools');
    setIndustrialArea(user?.industrialArea || 'Hingna MIDC');
    setLocation(user?.location || 'Nagpur');
    setGstin(user?.gstin || '27AABCV4821K1Z5');
  }, [user?.workspaceId, user?.company, user?.industrialArea, user?.location, user?.gstin]);

  const [members, setMembers] = useState([
    { name: user?.name || 'Jash Chauhan', role: 'Admin / Operations', email: user?.email || 'jash@vidarbhatools.in' },
    { name: 'Rohan Deshmukh', role: 'Maintenance Supervisor', email: 'rohan@vidarbhatools.in' },
    { name: 'Sneha Kulkarni', role: 'Storekeeper', email: 'store@vidarbhatools.in' },
  ]);
  const [inviteEmail, setInviteEmail] = useState('');

  const handleSave = (e) => {
    e.preventDefault();
    signUpWorkspace({
      company: company.trim() || 'Vidarbha Tools',
      industrialArea,
      location: location.trim() || 'Nagpur',
      gstin: gstin.trim(),
      sosAlerts,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleInvite = (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setMembers((prev) => [
      ...prev,
      { name: inviteEmail.split('@')[0], role: 'Operator', email: inviteEmail.trim() },
    ]);
    setInviteEmail('');
  };

  return (
    <div className="settings-layout grid grid-cols-12 gap-6">
      {/* Business Profile & Verification */}
      <form
        onSubmit={handleSave}
        className="col-span-7 bg-white border border-gray-200 rounded-xl shadow-sm p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h3 className="font-bold text-lg text-gray-900">Business Profile &amp; Verification</h3>
            <p className="text-xs text-gray-500">
              Visible to verified factories and suppliers across {industrialArea}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-100">
            <Icon name="shield-check" className="w-3.5 h-3.5" /> MIDC Verified
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Company Name</label>
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">GSTIN</label>
            <input
              type="text"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Industrial Area
            </label>
            <select
              value={industrialArea}
              onChange={(e) => setIndustrialArea(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:border-brand-500"
            >
              <option value="Hingna MIDC">Hingna MIDC</option>
              <option value="Butibori MIDC">Butibori MIDC</option>
              <option value="Kalmeshwar MIDC">Kalmeshwar MIDC</option>
              <option value="MIHAN">MIHAN</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">City / Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <label className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-gray-900">Private Inventory Matching</div>
              <div className="text-xs text-gray-500">
                Match spare queries silently without exposing full stock list publicly
              </div>
            </div>
            <input
              type="checkbox"
              checked={privateMatching}
              onChange={(e) => setPrivateMatching(e.target.checked)}
              className="w-4 h-4 accent-brand-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-gray-900">Emergency SOS Notifications</div>
              <div className="text-xs text-gray-500">
                Instant alerts when nearby plants broadcast urgent spare requests
              </div>
            </div>
            <input
              type="checkbox"
              checked={sosAlerts}
              onChange={(e) => setSosAlerts(e.target.checked)}
              className="w-4 h-4 accent-brand-500"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-100 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-gray-900">Auto-Expand SOS Radius</div>
              <div className="text-xs text-gray-500">
                Expand from 5 km to 10 km if no offer arrives within 10 minutes
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoExpand}
              onChange={(e) => setAutoExpand(e.target.checked)}
              className="w-4 h-4 accent-brand-500"
            />
          </label>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 text-white text-sm font-semibold cursor-pointer"
          >
            Save Preferences
          </button>
          {saved && (
            <span className="text-xs font-semibold text-green-600 flex items-center gap-1">
              <Icon name="check-circle-2" className="w-4 h-4" /> Saved to workspace
            </span>
          )}
        </div>
      </form>

      {/* Team Members */}
      <div className="col-span-5 bg-white border border-gray-200 rounded-xl shadow-sm p-6 flex flex-col justify-between">
        <div>
          <h3 className="font-bold text-lg text-gray-900">Team &amp; Roles</h3>
          <p className="text-xs text-gray-500 mb-4">
            Authorize storekeepers and supervisors to quote &amp; confirm handovers
          </p>

          <div className="space-y-3">
            {members.map((m) => (
              <div
                key={m.email}
                className="p-3 rounded-lg border border-gray-100 bg-gray-50/70 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-gray-900">{m.name}</div>
                  <div className="text-xs text-gray-500">{m.email}</div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded bg-white border border-gray-200 text-gray-700">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleInvite} className="mt-6 pt-4 border-t border-gray-100 space-y-2.5">
          <label className="block text-xs font-semibold text-gray-600">Invite Team Member</label>
          <div className="flex gap-2">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@vidarbhatools.in"
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-sidebar hover:bg-sidebar-hover text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Icon name="user-plus" className="w-3.5 h-3.5" /> Invite
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
