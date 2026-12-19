import crypto from 'node:crypto';
import supabase from './db-client.js';

export const BUCKET = 'media';
/** Bucket privado: só o servidor lê e grava. Guarda a cópia selada de cada versão. */
export const SEAL_BUCKET = 'site-data';
export const TABLE = 'site_content';
export const FOLDERS = ['photos', 'brand', 'covers'];

/** Texto "A emissora": vale até o administrador editar no painel. */
const DEFAULT_ABOUT = {
  label: 'A EMISSORA',
  title: 'Uma seleção musical exclusiva, de Itaqui para o mundo',
  text: 'Transmissão mundial pela internet, direto de Itaqui, no Rio Grande do Sul. A Rádio Verônica une clássicos consagrados e novidades selecionadas com curadoria refinada — uma experiência sonora enxuta, elegante e memorável, onde quer que você esteja.',
};

const DEFAULT_COLORS = { primary: '#2A6BFF', background: '#061233', accent: '#E5142B', surface: '#061233' };

export function cors(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

/**
 * Quem pode entrar no painel. A autorização não depende de nenhuma tabela pública:
 * vale o dono da conta (id fixo) ou qualquer usuário com app_metadata.role = "admin",
 * campo que só a chave de serviço do Supabase consegue alterar.
 */
const OWNER_IDS = ['ac1b71bd-638a-452a-86ef-08a41573759e'];
export const isAdmin = (user) => !!user && (OWNER_IDS.includes(user.id) || user.app_metadata?.role === 'admin');

/** Valida o token de sessão e confirma que o usuário é administrador. */
export async function requireAdmin(req, res) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    res.status(401).json({ error: 'Sessão não encontrada. Entre novamente.' });
    return null;
  }
  const { data, error } = await supabase.auth.getUser(token);
  const user = data?.user;
  if (error || !user) {
    res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
    return null;
  }
  if (!isAdmin(user)) {
    res.status(403).json({ error: 'Esta conta não tem acesso ao painel.' });
    return null;
  }
  return user;
}

const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bool = (v, fallback) => (typeof v === 'boolean' ? v : fallback);
const hex = (v, fallback) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toUpperCase() : fallback);
const time = (v) => (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '00:00');
const rid = () => Math.random().toString(36).slice(2, 10);

export function safeUrl(v) {
  const s = str(v, 800);
  if (!s) return '';
  try {
    const u = new URL(s);
    return u.protocol === 'https:' || u.protocol === 'http:' ? s : '';
  } catch {
    return '';
  }
}

/** Garante que o documento salvo tenha sempre o mesmo formato e limites. */
export function normalizeContent(input) {
  const d = input && typeof input === 'object' ? input : {};
  const b = d.brand || {};
  const c = d.colors || {};
  const s = d.stream || {};
  const n = d.now_playing || {};
  const ca = d.carousel || {};
  const co = d.contact || {};
  const f = d.footer || {};
  const sc = d.schedule || {};

  const photos = (Array.isArray(ca.photos) ? ca.photos : [])
    .filter((p) => p && safeUrl(p.url))
    .slice(0, 10)
    .map((p) => ({
      id: str(p.id, 40) || rid(),
      url: safeUrl(p.url),
      caption: str(p.caption, 160),
      active: bool(p.active, true),
      width: Math.max(0, Math.round(Number(p.width) || 0)),
      height: Math.max(0, Math.round(Number(p.height) || 0)),
    }));

  const programs = (Array.isArray(d.programs) ? d.programs : [])
    .slice(0, 80)
    .map((p) => ({
      id: str(p?.id, 40) || rid(),
      name: str(p?.name, 80),
      days: [...new Set((Array.isArray(p?.days) ? p.days : []).map(Number).filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))].sort(),
      start: time(p?.start),
      end: time(p?.end),
    }))
    .filter((p) => p.name && p.days.length);

  return {
    brand: {
      name: str(b.name, 60),
      slogan: str(b.slogan, 140),
      tagline: str(b.tagline, 140),
      intro: str(b.intro, 320),
      site_url: safeUrl(b.site_url),
      logo_url: safeUrl(b.logo_url),
      favicon_url: safeUrl(b.favicon_url),
    },
    colors: {
      primary: hex(c.primary, DEFAULT_COLORS.primary),
      background: hex(c.background, DEFAULT_COLORS.background),
      accent: hex(c.accent, DEFAULT_COLORS.accent),
      surface: hex(c.surface, DEFAULT_COLORS.surface),
    },
    stream: {
      url: safeUrl(s.url),
      fallback_url: safeUrl(s.fallback_url),
      metadata_url: safeUrl(s.metadata_url),
      auto_cover: bool(s.auto_cover, true),
    },
    now_playing: {
      mode: n.mode === 'manual' ? 'manual' : 'auto',
      title: str(n.title, 140),
      artist: str(n.artist, 140),
      cover_url: safeUrl(n.cover_url),
    },
    carousel: {
      interval: Math.min(10, Math.max(5, Math.round(Number(ca.interval) || 7))),
      photos,
    },
    programs,
    schedule: { empty_text: str(sc.empty_text, 120) },
    about: d.about && typeof d.about === 'object'
      ? { label: str(d.about.label, 60), title: str(d.about.title, 160), text: str(d.about.text, 900) }
      : { ...DEFAULT_ABOUT },
    contact: {
      whatsapp_label: str(co.whatsapp_label, 60),
      whatsapp_url: safeUrl(co.whatsapp_url),
      facebook_label: str(co.facebook_label, 80),
      facebook_url: safeUrl(co.facebook_url),
      instagram_label: str(co.instagram_label, 80),
      instagram_url: safeUrl(co.instagram_url),
    },
    footer: {
      note: str(f.note, 200),
      show_admin_link: bool(f.show_admin_link, true),
    },
  };
}

