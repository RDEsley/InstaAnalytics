// pages/api/analyze.ts
import { NextApiRequest, NextApiResponse } from 'next';
import { ApiResponse } from '@/lib/types';
import { apiRequestSchema, sanitizeUsername } from '@/lib/validation';
import { rateLimit } from '@/lib/rateLimit';
import { storeAnalysisResults, storeFailedSearch } from '@/lib/repository';
import { getSessionUserId } from '@/lib/session';
import { startApifyRun, waitForApifyRun, processApifyData } from '@/lib/apify';

// A API só atende o próprio site: navegadores sempre enviam Origin em POST,
// então uma origem diferente do host indica chamada de outro domínio.
const isSameOrigin = (req: NextApiRequest): boolean => {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<ApiResponse>
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      error: 'Método não permitido',
      message: 'Apenas requisições POST são permitidas.',
    });
  }
  
  if (!isSameOrigin(req)) {
    return res.status(403).json({
      success: false,
      error: 'Origem não permitida',
      message: 'Esta API só pode ser usada pelo próprio InstaAnalytics.',
    });
  }

  res.setHeader('Cache-Control', 'no-store');

  // Com cookie de sessão válido: usuário logado. Sem sessão: modo visitante.
  let userId: string | null = null;
  let username: string | null = null;

  try {
    userId = await getSessionUserId(req);

    if (rateLimit(req, res, userId ? 'user' : 'guest', userId ?? undefined)) {
      return;
    }
    
    const validationResult = apiRequestSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        error: 'Erro de validação',
        message: validationResult.error.errors[0]?.message || 'Nome de usuário inválido.',
      });
    }
    
    username = sanitizeUsername(validationResult.data.username);
    
    const run = await startApifyRun(username);
    const apifyData = await waitForApifyRun(run.id);
    const analysisResult = processApifyData(apifyData);

    if (analysisResult.profile.isPrivate && analysisResult.posts.length === 0) {
      throw new Error('Perfil não encontrado: perfil privado');
    }
    
    // Visitantes não gravam nada no banco; o histórico deles fica no navegador.
    if (userId) {
      await storeAnalysisResults(analysisResult, userId);
    }
    
    return res.status(200).json({
      success: true,
      data: analysisResult,
      message: 'Análise do perfil concluída com sucesso.',
    });
  } catch (error: any) {
    console.error('→ Erro na API de análise:', error?.message ?? error);
    
    let errorMessage = 'Ocorreu um erro inesperado durante a análise.';
    let statusCode = 500;
    const errorMsg = String(error?.message ?? '').toLowerCase();

    if (errorMsg.includes('perfil privado')) {
      errorMessage = 'Este perfil é privado. Só é possível analisar perfis públicos.';
      statusCode = 404;
    } else if (errorMsg.includes('perfil não encontrado')) {
      errorMessage = 'Perfil não encontrado ou é privado. Por favor, verifique o nome de usuário.';
      statusCode = 404;
    } else if (errorMsg.includes('falhou no apify')) {
      errorMessage = 'A análise do perfil falhou. O perfil pode ser inválido ou o serviço do Instagram pode estar instável.';
      statusCode = 502;
    } else if (errorMsg.includes('expirou')) {
      errorMessage = 'A análise demorou mais que o esperado. Tente novamente em alguns minutos.';
      statusCode = 504;
    } else if (errorMsg.includes('rate limit')) {
      errorMessage = 'Muitas tentativas. Aguarde um momento antes de tentar novamente.';
      statusCode = 429;
    } else if (
      errorMsg.includes('apify_credits_error') ||
      /credit|quota|402|insufficient|api.?key|token.*invalid/i.test(errorMsg)
    ) {
      errorMessage =
        'Os créditos da API do Apify acabaram ou a chave é inválida. Entre em contato com o administrador ou tente novamente mais tarde.';
      statusCode = 503;
    }
    
    // A falha entra no histórico do usuário (só depois de validar o nome).
    if (userId && username) {
      await storeFailedSearch(userId, username, errorMessage);
    }

    return res.status(statusCode).json({
      success: false,
      error: 'Erro na Análise',
      message: errorMessage,
    });
  }
}