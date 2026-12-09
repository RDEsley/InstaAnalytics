import { Pool } from 'pg';

// Uma única pool por instância do servidor. Em dev, o hot reload recria os
// módulos, então guardamos a pool no globalThis para não abrir conexões a mais.
const globalForDb = globalThis as unknown as { __instaPool?: Pool };

export const getPool = (): Pool => {
  if (!globalForDb.__instaPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      // Não lança aqui para o build funcionar sem variáveis; as consultas falham depois.
      console.warn('DATABASE_URL não configurada. Veja o .env.example.');
    }
    globalForDb.__instaPool = new Pool({
      connectionString,
      // Funções serverless: poucas conexões por instância; use a URL "-pooler" do Neon.
      max: 5,
      idleTimeoutMillis: 10_000,
    });
  }
  return globalForDb.__instaPool;
};
