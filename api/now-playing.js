import { cors, requireAdmin, safeUrl, readDoc } from './_shared.js';

const UA = 'Mozilla/5.0 (compatible; RadioVeronicaPlayer/1.0)';
const coverCache = new Map();
let configCache = { at: 0, value: null };

async function fetchText(url, ms = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { 'User-Agent': UA, Accept: 'application/json, text/plain, text/html, */*' } });
    const type = r.headers.get('content-type') || '';
    // Servidores Shoutcast devolvem o próprio áudio em caminhos desconhecidos.
    if (!r.ok || /audio|video|octet-stream|ogg|mpegurl/i.test(type)) {
      ctrl.abort();
      return null;
    }
    const text = await r.text();
    return text.length > 300000 ? null : text;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

/** Extrai { raw, artist, title, cover } de respostas Shoutcast, Icecast, AzuraCast e texto puro. */
function parseMeta(text, streamUrl) {
  const body = (text || '').trim();
  if (!body) return null;

  if (body.startsWith('{') || body.startsWith('[')) {
    try {
      const j = JSON.parse(body);
      if (typeof j.songtitle === 'string') return { raw: j.songtitle };
      if (j.icestats) {
        const src = j.icestats.source;
        const list = Array.isArray(src) ? src : src ? [src] : [];
        let path = '';
        try { path = new URL(streamUrl).pathname; } catch { /* ignore */ }
        const pick = list.find((x) => typeof x.listenurl === 'string' && path && x.listenurl.endsWith(path) && (x.title || x.yp_currentsong))
          || list.find((x) => x.title || x.yp_currentsong);
        if (!pick) return null;
        if (pick.artist && pick.title) return { artist: String(pick.artist), title: String(pick.title) };
        return { raw: String(pick.title || pick.yp_currentsong) };
      }
      const song = j.now_playing?.song || j.current_track || j.song || j.track || j;
      if (song && typeof song === 'object') {
        const cover = safeUrl(song.art || song.artwork_url_large || song.artwork_url || song.cover || song.image || '');
        if (song.artist && song.title) return { artist: String(song.artist), title: String(song.title), cover };
        const raw = song.text || song.title || song.name;
        if (typeof raw === 'string') return { raw, cover };
      }
      if (typeof song === 'string') return { raw: song };
      return null;
    } catch {
      return null;
    }
  }

  if (/<body/i.test(body)) {
    // Formato 7.html do Shoutcast: ouvintes,status,pico,max,únicos,bitrate,música
    const plain = decodeEntities(body.replace(/<[^>]+>/g, '')).trim();
    const parts = plain.split(',');
    if (parts.length >= 7 && /^\d+$/.test(parts[0])) return { raw: parts.slice(6).join(',') };
    return null;
  }

  if (body.length <= 300 && !body.includes('<')) return { raw: decodeEntities(body) };
  return null;
}

/** Último recurso: lê o bloco de metadados ICY embutido no próprio stream. */
async function icyTitle(streamUrl) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const r = await fetch(streamUrl, { signal: ctrl.signal, headers: { 'Icy-MetaData': '1', 'User-Agent': UA } });
    const metaint = parseInt(r.headers.get('icy-metaint') || '', 10);
    if (!r.ok || !metaint || !r.body) return null;
    const reader = r.body.getReader();
    let buf = Buffer.alloc(0);
    while (buf.length < metaint + 1 + 4080) {
      const { value, done } = await reader.read();
      if (done) break;
      buf = Buffer.concat([buf, Buffer.from(value)]);
      if (buf.length > metaint) {
        const len = buf[metaint] * 16;
        if (buf.length >= metaint + 1 + len) {
          const meta = buf.subarray(metaint + 1, metaint + 1 + len).toString('utf8');
          const m = /StreamTitle='(.*?)';/.exec(meta);
          return m && m[1] ? { raw: m[1] } : null;
        }
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    ctrl.abort();
  }
}

