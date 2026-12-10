import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import bcrypt from 'bcryptjs';
import { getPool } from './db';

// Configuração do Better Auth (somente servidor). Usuários e sessões ficam no
// mesmo Postgres (Neon) das análises.
const vercelUrl = (host?: string) => (host ? `https://${host}` : undefined);

const baseURL =
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  vercelUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL);

// Na Vercel, aceita também o domínio do próprio deploy (previews).
const trustedOrigins = [vercelUrl(process.env.VERCEL_URL), vercelUrl(process.env.VERCEL_BRANCH_URL)].filter(
  (origin): origin is string => Boolean(origin)
);

export const auth = betterAuth({
  database: getPool(),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    autoSignIn: false,
    password: {
      hash: hashPassword,
      // Contas migradas do antigo banco guardam a senha em bcrypt ($2a$/$2b$).
      // Elas continuam funcionando; contas novas usam o scrypt padrão.
      verify: async ({ hash, password }) =>
        /^\$2[aby]\$/.test(hash) ? bcrypt.compare(password, hash) : verifyPassword({ hash, password }),
    },
  },
  // Limita tentativas de login/cadastro (força bruta). Em memória por instância.
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 60 * 10, max: 3 },
    },
  },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
