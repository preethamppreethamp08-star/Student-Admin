const rawEnvApiUrl = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)
  ?.trim()
  .replace(/\/+$/, '');

// Localhost fallback is injected only when running Vite in dev server mode (`command === 'serve'`).
// Production builds (`npm run build`) rely strictly on VITE_API_BASE_URL.
const devFallbackApiUrl =
  (import.meta.env.VITE_DEV_API_FALLBACK as string | undefined) || '';

export const API_BASE_URL = rawEnvApiUrl || devFallbackApiUrl;

export const IS_API_CONFIGURED = Boolean(API_BASE_URL);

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
