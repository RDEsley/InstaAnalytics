/*
  InstaAnalytics: schema do banco (Postgres / Neon)

  Rode uma vez no banco novo (Neon → SQL Editor, ou `npm run db:setup`).
  O script é idempotente: pode ser executado de novo sem apagar dados.

  1. Tabelas de autenticação (Better Auth)
    - "user", "session", "account", "verification"
      Colunas em camelCase, no formato padrão do Better Auth.

  2. Tabelas da aplicação
    - profiles, posts, engagement_metrics: cache das análises
    - search_history: histórico por usuário

  Segurança: o banco só é acessado pelo servidor (API routes do Next.js) com a
  DATABASE_URL, que nunca vai para o navegador. O isolamento do histórico por
  usuário é feito nas consultas (WHERE user_id = <usuário da sessão>), no lugar
  das policies de RLS que o Supabase exigia por expor o banco ao navegador.
*/

-- ---------------------------------------------------------------------------
-- Better Auth
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  "image" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expiresAt" timestamptz NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  "scope" text,
  "password" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_session_user_id ON "session"("userId");
CREATE INDEX IF NOT EXISTS idx_account_user_id ON "account"("userId");
CREATE INDEX IF NOT EXISTS idx_verification_identifier ON "verification"("identifier");

-- ---------------------------------------------------------------------------
-- Aplicação
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text UNIQUE NOT NULL,
  full_name text,
  biography text,
  follower_count integer NOT NULL DEFAULT 0,
  following_count integer NOT NULL DEFAULT 0,
  posts_count integer NOT NULL DEFAULT 0,
  profile_pic_url text,
  is_private boolean DEFAULT false,
  is_verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  post_id text UNIQUE NOT NULL,
  caption text,
  likes_count integer NOT NULL DEFAULT 0,
  comments_count integer NOT NULL DEFAULT 0,
  timestamp timestamptz,
  url text,
  media_type text,
  media_url text,
  location_name text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS engagement_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  engagement_rate numeric NOT NULL DEFAULT 0,
  posting_frequency numeric NOT NULL DEFAULT 0,
  average_likes numeric NOT NULL DEFAULT 0,
  average_comments numeric NOT NULL DEFAULT 0,
  best_performing_post_id text,
  best_post_by_likes_id text,
  best_post_by_comments_id text,
  best_post_by_engagement_id text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username text NOT NULL,
  result jsonb,
  status text NOT NULL DEFAULT 'success',
  error_message text,
  timestamp timestamptz DEFAULT now(),
  user_id text REFERENCES "user"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_posts_profile_id ON posts(profile_id);
CREATE INDEX IF NOT EXISTS idx_search_history_user_id_timestamp ON search_history(user_id, timestamp DESC);