/** Remove do armazenamento os arquivos que não são mais usados em nenhuma versão. */
export async function cleanupStorage(documents) {
  try {
    const haystack = JSON.stringify(documents);
    const cutoff = Date.now() - 60 * 60 * 1000;
    const stale = [];
    for (const folder of FOLDERS) {
      const { data, error } = await supabase.storage.from(BUCKET).list(folder, { limit: 200 });
      if (error || !data) continue;
      for (const file of data) {
        if (!file.name || file.name.startsWith('.')) continue;
        const created = new Date(file.created_at || file.updated_at || 0).getTime();
        if (!haystack.includes(`${folder}/${file.name}`) && created < cutoff) stale.push(`${folder}/${file.name}`);
      }
    }
    if (stale.length) await supabase.storage.from(BUCKET).remove(stale);
  } catch (err) {
    console.error('cleanupStorage:', err?.message);
  }
}

/* ------------------------------------------------------------------ *
 * Conteúdo selado
 *
 * Cada versão (rascunho e publicada) é gravada na tabela site_content
 * com uma assinatura HMAC feita com um segredo que só existe no servidor,
 * e uma cópia idêntica fica no bucket privado. Se a linha da tabela for
 * apagada, adulterada ou trocada por uma versão antiga, a API percebe,
 * serve a cópia selada e restaura a linha sozinha.
 * ------------------------------------------------------------------ */

const SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const seals = {};

function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v ?? null);
}

function signature(key, rev, doc) {
  return crypto.createHmac('sha256', SECRET).update(`rv1|${key}|${rev}|${canonical(doc)}`).digest('hex');
}

function isSealed(key, env) {
  if (!SECRET || !env || typeof env !== 'object' || !env.doc || !Number.isFinite(env.rev)) return false;
  if (typeof env.sig !== 'string' || env.sig.length !== 64) return false;
  const expected = Buffer.from(signature(key, env.rev, env.doc));
  const given = Buffer.from(env.sig);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

async function readSeal(key, force = false) {
  const cached = seals[key];
  if (!force && cached && Date.now() - cached.at < 60000) return cached.env;
  let env = null;
  const { data, error } = await supabase.storage.from(SEAL_BUCKET).download(`${key}.json`);
  if (!error && data) {
    try {
      const parsed = JSON.parse(await data.text());
      if (isSealed(key, parsed)) env = parsed;
    } catch { /* cópia ilegível */ }
  }
  // Nunca troca uma cópia mais nova por uma leitura atrasada do armazenamento.
  if (cached?.env && (!env || env.rev < cached.env.rev)) env = cached.env;
  seals[key] = { at: Date.now(), env };
  return env;
}

const present = (env) => ({ doc: normalizeContent(env.doc), updated_at: new Date(env.rev).toISOString() });

/** Lê uma versão ('published' ou 'draft') já verificada. Devolve null se ainda não existir. */
export async function readDoc(key) {
  const { data: row, error } = await supabase.from(TABLE).select('data, updated_at').eq('key', key).maybeSingle();
  const env = error ? null : row?.data;
  const seal = await readSeal(key);

  if (isSealed(key, env) && (!seal || env.rev >= seal.rev)) return present(env);

  const fresh = await readSeal(key, true);
  if (fresh) {
    if (isSealed(key, env) && env.rev >= fresh.rev) return present(env);
    // Linha ausente, adulterada, antiga, ou banco indisponível: vale a cópia selada.
    if (!error) {
      const { error: healError } = await supabase
        .from(TABLE)
        .upsert({ key, data: fresh, updated_at: new Date(fresh.rev).toISOString() }, { onConflict: 'key' });
      if (healError) console.error('readDoc heal:', healError.message);
    }
    return present(fresh);
  }

  if (error) throw error;
  // Primeira execução: conteúdo inicial ainda sem selo.
  if (env && !env.sig) return { doc: normalizeContent(env.doc || env), updated_at: row.updated_at };
  return null;
}

/** Grava uma versão: primeiro a cópia selada, depois a linha da tabela. */
export async function writeDoc(key, doc) {
  if (!SECRET) throw new Error('Servidor sem chave de serviço configurada.');
  const rev = Date.now();
  const env = { doc, rev, sig: signature(key, rev, doc) };
  const { error: sealError } = await supabase.storage
    .from(SEAL_BUCKET)
    .upload(`${key}.json`, Buffer.from(JSON.stringify(env)), { contentType: 'application/json', cacheControl: '0', upsert: true });
  if (sealError) throw sealError;
  seals[key] = { at: Date.now(), env };
  const { error } = await supabase
    .from(TABLE)
    .upsert({ key, data: env, updated_at: new Date(rev).toISOString() }, { onConflict: 'key' });
  if (error) throw error;
  return present(env);
}
