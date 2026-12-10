// pages/api/image.ts
// Proxy de imagens do CDN do Instagram. O CDN responde com
// Cross-Origin-Resource-Policy: same-origin, então <img src="https://...cdninstagram.com">
// quebra no navegador. Aqui buscamos a imagem pelo servidor.
//
// Segurança (evita SSRF / proxy aberto):
// - só HTTPS e só hosts do CDN da Meta (allowlist por sufixo);
// - sem seguir redirecionamentos;
// - só content-type image/*, tamanho máximo e timeout.
import type { NextApiRequest, NextApiResponse } from 'next';
import { isAllowedImageUrl } from '@/lib/image';

const MAX_BYTES = 8 * 1024 * 1024;
const TIMEOUT_MS = 8_000;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }

  const { url } = req.query;
  if (!isAllowedImageUrl(url)) {
    return res.status(400).json({ error: 'URL de imagem não permitida' });
  }

  try {
    const upstream = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: 'image/avif,image/webp,image/*' },
    });

    const type = upstream.headers.get('content-type') ?? '';
    const length = Number(upstream.headers.get('content-length') ?? 0);
    if (!upstream.ok || !type.startsWith('image/') || length > MAX_BYTES) {
      return res.status(502).json({ error: 'Imagem indisponível' });
    }

    const buffer = Buffer.from(await upstream.arrayBuffer());
    if (buffer.byteLength > MAX_BYTES) {
      return res.status(502).json({ error: 'Imagem muito grande' });
    }

    res.setHeader('Content-Type', type);
    res.setHeader('Content-Length', buffer.byteLength);
    // As URLs do CDN são assinadas e expiram; cache por 1 dia é suficiente.
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400, immutable');
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    return res.status(200).send(buffer);
  } catch {
    return res.status(504).json({ error: 'Falha ao carregar imagem' });
  }
}
