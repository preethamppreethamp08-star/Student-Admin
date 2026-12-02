import React, { useState } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminLoginPage } from './components/auth/AdminLoginPage';
import { AdminRegisterPage } from './components/auth/AdminRegisterPage';
import { RegisterPage } from './components/auth/RegisterPage';
import { StudentLoginPage } from './components/auth/StudentLoginPage';
import { LandingPage } from './components/landing/LandingPage';
import { StudentDashboard } from './components/student/StudentDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';

type PublicView = 'landing' | 'student-login' | 'admin-login' | 'register' | 'admin-register';

const AppRouter: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [publicView, setPublicView] = useState<PublicView>('landing');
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
      return <AdminDashboard />;
    }
    if (user.role === 'STUDENT') {
      return <StudentDashboard />;
    }
  }

  if (publicView === 'student-login') {
    return (
      <StudentLoginPage
        onBackHome={() => setPublicView('landing')}
        onOpenRegister={() => setPublicView('register')}
        onOpenAdminLogin={() => {
          setAdminLoginSuccess(null);
          setPublicView('admin-login');
        }}
      />
    );
  }

  if (publicView === 'admin-login') {
    return (
      <AdminLoginPage
        onBackHome={() => {
          setAdminLoginSuccess(null);
          setPublicView('landing');
        }}
        onOpenStudentLogin={() => {
          setAdminLoginSuccess(null);
          setPublicView('student-login');
        }}
        onOpenAdminRegister={() => {
          setAdminLoginSuccess(null);
          setPublicView('admin-register');
        }}
        successMessage={adminLoginSuccess}
        initialEmail={adminPrefillEmail}
        onDismissSuccess={() => setAdminLoginSuccess(null)}
      />
    );
  }

  if (publicView === 'admin-register') {
    return (
      <AdminRegisterPage
        onBackHome={() => setPublicView('landing')}
        onOpenAdminLogin={() => {
          setAdminLoginSuccess(null);
          setPublicView('admin-login');
        }}
        onRegistered={(registeredEmail) => {
          setAdminPrefillEmail(registeredEmail);
          setAdminLoginSuccess(
            'Admin account registered successfully. Sign in with your registered email and password.'
          );
          setPublicView('admin-login');
        }}
      />
    );
  }

  if (publicView === 'register') {
    return (
      <RegisterPage
        onBackHome={() => setPublicView('landing')}
        onOpenLogin={() => setPublicView('student-login')}
      />
    );
  }

  return (
    <LandingPage
      onOpenStudentLogin={() => setPublicView('student-login')}
      onOpenAdminLogin={() => {
        setAdminLoginSuccess(null);
        setPublicView('admin-login');
      }}
      onOpenRegister={() => setPublicView('register')}
    />
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
}
