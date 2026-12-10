// Funções do navegador para o histórico do usuário logado (via /api/history).
import { SearchHistoryEntry, SearchHistoryFilters } from './types';

export const getSearchHistory = async (
  filters: SearchHistoryFilters
): Promise<{ entries: SearchHistoryEntry[]; total: number }> => {
  try {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') params.set(key, String(value));
    });
    const response = await fetch(`/api/history?${params.toString()}`, { credentials: 'same-origin' });
    if (!response.ok) return { entries: [], total: 0 };
    return await response.json();
  } catch (error) {
    console.error('Erro ao buscar histórico:', error);
    return { entries: [], total: 0 };
  }
};

export const clearSearchHistory = async (): Promise<boolean> => {
  try {
    const response = await fetch('/api/history', { method: 'DELETE', credentials: 'same-origin' });
    return response.ok;
  } catch (error) {
    console.error('Erro ao limpar histórico:', error);
    return false;
  }
};
