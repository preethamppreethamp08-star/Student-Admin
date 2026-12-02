import React, { useEffect, useState } from 'react';
import { ArrowLeft, BadgeCheck, Building2, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { authService } from '../../services/authService';
import { ApiError } from '../../types/lms';
import { BrandMark } from '../common/BrandMark';
import { FeedbackBanner } from '../common/FeedbackBanner';

interface AdminRegisterPageProps {
  onBackHome: () => void;
  onOpenAdminLogin: () => void;
  onRegistered: (email: string) => void;
}

const ADMIN_DEPARTMENTS = [
  'Academic Administration',
  'Computer Science & Engineering',
  'Information Technology',
  'Electronics & Communication',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Mathematics & Computing',
  'Business Administration',
  'Examination & Records',
];

export const AdminRegisterPage: React.FC<AdminRegisterPageProps> = ({
  onBackHome,
  onOpenAdminLogin,
  onRegistered,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [adminId, setAdminId] = useState('');
  const [department, setDepartment] = useState(ADMIN_DEPARTMENTS[0]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => {
      onRegistered(email.trim().toLowerCase());
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [success, email, onRegistered]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !adminId.trim() || !department.trim() || !password) {
      setError('All required administrator registration fields must be filled out.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid administrator email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await authService.registerAdmin({
        fullName: fullName.trim(),
        email: email.trim(),
        adminId: adminId.trim(),
        department: department.trim(),
        password,
      });
      setSuccess('Admin account registered successfully! Redirecting to Admin Login...');
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Admin registration failed. Please try again.');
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
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-blue-700 mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Administration Portal</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Admin Registration
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Create an EduConnect faculty or administrator account to upload study
              materials, publish assignments, and manage quizzes.
            </p>
          </div>

          {success && (
            <div className="mb-5 space-y-3">
              <FeedbackBanner type="success" message={success} />
              <button
                type="button"
                onClick={() => onRegistered(email.trim().toLowerCase())}
                className="w-full py-2 px-4 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
              >
                Continue to Admin Login Now
              </button>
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

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="admin-reg-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-reg-name"
                    type="text"
                    required
                    disabled={Boolean(success)}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Eleanor Vance"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-reg-id"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Employee / Admin ID
                </label>
                <div className="relative">
                  <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-reg-id"
                    type="text"
                    required
                    disabled={Boolean(success)}
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    placeholder="EMP-2026-001"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-reg-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-reg-email"
                  type="email"
                  required
                  disabled={Boolean(success)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@college.edu"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-reg-dept"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Department
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="admin-reg-dept"
                  disabled={Boolean(success)}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
                >
                  {ADMIN_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="admin-reg-pass"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-reg-pass"
                    type="password"
                    required
                    disabled={Boolean(success)}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 6 characters"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-reg-confirm"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-reg-confirm"
                    type="password"
                    required
                    disabled={Boolean(success)}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:bg-slate-50"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || Boolean(success)}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Registering Admin...' : 'Create Admin Account'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center text-sm text-slate-600">
            Already have an administrator account?{' '}
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Sign in as Admin
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
