/**
 * Sessão do painel. O login passa pela API do próprio site (/api/auth), que fala
 * com o Supabase Auth no servidor: nenhuma chave do banco chega ao navegador.
 */
export interface AdminSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  email: string;
}

const KEY = 'rv:admin-session';
type Listener = (session: AdminSession | null) => void;
const listeners = new Set<Listener>();

function read(): AdminSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as AdminSession) : null;
    return s && s.access_token && s.refresh_token ? s : null;
  } catch {
    return null;
  }
}

let current: AdminSession | null = read();

function set(next: AdminSession | null) {
  current = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* sessão apenas em memória */
  }
  listeners.forEach((fn) => fn(next));
}

// Mantém as abas em sincronia (entrar, sair ou renovar em outra aba).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    current = read();
    listeners.forEach((fn) => fn(current));
  });
}

export const getSession = () => current;

export function subscribe(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

async function call(body: Record<string, unknown>, token?: string) {
  let res: Response;
  try {
    res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error('Sem conexão com o servidor. Verifique sua internet.'), { status: 0 });
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error || 'Não foi possível concluir. Tente novamente.'), { status: res.status });
  return json;
}

export async function signIn(email: string, password: string) {
  set((await call({ action: 'login', email, password })) as AdminSession);
}

export async function signOut() {
  const token = current?.access_token;
  set(null);
  if (token) await call({ action: 'logout' }, token).catch(() => undefined);
}

let refreshing: Promise<string | null> | null = null;

async function refresh(): Promise<string | null> {
  const session = current;
  if (!session) return null;
  try {
    const next = (await call({ action: 'refresh', refresh_token: session.refresh_token })) as AdminSession;
    set(next);
    return next.access_token;
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 401 || status === 403) {
      set(null);
      return null;
    }
    // Falha temporária: segue com o token atual.
    return session.access_token;
  }
}

/** Token válido para chamar a API; renova sozinho perto do vencimento. */
export async function getToken(): Promise<string | null> {
  if (!current) return null;
  if (current.expires_at - Date.now() / 1000 > 90) return current.access_token;
  if (!refreshing) {
    refreshing = refresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

export async function changePassword(currentPassword: string, next: string) {
  const token = await getToken();
  if (!token) throw new Error('Sessão expirada. Entre novamente.');
  const result = await call({ action: 'password', current: currentPassword, next }, token);
  if (result.access_token) set(result as AdminSession);
}
