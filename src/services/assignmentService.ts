import { ALLOWED_ASSIGNMENT_EXTENSIONS, MAX_UPLOAD_BYTES } from '../config/apiConfig';
import { ApiError, Assignment, AssignmentSubmission } from '../types/lms';
import { getFileExtension, triggerBlobDownload } from '../utils/formatters';
import { apiDownloadBlob, apiRequest } from './httpClient';

export function validateAssignmentFile(file: File): void {
  const ext = getFileExtension(file.name);
  if (!ALLOWED_ASSIGNMENT_EXTENSIONS.includes(ext)) {
    throw new ApiError(
      `Unsupported file format (${ext || 'unknown'}). Allowed: PDF, PPT, PPTX, DOC, DOCX, TXT, ZIP.`,
      400
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError('File size exceeds the 50 MB upload limit.', 400);
  }
}

export const assignmentService = {
  listAssignments(): Promise<Assignment[]> {
    return apiRequest<Assignment[]>('/assignments');
  },

  createAssignment(payload: {
    subjectName: string;
    title: string;
    description: string;
    deadline: string;
    maxMarks: number;
    published: boolean;
    attachment?: File;
  }): Promise<Assignment> {
    if (payload.attachment) {
      validateAssignmentFile(payload.attachment);
    }
    const formData = new FormData();
    formData.append('subjectName', payload.subjectName);
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('deadline', payload.deadline);
    formData.append('maxMarks', String(payload.maxMarks));
    formData.append('published', String(payload.published));
    if (payload.attachment) {
      formData.append('attachment', payload.attachment);
    }
    return apiRequest<Assignment>('/assignments', {
      method: 'POST',
      body: formData,
    });
  },

  updateAssignment(
    id: number,
    payload: {
      subjectName: string;
      title: string;
      description: string;
      deadline: string;
      maxMarks: number;
      published: boolean;
      attachment?: File;
    }
  ): Promise<Assignment> {
    if (payload.attachment) {
      validateAssignmentFile(payload.attachment);
    }
    const formData = new FormData();
    formData.append('subjectName', payload.subjectName);
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('deadline', payload.deadline);
    formData.append('maxMarks', String(payload.maxMarks));
    formData.append('published', String(payload.published));
    if (payload.attachment) {
      formData.append('attachment', payload.attachment);
    }
    return apiRequest<Assignment>(`/assignments/${id}`, {
      method: 'PUT',
      body: formData,
    });
  },

  togglePublish(id: number): Promise<Assignment> {
    return apiRequest<Assignment>(`/assignments/${id}/toggle-publish`, {
      method: 'PATCH',
    });
  },

  deleteAssignment(id: number): Promise<void> {
    return apiRequest<void>(`/assignments/${id}`, { method: 'DELETE' });
  },

  async downloadAttachment(assignment: Assignment): Promise<void> {
    if (!assignment.attachmentFileId && !assignment.attachmentFileName) {
      throw new ApiError('No attachment available for this assignment.', 404);
    }
    const { blob, fileName } = await apiDownloadBlob(
      `/assignments/${assignment.id}/attachment`
    );
    triggerBlobDownload(blob, fileName || assignment.attachmentFileName || 'attachment');
  },

  listAllSubmissions(): Promise<AssignmentSubmission[]> {
    return apiRequest<AssignmentSubmission[]>('/submissions');
  },

  listMySubmissions(): Promise<AssignmentSubmission[]> {
    return apiRequest<AssignmentSubmission[]>('/submissions/my');
  },

  submitAssignment(
    assignmentId: number,
    file: File,
    notes?: string
  ): Promise<AssignmentSubmission> {
    validateAssignmentFile(file);
    const formData = new FormData();
    formData.append('file', file);
    if (notes) formData.append('notes', notes);
    return apiRequest<AssignmentSubmission>(`/assignments/${assignmentId}/submit`, {
      method: 'POST',
      body: formData,
    });
  },

  async downloadSubmission(submission: AssignmentSubmission): Promise<void> {
    const { blob, fileName } = await apiDownloadBlob(
      `/submissions/${submission.id}/download`
    );
    triggerBlobDownload(blob, fileName || submission.fileName);
  },

  gradeSubmission(
    submissionId: number,
    marksAwarded: number,
    feedback?: string
  ): Promise<AssignmentSubmission> {
    return apiRequest<AssignmentSubmission>(`/submissions/${submissionId}/grade`, {
      method: 'PUT',
      body: JSON.stringify({ marksAwarded, feedback }),
    });
  },
};
