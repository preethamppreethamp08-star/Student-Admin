import { AdminOverviewData } from '../types/lms';
import { apiRequest } from './httpClient';

export const adminService = {
  getOverview(): Promise<AdminOverviewData> {
    return apiRequest<AdminOverviewData>('/admin/overview');
  },
};
