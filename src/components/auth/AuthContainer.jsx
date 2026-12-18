import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BrandLogo from '../BrandLogo';
import Login from './Login';
import Register from './Register';
import './Auth.css';

export default function AuthContainer() {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = location.pathname === '/register';
  const previousMode = useRef(isActive);
  const [showOverlaySignUp, setShowOverlaySignUp] = useState(isActive);

  useLayoutEffect(() => {
    if (previousMode.current !== isActive && window.matchMedia('(max-width: 1023px)').matches) {
      window.scrollTo(0, 0);
    }
    previousMode.current = isActive;
  }, [isActive]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setShowOverlaySignUp(isActive);
    }, 300);
    return () => clearTimeout(timeout);
  }, [isActive]);

  const toggleMode = () => {
    navigate(isActive ? '/login' : '/register');
  };

  return (
    <div className="auth-page-container">
      {/* Background isolation */}
      <div className="background-layer">
        <div className="floating-node w-32 h-32" style={{ top: '10%', left: '15%' }} />
        <div
          className="floating-node w-48 h-48"
          style={{ bottom: '10%', right: '10%', animationDelay: '-5s' }}
        />
      </div>

      {/* Auth Wrapper */}
      <div className={`auth-wrapper ${isActive ? 'active' : ''}`} id="authWrapper">
        {/* Sliding Overlay */}
        <div className="overlay-panel">
          <div className="flex items-center justify-between">
            <BrandLogo size="md" theme="dark" />
            <span className="text-xs font-medium text-slate-400">Hingna MIDC</span>
          </div>

          {!showOverlaySignUp ? (
            <div id="overlay-signin">
              <h1 className="text-3xl font-bold mb-3 leading-snug tracking-tight">
                Source industrial spares from nearby plants.
              </h1>
              <p className="text-slate-300 text-sm mb-8 leading-relaxed">
                Check real-time local stock, compare supplier arrival times, and reserve critical
                parts before line downtime adds up.
              </p>
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-slate-400">New to SpareGrid?</div>
                <button
                  type="button"
                  className="bg-white text-slate-900 hover:bg-slate-100 px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer"
                  onClick={toggleMode}
                >
                  Create Business Account
                </button>
              </div>
            </div>
          ) : (
            <div id="overlay-signup">
              <h1 className="text-3xl font-bold mb-3 leading-snug tracking-tight">
                Welcome back.
              </h1>
              <p className="text-slate-300 text-sm mb-8 leading-relaxed">
                Sign in to manage active part requests, supplier quotes, inventory levels, and
                handover OTPs for your facility.
              </p>
              <div className="space-y-2.5">
                <div className="text-xs font-medium text-slate-400">Already have a workspace?</div>
                <button
                  type="button"
                  className="bg-white text-slate-900 hover:bg-slate-100 px-6 py-2.5 rounded-xl font-semibold text-sm transition-colors cursor-pointer"
                  onClick={toggleMode}
                >
                  Sign In
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/10 text-xs">
            <div>
              <div className="font-semibold text-white">Nagpur Cluster</div>
              <div className="text-slate-400 mt-0.5">Hingna &amp; Wadi</div>
            </div>
            <div>
              <div className="font-semibold text-white">24 min</div>
              <div className="text-slate-400 mt-0.5">Avg. dispatch</div>
            </div>
            <div>
              <div className="font-semibold text-white">86 categories</div>
              <div className="text-slate-400 mt-0.5">Live stock</div>
            </div>
          </div>
        </div>

        <Login onSwitchToRegister={() => navigate('/register')} />
        <Register onSwitchToLogin={() => navigate('/login')} />
      </div>
    </div>
  );
}
