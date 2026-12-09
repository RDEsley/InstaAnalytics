// pages/api/history.ts
// Histórico de buscas do usuário logado: GET lista, POST registra falha, DELETE limpa.
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { getSessionUserId } from '@/lib/session';
import { clearSearchHistory, getSearchHistory, storeFailedSearch } from '@/lib/repository';

const filtersSchema = z.object({
  username: z.string().max(100).optional(),
  status: z.enum(['success', 'error']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(5),
  orderBy: z.enum(['timestamp', 'username']).default('timestamp'),
  orderDirection: z.enum(['asc', 'desc']).default('desc'),
});

const failedSearchSchema = z.object({
  username: z.string().min(1).max(100),
  errorMessage: z.string().max(1000),
});

const isSameOrigin = (req: NextApiRequest): boolean => {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: 'Origem não permitida' });
  }

  const userId = await getSessionUserId(req);
  if (!userId) {
    return res.status(401).json({ error: 'Não autenticado' });
  }

  try {
    if (req.method === 'GET') {
      const parsed = filtersSchema.safeParse(req.query);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Filtros inválidos' });
      }
      const data = await getSearchHistory(userId, parsed.data);
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const parsed = failedSearchSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Dados inválidos' });
      }
      const ok = await storeFailedSearch(userId, parsed.data.username, parsed.data.errorMessage);
      return res.status(ok ? 201 : 500).json({ success: ok });
    }

    if (req.method === 'DELETE') {
      const ok = await clearSearchHistory(userId);
      return res.status(ok ? 200 : 500).json({ success: ok });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Método não permitido' });
  } catch (error) {
    console.error('→ Erro na API de histórico:', error);
    return res.status(500).json({ error: 'Erro ao acessar o histórico' });
  }
}
