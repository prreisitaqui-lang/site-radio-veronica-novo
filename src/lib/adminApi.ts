import { getToken } from './session';
import type { Content, ServerMeta } from './types';
import type { PreparedImage } from './image';

export interface AdminPayload {
  draft: Content | null;
  published: Content | null;
  draft_updated_at: string | null;
  published_updated_at: string | null;
  email: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  if (!token) throw new ApiError('Sessão expirada. Entre novamente.', 401);
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(init.headers || {}) },
    });
  } catch {
    throw new ApiError('Sem conexão com o servidor. Verifique sua internet e tente de novo.', 0);
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(json.error || `Erro ${res.status}. Tente novamente.`, res.status);
  return json as T;
}

export const loadAdminContent = () => adminFetch<AdminPayload>('/api/content?stage=draft');

export const sendContent = (action: 'save' | 'publish' | 'discard', data?: Content) =>
  adminFetch<AdminPayload>('/api/content', { method: 'POST', body: JSON.stringify({ action, data }) });

export async function uploadImage(image: PreparedImage, folder: 'photos' | 'brand' | 'covers'): Promise<string> {
  const { url } = await adminFetch<{ url: string }>('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ fileBase64: image.base64, contentType: image.contentType, folder }),
  });
  return url;
}

export const testMetadata = (stream: Content['stream']) =>
  adminFetch<ServerMeta>('/api/now-playing', {
    method: 'POST',
    body: JSON.stringify({ stream_url: stream.url, metadata_url: stream.metadata_url, auto_cover: stream.auto_cover }),
  });
