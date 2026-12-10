import { ApiResponse, FormData } from './types';

// Chama a API interna de análise. Nunca lança: devolve sempre um ApiResponse.
export const analyzeInstagramProfile = async (data: FormData, signal?: AbortSignal): Promise<ApiResponse> => {
  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(data),
      signal,
    });

    const body = await response.json().catch(() => null);
    if (!response.ok || !body) {
      return {
        success: false,
        error: body?.error || 'Falha na análise',
        message: body?.message || `O servidor respondeu com erro (${response.status}). Tente novamente.`,
      };
    }
    return body as ApiResponse;
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') {
      return { success: false, error: 'Cancelado', message: 'A análise foi cancelada.' };
    }
    return {
      success: false,
      error: 'Erro de rede',
      message: 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.',
    };
  }
};
