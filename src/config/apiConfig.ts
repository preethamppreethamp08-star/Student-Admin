const envApiUrl = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.replace(/\/+$/, '');

export const API_BASE_URL = envApiUrl || 'http://localhost:8080/api';

export const SESSION_STORAGE_KEY = 'educonnect_auth_session';

export const ALLOWED_MATERIAL_EXTENSIONS = ['.pdf', '.ppt', '.pptx', '.doc', '.docx'];
export const ALLOWED_ASSIGNMENT_EXTENSIONS = [
  '.pdf',
  '.ppt',
  '.pptx',
  '.doc',
  '.docx',
  '.txt',
  '.zip',
];
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
