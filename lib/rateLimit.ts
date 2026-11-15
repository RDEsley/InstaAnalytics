import { LRUCache } from 'lru-cache';
import { NextApiRequest, NextApiResponse } from 'next';
import { ApiResponse } from './types';

// Limites em memória por instância. Em serverless cada instância conta
// separadamente, então isto é uma barreira de abuso, não uma cota exata.
export type RateLimitTier = 'user' | 'guest';

const TIERS: Record<RateLimitTier, { max: number; windowMs: number; message: string }> = {
  user: {
    max: 5,
    windowMs: 60 * 1000,
    message: 'Muitas tentativas. Aguarde um minuto antes de tentar novamente.',
  },
  guest: {
    max: 3,
    windowMs: 60 * 60 * 1000,
    message:
      'Limite do modo visitante atingido (3 análises por hora). Crie uma conta gratuita para continuar.',
  },
};

interface RateLimitInfo {
  count: number;
  timestamp: number;
}

const caches: Record<RateLimitTier, LRUCache<string, RateLimitInfo>> = {
  user: new LRUCache({ max: 1000, ttl: TIERS.user.windowMs }),
  guest: new LRUCache({ max: 1000, ttl: TIERS.guest.windowMs }),
};

// Na Vercel, x-real-ip é definido pela plataforma e não pode ser forjado pelo cliente.
export const getClientIp = (req: NextApiRequest): string => {
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp) return realIp.trim();

  const forwardedFor = req.headers['x-forwarded-for'];
  if (typeof forwardedFor === 'string' && forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  return req.socket.remoteAddress || 'unknown';
};

// Retorna true quando o limite foi excedido (a resposta 429 já foi enviada).
export const rateLimit = (
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>,
  tier: RateLimitTier = 'user',
  key: string = getClientIp(req)
) => {
  const { max, windowMs, message } = TIERS[tier];
  const cache = caches[tier];
  const now = Date.now();

  const info = cache.get(key) || { count: 0, timestamp: now };
  if (now - info.timestamp > windowMs) {
    info.count = 0;
    info.timestamp = now;
  }

  info.count += 1;
  cache.set(key, info);

  res.setHeader('X-RateLimit-Limit', max);
  res.setHeader('X-RateLimit-Remaining', Math.max(0, max - info.count));
  res.setHeader('X-RateLimit-Reset', new Date(info.timestamp + windowMs).toISOString());

  if (info.count > max) {
    res.status(429).json({
      success: false,
      error: 'Muitas requisições',
      message,
    });
    return true;
  }

  return false;
};
