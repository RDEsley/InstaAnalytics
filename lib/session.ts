import type { NextApiRequest } from 'next';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from './auth';

// Lê a sessão do Better Auth a partir dos cookies da requisição (Pages Router).
export const getSessionUserId = async (req: NextApiRequest): Promise<string | null> => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  return session?.user.id ?? null;
};
