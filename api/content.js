import { cors, requireAdmin, normalizeContent, cleanupStorage, readDoc, writeDoc } from './_shared.js';

async function adminPayload(email) {
  const [published, draft] = await Promise.all([readDoc('published'), readDoc('draft')]);
  return {
    draft: draft?.doc || published?.doc || null,
    published: published?.doc || null,
    draft_updated_at: draft?.updated_at || null,
    published_updated_at: published?.updated_at || null,
    email,
  };
}

export default async function handler(req, res) {
  if (cors(req, res)) return;

  try {
    if (req.method === 'GET') {
      if (req.query.stage === 'draft') {
        const user = await requireAdmin(req, res);
        if (!user) return;
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).json(await adminPayload(user.email));
      }

      const published = await readDoc('published');
      if (!published) return res.status(404).json({ error: 'Conteúdo ainda não publicado.' });
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=2');
      return res.status(200).json({ data: published.doc, updated_at: published.updated_at });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const user = await requireAdmin(req, res);
      if (!user) return;
      const { action, data } = req.body || {};
      res.setHeader('Cache-Control', 'no-store');

      if (action === 'discard') {
        const published = await readDoc('published');
        if (!published) return res.status(400).json({ error: 'Não há versão publicada para restaurar.' });
        await writeDoc('draft', published.doc);
        return res.status(200).json(await adminPayload(user.email));
      }

      if (action !== 'save' && action !== 'publish') {
        return res.status(400).json({ error: 'Ação inválida.' });
      }
      if (!data || typeof data !== 'object') {
        return res.status(400).json({ error: 'Nenhum conteúdo foi enviado.' });
      }

      const clean = normalizeContent(data);
      if (!clean.brand.name) return res.status(400).json({ error: 'Informe o nome da rádio.' });
      if (!clean.stream.url) return res.status(400).json({ error: 'Informe uma URL de streaming válida.' });

      await writeDoc('draft', clean);
      if (action === 'publish') {
        await writeDoc('published', clean);
        await cleanupStorage([clean]);
      }
      return res.status(200).json(await adminPayload(user.email));
    }

    res.status(405).json({ error: 'Método não permitido.' });
  } catch (err) {
    console.error('API content error:', err);
    res.status(500).json({ error: err.message || 'Erro interno.' });
  }
}
