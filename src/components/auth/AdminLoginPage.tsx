import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../types/lms';
import { BrandMark } from '../common/BrandMark';
import { FeedbackBanner } from '../common/FeedbackBanner';

interface AdminLoginPageProps {
  onBackHome: () => void;
  onOpenStudentLogin: () => void;
  onOpenAdminRegister: () => void;
  successMessage?: string | null;
  initialEmail?: string;
  onDismissSuccess?: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onBackHome,
  onOpenStudentLogin,
  onOpenAdminRegister,
  successMessage,
  initialEmail = '',
  onDismissSuccess,
}) => {
  const { loginAdmin } = useAuth();

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your administrator email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await loginAdmin({
        email: email.trim(),
        password,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to authenticate administrator credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <BrandMark onClick={onBackHome} />
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Administration Portal</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Admin Login
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Sign in with your administrator email and password to manage courses,
              quizzes, and student accounts.
            </p>
          </div>

          {successMessage && (
            <div className="mb-5">
              <FeedbackBanner
                type="success"
                message={successMessage}
                onDismiss={onDismissSuccess}
              />
            </div>
          )}

          {error && (
            <div className="mb-5">
              <FeedbackBanner
                type="error"
                message={error}
                onDismiss={() => setError(null)}
              />
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@college.edu"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in as Admin'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-slate-100 space-y-3">
            <button
              type="button"
              onClick={onOpenAdminRegister}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register as Admin</span>
            </button>

            <p className="text-center text-xs text-slate-500">
              Looking for the student portal?{' '}
              <button
                type="button"
                onClick={onOpenStudentLogin}
                className="font-medium text-blue-700 hover:underline cursor-pointer"
              >
                Go to Student Login
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};
