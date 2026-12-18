import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lottie } from 'lottie-react';
import successAnimation from '../../assets/login-success.json';
import failAnimation from '../../assets/login-failed.json';
import { useAuth } from '../../context/AuthContext';
import BrandLogo from '../BrandLogo';
import Icon from '../Icon';

function GoogleLogo() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export default function Login({ onSwitchToRegister }) {
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showFail, setShowFail] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password state
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState(null);

  const navigate = useNavigate();
  const { signInWithCredentials, signInWithGoogle, rememberedEmailKey } = useAuth();

  useEffect(() => {
    const savedEmail = localStorage.getItem(rememberedEmailKey);
    if (savedEmail) {
      setSignInEmail(savedEmail);
      setRememberMe(true);
    }
  }, [rememberedEmailKey]);

  const triggerSuccessRedirect = (commitAuth) => {
    setShowSuccess(true);
    setTimeout(() => {
      commitAuth();
      navigate('/', { replace: true });
    }, 1900);
  };

  const handleSignIn = (e) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);

      if (!signInEmail.trim() || signInPassword.length < 6) {
        setAuthError('Please enter a valid work email and password (min 6 characters).');
        setShowFail(true);
        setTimeout(() => {
          setShowFail(false);
          setSignInPassword('');
        }, 2000);
        return;
      }

      triggerSuccessRedirect(() =>
        signInWithCredentials({ email: signInEmail.trim(), rememberMe })
      );
    }, 350);
  };

  const handleGoogleSignIn = () => {
    if (showSuccess || isLoading) return;
    setAuthError(null);
    triggerSuccessRedirect(() => signInWithGoogle());
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotMessage(null);

    setTimeout(() => {
      setForgotLoading(false);
      setForgotMessage('If an account exists, a reset link has been sent to your work inbox.');
    }, 450);
  };

  const openForgot = () => {
    setForgotEmail(signInEmail);
    setForgotMessage(null);
    setShowForgot(true);
  };

  return (
    <div className="form-box sign-in-box relative">
      {showSuccess && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-50 flex flex-col items-center justify-center rounded-[28px]">
          <div className="w-56 h-56 flex items-center justify-center">
            <Lottie src={successAnimation} autoplay loop={false} className="w-full h-full" />
          </div>
          <p className="text-lg font-extrabold text-gray-900 mt-1">Access Granted</p>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
            Redirecting to Dashboard...
          </p>
        </div>
      )}

      {showFail && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-md z-50 flex flex-col items-center justify-center rounded-[28px]">
          <div className="w-56 h-56 flex items-center justify-center">
            <Lottie src={failAnimation} autoplay loop={false} className="w-full h-full" />
          </div>
          <p className="text-lg font-extrabold text-red-600 mt-1">Access Denied</p>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">
            Invalid Credentials
          </p>
        </div>
      )}

      {/* Forgot Password View */}
      {showForgot && (
        <div className="absolute inset-0 bg-white z-40 flex flex-col justify-center rounded-[28px] p-10">
          <div className="mb-7">
            <div className="mb-5">
              <BrandLogo size="sm" theme="light" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Forgot Password</h2>
            <p className="text-gray-500 text-sm mt-1">
              We&apos;ll send a reset link to your registered work email
            </p>
          </div>

          {forgotMessage && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-medium flex items-center gap-2">
              <Icon name="check-circle-2" className="w-4 h-4 flex-shrink-0" />
              <span>{forgotMessage}</span>
            </div>
          )}

          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="input-group">
              <span className="tag">Work Email</span>
              <input
                type="email"
                placeholder="ops@vidarbhatools.in"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="btn-brand flex items-center justify-center gap-2"
              disabled={forgotLoading}
            >
              {forgotLoading ? (
                <>
                  <Icon name="loader-2" className="w-4 h-4 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <Icon name="send" className="w-4 h-4" />
                  <span>Send Reset Link</span>
                </>
              )}
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShowForgot(false)}
            className="mt-6 text-xs font-semibold text-brand-600 hover:text-brand-500 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Icon name="arrow-left" className="w-3.5 h-3.5" />
            Back to Login
          </button>
        </div>
      )}

      {/* Main Login View */}
      <div className="mb-6">
        <div className="mb-4 md:hidden">
          <BrandLogo size="sm" theme="light" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Partner Sign In</h2>
        <p className="text-gray-500 text-sm mt-1">
          Access your Hingna MIDC spare-parts workspace
        </p>
      </div>

      {authError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-medium">
          {authError}
        </div>
      )}

      <form onSubmit={handleSignIn} className="space-y-4">
        <div className="input-group">
          <span className="tag">Work Email</span>
          <input
            type="email"
            placeholder="jash@vidarbhatools.in"
            value={signInEmail}
            onChange={(e) => setSignInEmail(e.target.value)}
            required
          />
        </div>

        <div className="input-group">
          <div className="flex justify-between items-center">
            <span className="tag">Password</span>
            <button
              type="button"
              onClick={openForgot}
              className="text-[11px] font-semibold text-brand-600 hover:text-brand-500 mb-1.5 transition-colors cursor-pointer"
            >
              Forgot?
            </button>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              value={signInPassword}
              onChange={(e) => setSignInPassword(e.target.value)}
              className="pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              tabIndex={-1}
            >
              <Icon name={showPassword ? 'eye-off' : 'eye'} className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pb-1">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-600 select-none cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 rounded accent-brand-500"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
            />
            Remember me
          </label>
          <span className="text-[11px] text-gray-400">Any email + 6+ char password</span>
        </div>

        <button
          type="submit"
          className="btn-brand flex items-center justify-center gap-2"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Icon name="loader-2" className="w-4 h-4 animate-spin" />
              <span>Authenticating...</span>
            </>
          ) : (
            <span>Enter Dashboard</span>
          )}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-gray-200" />
          <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            or
          </span>
          <div className="flex-grow border-t border-gray-200" />
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-semibold text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
        >
          <GoogleLogo />
          <span>Continue with Google</span>
        </button>
      </form>

      <div className="mt-5 text-center md:hidden">
        <button
          type="button"
          onClick={onSwitchToRegister}
          className="text-xs font-semibold text-brand-600 hover:underline cursor-pointer"
        >
          Need a workspace? Create Business Account
        </button>
      </div>
    </div>
  );
}
