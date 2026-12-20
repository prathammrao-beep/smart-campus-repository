import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  GraduationCap,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import Logo from '../../components/common/Logo';
import Modal from '../../components/common/Modal';
import api, { extractErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const LoginPage = ({ portalRole = 'student' }) => {
  const isAdminPortal = portalRole === 'admin';
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetStep, setResetStep] = useState(1);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        email: email.trim(),
        password,
        rememberMe,
        expectedRole: portalRole,
      });
      setSuccess(`Welcome back, ${user.fullName}! Redirecting...`);
      const target =
        location.state?.from?.pathname || (user.role === 'admin' ? '/admin' : '/student');
      setTimeout(() => navigate(target, { replace: true }), 400);
    } catch (err) {
      setError(extractErrorMessage(err, 'Login failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetMessage('');
    setResetLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: resetEmail });
      setResetMessage(data.message);
      if (data.devResetToken) {
        setResetToken(data.devResetToken);
      }
      setResetStep(2);
    } catch (err) {
      setResetError(extractErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleCompleteReset = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetMessage('');
    if (newPassword.length < 8) {
      setResetError('New password must be at least 8 characters.');
      return;
    }
    setResetLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token: resetToken,
        newPassword,
      });
      setResetMessage(data.message);
      setTimeout(() => {
        setForgotOpen(false);
        setResetStep(1);
        setResetToken('');
        setNewPassword('');
        setSuccess('Password reset complete. Please sign in.');
      }, 1000);
    } catch (err) {
      setResetError(extractErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div
        className={`relative hidden flex-col justify-between p-12 text-white lg:col-span-5 lg:flex ${
          isAdminPortal
            ? 'bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900'
            : 'bg-gradient-to-br from-indigo-950 via-indigo-900 to-sky-900'
        }`}
      >
        <div>
          <Link to="/">
            <Logo size="lg" dark />
          </Link>
        </div>

        <div className="my-auto">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
            {isAdminPortal ? (
              <>
                <ShieldCheck className="h-4 w-4" /> Administrator Access
              </>
            ) : (
              <>
                <GraduationCap className="h-4 w-4" /> Student Portal
              </>
            )}
          </div>
          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight">
            {isAdminPortal
              ? 'Manage, Review & Preserve Academic Integrity.'
              : 'Submit, Track & Discover Campus Innovations.'}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-indigo-100/85">
            {isAdminPortal
              ? 'Authorize student accounts, inspect TF-IDF similarity alerts, approve or revise project submissions, and manage institutional archives from one command center.'
              : 'Upload your capstone report, receive automated plagiarism screening and live faculty feedback, and explore approved research from fellow students.'}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-xs text-slate-300">
          <p className="font-semibold text-white">Security Notice</p>
          <p className="mt-1 leading-relaxed">
            Public self-registration is disabled for administrators. Students receive activated credentials directly from their department administrator.
          </p>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex flex-col justify-center bg-slate-50 px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition hover:text-indigo-600"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
          </div>

          {/* Portal Switcher Tabs */}
          <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <Link
              to="/student/login"
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                !isAdminPortal
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <GraduationCap className="h-4 w-4" /> Student Login
            </Link>
            <Link
              to="/admin/login"
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                isAdminPortal
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <ShieldCheck className="h-4 w-4" /> Admin Login
            </Link>
          </div>

          <div className="card p-7 sm:p-8">
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              {isAdminPortal ? 'Admin Sign In' : 'Student Sign In'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your registered institutional credentials to continue.
            </p>

            {error && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="label-text" htmlFor="login-email">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isAdminPortal ? 'admin@itstime.edu' : 'student@itstime.edu'}
                    className="input-field pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="label-text" htmlFor="login-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-2.5 rounded-md p-0.5 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setResetStep(1);
                    setResetError('');
                    setResetMessage('');
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className={`mt-2 w-full rounded-xl py-3 text-sm font-bold text-white shadow-sm transition disabled:opacity-60 ${
                  isAdminPortal
                    ? 'bg-slate-900 hover:bg-slate-800'
                    : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              >
                {submitting ? 'Authenticating...' : `Sign in to ${isAdminPortal ? 'Admin' : 'Student'} Dashboard`}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      <Modal
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Your Password"
        subtitle="Verify your account email to generate a secure reset token."
        size="sm"
      >
        {resetError && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            {resetError}
          </div>
        )}
        {resetMessage && (
          <div className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
            {resetMessage}
          </div>
        )}

        {resetStep === 1 ? (
          <form onSubmit={handleRequestReset} className="space-y-4">
            <div>
              <label className="label-text">Registered Email</label>
              <input
                type="email"
                required
                className="input-field"
                placeholder="you@itstime.edu"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
              />
            </div>
            <button type="submit" disabled={resetLoading} className="btn-primary w-full">
              <KeyRound className="h-4 w-4" />
              {resetLoading ? 'Requesting...' : 'Request Reset Token'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleCompleteReset} className="space-y-4">
            <div>
              <label className="label-text">Reset Token</label>
              <input
                type="text"
                required
                className="input-field font-mono text-xs"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset token"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                In local development, the token is auto-filled above.
              </p>
            </div>
            <div>
              <label className="label-text">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                className="input-field"
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={resetLoading} className="btn-primary w-full">
              {resetLoading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default LoginPage;
