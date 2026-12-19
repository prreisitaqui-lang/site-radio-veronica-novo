import supabase from './db-client.js';
import { cors, requireAdmin, isAdmin } from './_shared.js';

/**
 * Login do painel feito pelo servidor. O navegador nunca recebe as chaves do
 * Supabase: só os tokens de sessão do próprio administrador.
 */
const AUTH_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

async function grant(type, body) {
  const r = await fetch(`${AUTH_URL}/token?grant_type=${type}`, {
    method: 'POST',
    headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await r.json().catch(() => ({}));
  return { ok: r.ok && !!json.access_token, status: r.status, json };
}

const toSession = (j) => ({
  access_token: j.access_token,
  refresh_token: j.refresh_token,
  expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600),
  email: j.user?.email || '',
});

export default async function handler(req, res) {
  if (cors(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });
    const body = req.body || {};

    if (body.action === 'login') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!/^\S+@\S+\.\S+$/.test(email) || !password || password.length > 200) {
        return res.status(400).json({ error: 'Informe e-mail e senha.' });
      }
      const result = await grant('password', { email, password });
      if (!result.ok) {
        if (result.status === 429) return res.status(429).json({ error: 'Muitas tentativas. Aguarde um minuto e tente novamente.' });
        if (result.status >= 500) return res.status(503).json({ error: 'Serviço de login indisponível. Tente novamente em instantes.' });
        return res.status(401).json({ error: 'E-mail ou senha incorretos. Confira os dados e tente de novo.' });
      }
      if (!isAdmin(result.json.user)) return res.status(403).json({ error: 'Esta conta não tem acesso ao painel.' });
      return res.status(200).json(toSession(result.json));
    }

    if (body.action === 'refresh') {
      if (typeof body.refresh_token !== 'string' || !body.refresh_token) return res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
      const result = await grant('refresh_token', { refresh_token: body.refresh_token });
      if (!result.ok) {
        if (result.status >= 500 || result.status === 429) return res.status(503).json({ error: 'Não foi possível renovar a sessão agora.' });
        return res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
      }
      if (!isAdmin(result.json.user)) return res.status(403).json({ error: 'Esta conta não tem acesso ao painel.' });
      return res.status(200).json(toSession(result.json));
    }

    if (body.action === 'password') {
      const user = await requireAdmin(req, res);
      if (!user) return;
      const current = typeof body.current === 'string' ? body.current : '';
      const next = typeof body.next === 'string' ? body.next : '';
      if (next.length < 8 || next.length > 200) return res.status(400).json({ error: 'A nova senha deve ter pelo menos 8 caracteres.' });
      const check = await grant('password', { email: user.email, password: current });
      if (!check.ok) return res.status(400).json({ error: 'Senha atual incorreta.' });
      const { error } = await supabase.auth.admin.updateUserById(user.id, { password: next });
      if (error) return res.status(400).json({ error: 'Não foi possível alterar a senha. Tente uma senha mais forte.' });
      const fresh = await grant('password', { email: user.email, password: next });
      return res.status(200).json(fresh.ok ? toSession(fresh.json) : { ok: true });
    }

    if (body.action === 'logout') {
      const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
      if (token) {
        await fetch(`${AUTH_URL}/logout?scope=local`, { method: 'POST', headers: { apikey: ANON_KEY, Authorization: `Bearer ${token}` } }).catch(() => {});
      }
      return res.status(200).json({ ok: true });
    }

    res.status(400).json({ error: 'Ação inválida.' });
  } catch (err) {
    console.error('API auth error:', err);
    res.status(500).json({ error: 'Erro interno. Tente novamente.' });
  }
}
