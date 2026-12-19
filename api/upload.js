import supabase from './db-client.js';
import { cors, requireAdmin, BUCKET, FOLDERS } from './_shared.js';

const TYPES = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/svg+xml': 'svg',
};
const MAX_BYTES = 4 * 1024 * 1024;

export default async function handler(req, res) {
  if (cors(req, res)) return;

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido.' });

    const user = await requireAdmin(req, res);
    if (!user) return;

    const { fileBase64, contentType, folder } = req.body || {};
    const ext = TYPES[contentType];
    if (!ext) return res.status(400).json({ error: 'Formato não suportado. Envie JPG, PNG, WebP ou SVG.' });
    if (!FOLDERS.includes(folder)) return res.status(400).json({ error: 'Destino de upload inválido.' });
    if (typeof fileBase64 !== 'string' || !fileBase64) return res.status(400).json({ error: 'Arquivo vazio.' });

    const buffer = Buffer.from(fileBase64, 'base64');
    if (!buffer.length) return res.status(400).json({ error: 'Arquivo vazio.' });
    if (buffer.length > MAX_BYTES) return res.status(400).json({ error: 'Imagem muito grande (máx. 4 MB).' });

    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, buffer, { contentType, cacheControl: '31536000', upsert: false });
    if (error) throw error;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return res.status(201).json({ url: data.publicUrl, path });
  } catch (err) {
    console.error('API upload error:', err);
    res.status(500).json({ error: err.message || 'Falha no upload.' });
  }
}
