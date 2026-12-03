import React, { useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginPage } from './components/auth/AdminLoginPage';
import { AdminRegisterPage } from './components/auth/AdminRegisterPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { StudentLoginPage } from './components/auth/StudentLoginPage';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { LandingPage } from './components/landing/LandingPage';
import { StudentDashboard } from './components/student/StudentDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';

const routerBasename = import.meta.env.BASE_URL.replace(/\/+$/, '') || '/';

const AppRoutes: React.FC = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [adminLoginSuccess, setAdminLoginSuccess] = useState<string | null>(null);
  const [adminPrefillEmail, setAdminPrefillEmail] = useState('');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Loading EduConnect...</p>
        </div>
      </div>
    );
  }

  // Strict Role-Based Access Routing
  if (user) {
    if (user.role === 'ADMIN') {
      return (
        <Routes>
          <Route path="/admin/*" element={<AdminDashboard />} />
          <Route path="*" element={<AdminDashboard />} />
        </Routes>
      );
    }
    if (user.role === 'STUDENT') {
      return (
        <Routes>
          <Route path="/student/*" element={<StudentDashboard />} />
          <Route path="*" element={<StudentDashboard />} />
        </Routes>
      );
    }
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <LandingPage
            onOpenStudentLogin={() => navigate('/student-login')}
            onOpenAdminLogin={() => {
              setAdminLoginSuccess(null);
              navigate('/admin-login');
            }}
            onOpenRegister={() => navigate('/register')}
          />
        }
      />
      <Route
        path="/student-login"
        element={
          <StudentLoginPage
            onBackHome={() => navigate('/')}
            onOpenRegister={() => navigate('/register')}
            onOpenAdminLogin={() => {
              setAdminLoginSuccess(null);
              navigate('/admin-login');
            }}
          />
        }
      />
      <Route
        path="/admin-login"
        element={
          <AdminLoginPage
            onBackHome={() => {
              setAdminLoginSuccess(null);
              navigate('/');
            }}
            onOpenStudentLogin={() => {
              setAdminLoginSuccess(null);
              navigate('/student-login');
            }}
            onOpenAdminRegister={() => {
              setAdminLoginSuccess(null);
              navigate('/admin-register');
            }}
            successMessage={adminLoginSuccess}
            initialEmail={adminPrefillEmail}
            onDismissSuccess={() => setAdminLoginSuccess(null)}
          />
        }
      />
      <Route
        path="/admin-register"
        element={
          <AdminRegisterPage
            onBackHome={() => navigate('/')}
            onOpenAdminLogin={() => {
              setAdminLoginSuccess(null);
              navigate('/admin-login');
            }}
            onRegistered={(registeredEmail) => {
              setAdminPrefillEmail(registeredEmail);
              setAdminLoginSuccess(
                'Admin account registered successfully. Sign in with your registered email and password.'
              );
              navigate('/admin-login');
            }}
          />
        }
      />
      <Route
        path="/register"
        element={
          <RegisterPage
            onBackHome={() => navigate('/')}
            onOpenLogin={() => navigate('/student-login')}
          />
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter basename={routerBasename}>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
