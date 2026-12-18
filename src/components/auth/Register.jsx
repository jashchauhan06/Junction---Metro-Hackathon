import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lottie } from 'lottie-react';
import successAnimation from '../../assets/login-success.json';
import { useAuth } from '../../context/AuthContext';
import Icon from '../Icon';

const BUSINESS_TYPES = [
  'Factory / Mfg. Unit',
  'Spare Parts Dealer',
  'Industrial Repair Shop',
];

const INDUSTRIAL_AREAS = ['Hingna MIDC', 'Butibori MIDC', 'Kalmeshwar MIDC', 'MIHAN'];

const PART_CATEGORIES = ['Bearings', 'Sensors', 'Valves', 'Seals', 'Belts', 'Fasteners'];

function CustomSelect({ label, value, options, isOpen, onToggle, onSelect }) {
  return (
    <div className="input-group relative">
      <span className="tag">{label}</span>
      <div className="relative">
        <button
          type="button"
          onClick={onToggle}
          className={`w-full bg-[#f8fafc] border-[1.5px] px-3.5 py-[11px] rounded-[12px] text-[13.5px] font-medium text-left flex items-center justify-between gap-2 transition-all cursor-pointer select-none ${
            isOpen
              ? 'border-brand-500 bg-white shadow-[0_0_0_4px_rgba(249,115,22,0.12)]'
              : 'border-[#e2e8f0] hover:border-gray-300'
          }`}
        >
          <span className="text-slate-900 truncate">{value}</span>
          <Icon
            name="chevron-down"
            className={`w-3.5 h-3.5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-brand-500' : ''
            }`}
          />
        </button>

        {isOpen && (
          <>
            <div className="fixed inset-0 z-20" onClick={onToggle} />
            <div className="absolute left-0 right-0 bottom-full mb-1.5 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden z-30 py-1">
              {options.map((option) => {
                const selected = value === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onSelect(option)}
                    className={`w-full px-3.5 py-2.5 text-[13px] font-medium text-left transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      selected
                        ? 'bg-brand-50 text-brand-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="truncate">{option}</span>
                    {selected && <Icon name="check" className="w-3.5 h-3.5 flex-shrink-0" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function Register({ onSwitchToLogin }) {
  const [step, setStep] = useState(1);
  const [workspaceMode, setWorkspaceMode] = useState('create'); // 'create' | 'invite'

  // Step 1 fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [company, setCompany] = useState('');
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [designation, setDesignation] = useState('');
  const [industrialArea, setIndustrialArea] = useState(INDUSTRIAL_AREAS[0]);
  const [location, setLocation] = useState('Nagpur');
  const [inviteCode, setInviteCode] = useState('');

  // Step 2: Verification & Onboarding
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [gstin, setGstin] = useState('');
  const [selectedCategories, setSelectedCategories] = useState(['Bearings', 'Sensors']);
  const [sosAlerts, setSosAlerts] = useState(true);

  const [authError, setAuthError] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);

  const navigate = useNavigate();
  const { signUpWorkspace } = useAuth();

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleStepOne = (e) => {
    e.preventDefault();
    setAuthError(null);

    if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    if (workspaceMode === 'invite' && !inviteCode.trim()) {
      setAuthError('Please enter your workspace invitation code.');
      return;
    }

    setStep(2);
  };

  const completeRegistration = (skippedOnboarding = false) => {
    if (showSuccess) return;
    setAuthError(null);
    setShowSuccess(true);

    const profile = {
      name: name.trim() || 'Jash Chauhan',
      email: email.trim() || 'jash@vidarbhatools.in',
      phone: phone.trim(),
      company:
        workspaceMode === 'invite'
          ? 'Vidarbha Tools'
          : company.trim() || 'Vidarbha Tools',
      businessType,
      designation: designation.trim() || 'Plant Manager',
      industrialArea,
      location: location.trim() || 'Nagpur',
      gstin: skippedOnboarding ? '' : gstin.trim(),
      categories: skippedOnboarding ? [] : selectedCategories,
      sosAlerts,
    };

    setTimeout(() => {
      signUpWorkspace(profile);
      navigate('/', { replace: true });
    }, 1900);
  };

  return (
    <div className="form-box sign-up-box relative">
      {showSuccess && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-50 flex flex-col items-center justify-center rounded-[28px]">
          <div className="w-56 h-56 flex items-center justify-center">
            <Lottie src={successAnimation} autoplay loop={false} className="w-full h-full" />
          </div>
          <p className="text-lg font-extrabold text-gray-900 mt-1">Workspace Ready</p>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
            Redirecting to Dashboard...
          </p>
        </div>
      )}

      {/* Header & Step Indicator */}
      <div className="mb-4 space-y-3">
        <div className="space-y-2 lg:hidden">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-gray-500">Workspace setup</span>
            <span className="text-brand-600">Step {step} of 2</span>
          </div>
          <div role="progressbar" aria-label="Workspace setup" aria-valuemin={1} aria-valuemax={2} aria-valuenow={step}
            className="flex gap-1.5">
            {[1, 2].map(n => <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? 'bg-brand-500' : 'bg-gray-200'}`} />)}
          </div>
        </div>
        <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            {step === 1 ? 'Create Workspace' : 'Verify & Onboard'}
          </h2>
          <p className="text-gray-500 text-xs mt-1">
            {step === 1
              ? 'Register your plant, dealership, or join via invite'
              : 'Optional OTP, GSTIN & emergency SOS preferences'}
          </p>
        </div>
        <span className="hidden shrink-0 lg:inline text-[11px] font-bold text-brand-600 bg-brand-50 border border-brand-100 px-2.5 py-1 rounded-full">
          Step {step} / 2
        </span>
        </div>
      </div>

      {authError && (
        <div className="mb-3 p-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
          {authError}
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={handleStepOne} className="space-y-3">
          {/* Create vs Join Workspace Toggle */}
          <div className="workspace-mode-toggle grid grid-cols-2 gap-1.5 bg-gray-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setWorkspaceMode('create')}
              className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                workspaceMode === 'create'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Create Workspace
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceMode('invite')}
              className={`py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                workspaceMode === 'invite'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Join by Invite
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <span className="tag">Full Name</span>
              <input
                type="text"
                placeholder="Jash Chauhan"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <span className="tag">Phone</span>
              <input
                type="tel"
                placeholder="+91 98230 00000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <span className="tag">Work Email</span>
              <input
                type="email"
                placeholder="ops@company.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <span className="tag">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min 6 chars"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-9"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  tabIndex={-1}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {workspaceMode === 'create' ? (
            <>
              <div className="grid grid-cols-12 gap-2.5">
                <div className="input-group col-span-5">
                  <span className="tag">Company Name</span>
                  <input
                    type="text"
                    placeholder="Vidarbha Tools"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    required
                  />
                </div>
                <div className="input-group col-span-4">
                  <span className="tag">Designation</span>
                  <input
                    type="text"
                    placeholder="Plant Head"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    required
                  />
                </div>
                <div className="input-group col-span-3">
                  <span className="tag">Location</span>
                  <input
                    type="text"
                    placeholder="Nagpur"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Business Type"
                  value={businessType}
                  options={BUSINESS_TYPES}
                  isOpen={openDropdown === 'businessType'}
                  onToggle={() =>
                    setOpenDropdown((prev) => (prev === 'businessType' ? null : 'businessType'))
                  }
                  onSelect={(val) => {
                    setBusinessType(val);
                    setOpenDropdown(null);
                  }}
                />
                <CustomSelect
                  label="Industrial Area"
                  value={industrialArea}
                  options={INDUSTRIAL_AREAS}
                  isOpen={openDropdown === 'industrialArea'}
                  onToggle={() =>
                    setOpenDropdown((prev) =>
                      prev === 'industrialArea' ? null : 'industrialArea'
                    )
                  }
                  onSelect={(val) => {
                    setIndustrialArea(val);
                    setOpenDropdown(null);
                  }}
                />
              </div>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="input-group">
                <span className="tag">Invite Code</span>
                <input
                  type="text"
                  placeholder="HINGNA-VT-2026"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  required
                />
              </div>
              <div className="input-group">
                <span className="tag">Designation</span>
                <input
                  type="text"
                  placeholder="Procurement Lead"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <button type="submit" className="btn-brand flex items-center justify-center gap-2 mt-2">
            <span>Continue to Verification</span>
            <Icon name="arrow-right" className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="input-group">
              <div className="flex items-center justify-between">
                <span className="tag">Email / Mobile OTP</span>
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(true);
                    setOtp('123456');
                  }}
                  className="text-[11px] font-semibold text-brand-600 hover:underline mb-1.5 cursor-pointer"
                >
                  {otpSent ? 'Resent' : 'Send OTP'}
                </button>
              </div>
              <input
                type="text"
                placeholder="6-digit OTP (optional)"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                maxLength={6}
              />
            </div>

            <div className="input-group">
              <span className="tag">GSTIN (Optional)</span>
              <input
                type="text"
                placeholder="27AABCU9603R1ZM"
                value={gstin}
                onChange={(e) => setGstin(e.target.value.toUpperCase())}
              />
            </div>
          </div>

          <div>
            <span className="tag">Part Categories You Deal In</span>
            <div className="flex flex-wrap gap-2 mt-1">
              {PART_CATEGORIES.map((cat) => {
                const selected = selectedCategories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      selected
                        ? 'bg-brand-50 border-brand-500 text-brand-600'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {selected && <Icon name="check" className="w-3 h-3" />}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-gray-900">
                Emergency SOS Notifications
              </div>
              <div className="text-[11px] text-gray-500">
                Receive instant alerts for urgent spare requests in {industrialArea}
              </div>
            </div>
            <input
              type="checkbox"
              checked={sosAlerts}
              onChange={(e) => setSosAlerts(e.target.checked)}
              className="w-4 h-4 accent-brand-500"
            />
          </label>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-3 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => completeRegistration(false)}
              className="btn-brand flex-1 flex items-center justify-center gap-2"
            >
              <span>Complete Setup &amp; Enter Dashboard</span>
              <Icon name="arrow-right" className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => completeRegistration(true)}
            className="w-full text-center text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
          >
            Skip verification &amp; import stock later →
          </button>
        </div>
      )}

      <div className="mt-4 text-center md:hidden">
        <button
          type="button"
          onClick={onSwitchToLogin}
          className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer"
        >
          Already have a workspace? Sign In
        </button>
      </div>
    </div>
  );
}
