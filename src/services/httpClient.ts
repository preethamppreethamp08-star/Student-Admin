import { API_BASE_URL } from '../config/apiConfig';
import { ApiError } from '../types/lms';
import { tokenStore } from './tokenStore';

export function getStoredToken(): string | null {
  return tokenStore.getToken();
}

function buildConnectionError(): ApiError {
  return new ApiError(
    `Cannot connect to the EduConnect Java Spring Boot server (${API_BASE_URL}). Verify that the Spring Boot backend and MySQL 8 database are running.`,
    503
  );
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw buildConnectionError();
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      message = errData.message || errData.error || message;
    } catch {
      const text = await response.text().catch(() => '');
      if (text) message = text;
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function apiDownloadBlob(
  path: string
): Promise<{ blob: Blob; fileName: string }> {
  const token = getStoredToken();
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { headers });
  } catch {
    throw buildConnectionError();
  }

  if (!response.ok) {
    let message = 'Failed to download file from server.';
    try {
      const errData = await response.json();
      message = errData.message || errData.error || message;
    } catch {
      // Ignore parse error on binary error
    }
    throw new ApiError(message, response.status);
  }

  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || 'download';
  const blob = await response.blob();
  return { blob, fileName };
}
