import { AccountStatus, StudentDetail, UpdateStudentRequest, User } from '../types/lms';
import { apiRequest } from './httpClient';

export const studentService = {
  listStudents(): Promise<User[]> {
    return apiRequest<User[]>('/students');
  },

  getStudentProfile(studentId: number): Promise<StudentDetail> {
    return apiRequest<StudentDetail>(`/students/${studentId}/profile`);
  },

  updateStudent(studentId: number, payload: UpdateStudentRequest): Promise<User> {
    return apiRequest<User>(`/students/${studentId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  updateStudentStatus(studentId: number, status: AccountStatus): Promise<User> {
    return apiRequest<User>(`/students/${studentId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  deleteStudent(studentId: number): Promise<void> {
    return apiRequest<void>(`/students/${studentId}`, { method: 'DELETE' });
  },
};
