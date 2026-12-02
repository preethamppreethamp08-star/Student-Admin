import {
  AdminRegisterRequest,
  AdminSetupStatusResponse,
  AuthResponse,
  InitialAdminSetupRequest,
  LoginRequest,
  StudentRegisterRequest,
  User,
} from '../types/lms';
import { apiRequest } from './httpClient';

export const authService = {
  getAdminSetupStatus(): Promise<AdminSetupStatusResponse> {
    return apiRequest<AdminSetupStatusResponse>('/auth/admin/setup-status');
  },

  setupInitialAdmin(req: InitialAdminSetupRequest): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/admin/setup', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  },

  loginStudent(req: Omit<LoginRequest, 'expectedRole'>): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login/student', {
      method: 'POST',
      body: JSON.stringify({ ...req, expectedRole: 'STUDENT' }),
    });
  },

  loginAdmin(req: Omit<LoginRequest, 'expectedRole'>): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login/admin', {
      method: 'POST',
      body: JSON.stringify({ ...req, expectedRole: 'ADMIN' }),
    });
  },

  registerStudent(req: StudentRegisterRequest): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  },

  registerAdmin(req: AdminRegisterRequest): Promise<User> {
    return apiRequest<User>('/auth/register/admin', {
      method: 'POST',
      body: JSON.stringify(req),
    });
  },

  getCurrentUser(): Promise<User> {
    return apiRequest<User>('/auth/me');
  },
};