function splitRaw(raw) {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!clean) return { artist: '', title: '' };
  const i = clean.indexOf(' - ');
  if (i > 0) return { artist: clean.slice(0, i).trim(), title: clean.slice(i + 3).trim() };
  return { artist: '', title: clean };
}

const norm = (s) => String(s || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\(.*?\)|\[.*?\]/g, ' ')
  .replace(/[^a-z0-9]+/g, '');

async function findCover(artist, title) {
  if (!artist || !title) return '';
  const key = `${norm(artist)}|${norm(title)}`;
  if (coverCache.has(key)) return coverCache.get(key);
  let cover = '';
  const term = encodeURIComponent(`${artist} ${title}`.replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/\s+/g, ' ').trim());
  const text = await fetchText(`https://itunes.apple.com/search?term=${term}&media=music&entity=song&limit=10`, 3500);
  if (text) {
    try {
      const na = norm(artist);
      const nt = norm(title);
      const hit = (JSON.parse(text).results || []).find((r) => {
        const ra = norm(r.artistName);
        const rt = norm(r.trackName);
        return ra && rt && (ra.includes(na) || na.includes(ra)) && (rt.includes(nt) || nt.includes(rt));
      });
      if (hit?.artworkUrl100) cover = hit.artworkUrl100.replace(/\/\d+x\d+bb\./, '/600x600bb.');
    } catch { /* sem capa */ }
  }
  if (coverCache.size > 400) coverCache.clear();
  coverCache.set(key, cover);
  return cover;
}

async function resolve({ url, metadata_url, auto_cover }) {
  const empty = { title: '', artist: '', cover: '', source: '' };
  if (!url) return empty;

  const candidates = [];
  if (metadata_url) candidates.push(metadata_url);
  try {
    const origin = new URL(url).origin;
    candidates.push(`${origin}/stats?sid=1&json=1`, `${origin}/status-json.xsl`, `${origin}/7.html`);
  } catch { /* URL inválida */ }

  let found = null;
  let source = '';
  for (const candidate of candidates) {
    const meta = parseMeta(await fetchText(candidate), url);
    if (meta && (meta.raw || meta.title)) {
      found = meta;
      source = candidate;
      break;
    }
  }
  if (!found) {
    found = await icyTitle(url);
    if (found) source = 'icy';
  }
  if (!found) return empty;

  const { artist, title } = found.title ? { artist: found.artist || '', title: found.title } : splitRaw(found.raw);
  if (!title) return empty;
  let cover = found.cover || '';
  if (!cover && auto_cover) cover = await findCover(artist, title);
  return { title, artist, cover, source };
}

async function publishedStream() {
  if (configCache.value && Date.now() - configCache.at < 30000) return configCache.value;
  const published = await readDoc('published');
  const s = published?.doc?.stream || {};
  const value = { url: safeUrl(s.url), metadata_url: safeUrl(s.metadata_url), auto_cover: s.auto_cover !== false };
  configCache = { at: Date.now(), value };
  return value;
}

export default async function handler(req, res) {
  if (cors(req, res)) return;

  try {
    if (req.method === 'GET') {
      const result = await resolve(await publishedStream());
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10, stale-while-revalidate=20');
      return res.status(200).json({ title: result.title, artist: result.artist, cover: result.cover });
    }

    if (req.method === 'POST') {
      // Teste do painel: consulta as URLs do rascunho sem publicar.
      const user = await requireAdmin(req, res);
      if (!user) return;
      const url = safeUrl(req.body?.stream_url);
      if (!url) return res.status(400).json({ error: 'Informe uma URL de streaming válida.' });
      const result = await resolve({ url, metadata_url: safeUrl(req.body?.metadata_url), auto_cover: req.body?.auto_cover !== false });
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json(result);
    }

    res.status(405).json({ error: 'Método não permitido.' });
  } catch (err) {
    console.error('API now-playing error:', err);
    res.status(500).json({ error: err.message || 'Erro interno.' });
  }
}
