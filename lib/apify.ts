// lib/apify.ts (somente servidor)
import { ApifyClient } from 'apify-client';

export { processApifyData } from './processApify';

const ACTOR_ID = 'apify/instagram-profile-scraper';
const MAX_WAIT_TIME = 90_000; // espera total pelo run
const POLLING_INTERVAL = 3_000;

let client: ApifyClient | null = null;
const getClient = () => {
  if (!process.env.APIFY_API_TOKEN) {
    throw new Error('APIFY_CREDITS_ERROR: APIFY_API_TOKEN não configurado');
  }
  client ??= new ApifyClient({ token: process.env.APIFY_API_TOKEN });
  return client;
};

export const startApifyRun = async (username: string) => {
  try {
    // Aguarda até 60s pelo run; se ainda estiver rodando, o polling abaixo continua.
    return await getClient()
      .actor(ACTOR_ID)
      .call({ usernames: [username], resultsLimit: 50, addParentData: true }, { waitSecs: 60 });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('Erro ao iniciar run do Apify:', msg);
    if (
      /insufficient credits|credit|quota|402|APIFY_TOKEN|APIFY_API_TOKEN|invalid token|authentication failed|free tier|limit exceeded/i.test(
        msg
      )
    ) {
      throw new Error('APIFY_CREDITS_ERROR');
    }
    throw new Error('Falha ao iniciar análise do perfil');
  }
};

export const waitForApifyRun = async (runId: string): Promise<any[]> => {
  const startTime = Date.now();
  const apify = getClient();

  while (Date.now() - startTime < MAX_WAIT_TIME) {
    const runInfo = await apify.run(runId).get();
    if (!runInfo) {
      throw new Error('Falha ao recuperar informações do run do Apify');
    }

    switch (runInfo.status) {
      case 'SUCCEEDED': {
        const { items } = await apify.dataset(runInfo.defaultDatasetId).listItems();
        return items;
      }
      case 'FAILED':
        throw new Error('Análise falhou no Apify. O perfil pode ser inválido ou o serviço pode estar instável.');
      case 'TIMED-OUT':
        throw new Error('Análise no Apify expirou (timed out).');
      case 'ABORTED':
        throw new Error('Análise no Apify foi abortada.');
    }

    await new Promise((resolve) => setTimeout(resolve, POLLING_INTERVAL));
  }

  throw new Error('Análise expirou por tempo de espera. Tente novamente.');
};
