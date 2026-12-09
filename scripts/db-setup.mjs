// Cria as tabelas no banco apontado por DATABASE_URL (Neon). Idempotente.
// Uso: npm run db:setup
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('Defina DATABASE_URL (connection string do Neon) no .env.local ou no ambiente.');
  process.exit(1);
}

const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(schema);
  console.log('Schema aplicado com sucesso.');
} finally {
  await client.end();
}
