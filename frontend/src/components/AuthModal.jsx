import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Shield, Eye, EyeOff, LogIn, UserPlus, Mail, Lock, User, AlertTriangle, Loader2 } from 'lucide-react';
import FocusTrap from 'focus-trap-react';

export default function AuthModal() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [isSetup, setIsSetup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/auth/setup-status', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (data.setup_required || data.user_count === 0) {
          setIsSetup(true);
          setMode('register');
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        if (password.length < 8) {
          setError('Password must be at least 8 characters.');
          setLoading(false);
          return;
        }
        await register(email, password, fullName);
      }
    } catch (err) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    if (isSetup) return;
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
  };

  return (
    <div className="auth-overlay">
      <FocusTrap>
        <div
          className="auth-container"
          role="dialog"
          aria-modal="true"
          aria-label={isSetup ? 'Initial Setup' : 'Sign In'}
        >
          {/* Brand header */}
          <div className="auth-header">
            <div className="auth-brand-row">
              <Shield size={26} strokeWidth={2.2} className="auth-brand-icon" />
              <h1 className="auth-title">
                {isSetup ? 'Initial Setup' : 'Lumina'}
              </h1>
            </div>
            {isSetup && (
              <div className="auth-setup-banner">
                <Shield size={14} />
                <span>Primary Administrator Bootstrap</span>
              </div>
            )}
            <p className="auth-subtitle">
              {isSetup
                ? 'Create the primary root administrator account to bootstrap this sovereign instance.'
                : mode === 'login'
                ? 'Sign in to your sovereign workspace'
                : 'Create your sovereign workspace'}
            </p>
          </div>

          {/* Error callout */}
          {error && (
            <div className="auth-error-callout animate-fade-in">
              <AlertTriangle size={14} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            {mode === 'register' && (
              <div className="auth-field animate-fade-in">
                <label htmlFor="auth-name">
                  <User size={14} />
                  <span>Full Name</span>
                </label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email">
                <Mail size={14} />
                <span>Email</span>
              </label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                autoFocus
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password">
                <Lock size={14} />
                <span>Password</span>
              </label>
              <div className="auth-password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={mode === 'register' ? 'Min 8 characters' : 'Enter password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={loading}
              id="btn-auth-submit"
            >
              {loading ? (
                <Loader2 size={18} className="auth-spinner" />
              ) : mode === 'login' ? (
                <>
                  <LogIn size={16} />
                  <span>Sign In</span>
                </>
              ) : (
                <>
                  <UserPlus size={16} />
                  <span>Create Account</span>
                </>
              )}
            </button>
          </form>

          {!isSetup && (
            <div className="auth-mode-toggle">
              <span>{mode === 'login' ? "Don't have an account?" : 'Already have an account?'}</span>
              <button type="button" className="btn-link" onClick={toggleMode}>
                {mode === 'login' ? 'Sign Up' : 'Sign In'}
              </button>
            </div>
          )}

          <div className="auth-footer-badge">
            <Shield size={12} />
            <span>Air-Gapped · Zero Telemetry · On-Device Only</span>
          </div>
        </div>
      </FocusTrap>
    </div>
  );
}
