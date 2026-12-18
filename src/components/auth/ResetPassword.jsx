import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import BrandLogo from '../BrandLogo';
import Icon from '../Icon';
import './Auth.css';

export default function ResetPassword() {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleReset = (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setMessage('Password updated successfully! Redirecting to login...');
      setTimeout(() => navigate('/login'), 1800);
    }, 450);
  };

  return (
    <div className="auth-page-container">
      <div className="background-layer">
        <div className="floating-node w-32 h-32" style={{ top: '10%', left: '15%' }} />
        <div
          className="floating-node w-48 h-48"
          style={{ bottom: '10%', right: '10%', animationDelay: '-5s' }}
        />
      </div>

      <div className="flex items-center justify-center w-full p-4 relative z-10">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 p-10 relative">
          <div className="flex items-center justify-center mb-7">
            <BrandLogo size="md" theme="light" />
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Set New Password</h2>
            <p className="text-gray-500 text-sm mt-1">Enter your new workspace password below</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm font-medium flex items-center gap-2">
              <Icon name="check-circle-2" className="w-4 h-4 flex-shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleReset} className="space-y-4">
            <div className="input-group">
              <span className="tag">New Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  tabIndex={-1}
                >
                  <Icon name={showPassword ? 'eye-off' : 'eye'} className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="input-group">
              <span className="tag">Confirm New Password</span>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                  tabIndex={-1}
                >
                  <Icon name={showConfirmPassword ? 'eye-off' : 'eye'} className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-brand flex items-center justify-center gap-2 w-full"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Icon name="loader-2" className="w-4 h-4 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Update Password</span>
              )}
            </button>
          </form>

          <div className="text-center mt-6">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="text-xs font-semibold text-brand-600 hover:text-brand-500 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Icon name="arrow-left" className="w-3.5 h-3.5" /> Back to Login
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
