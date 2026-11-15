import { AnalysisResult, SearchHistoryEntry, SearchHistoryFilters } from './types';

// Modo visitante: acesso sem conta. Nada é gravado no Supabase; o histórico
// fica só neste navegador e o servidor aplica um limite de análises mais baixo.

const GUEST_FLAG_KEY = 'ia_guest_mode';
const GUEST_HISTORY_KEY = 'ia_guest_history';
const GUEST_HISTORY_MAX = 20;
export const GUEST_CHANGE_EVENT = 'ia-guest-change';

const canUseStorage = () => typeof window !== 'undefined';

const readStorage = (key: string): string | null => {
  if (!canUseStorage()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeStorage = (key: string, value: string | null) => {
  if (!canUseStorage()) return;
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Armazenamento indisponível (aba privada, bloqueio de cookies): segue sem persistir.
  }
};

const notifyChange = () => {
  if (canUseStorage()) window.dispatchEvent(new Event(GUEST_CHANGE_EVENT));
};

export const isGuestMode = (): boolean => readStorage(GUEST_FLAG_KEY) === '1';

export const enterGuestMode = () => {
  writeStorage(GUEST_FLAG_KEY, '1');
  notifyChange();
};

export const exitGuestMode = () => {
  writeStorage(GUEST_FLAG_KEY, null);
  writeStorage(GUEST_HISTORY_KEY, null);
  notifyChange();
};

const readGuestHistory = (): SearchHistoryEntry[] => {
  const raw = readStorage(GUEST_HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const addGuestHistoryEntry = (result: AnalysisResult) => {
  const entry: SearchHistoryEntry = {
    id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    username: result.profile.username.toLowerCase(),
    timestamp: new Date().toISOString(),
    result,
    status: 'success',
  };
  const next = [entry, ...readGuestHistory()].slice(0, GUEST_HISTORY_MAX);
  writeStorage(GUEST_HISTORY_KEY, JSON.stringify(next));
};

export const clearGuestHistory = () => writeStorage(GUEST_HISTORY_KEY, null);

export const getGuestHistory = (
  filters: SearchHistoryFilters
): { entries: SearchHistoryEntry[]; total: number } => {
  let entries = readGuestHistory();

  if (filters.username) {
    const term = filters.username.toLowerCase();
    entries = entries.filter((entry) => entry.username.includes(term));
  }
  if (filters.status) {
    entries = entries.filter((entry) => entry.status === filters.status);
  }

  const direction = filters.orderDirection === 'asc' ? 1 : -1;
  entries.sort((a, b) => {
    const left = filters.orderBy === 'username' ? a.username : a.timestamp;
    const right = filters.orderBy === 'username' ? b.username : b.timestamp;
    return left.localeCompare(right) * direction;
  });

  const from = (filters.page - 1) * filters.limit;
  return { entries: entries.slice(from, from + filters.limit), total: entries.length };
};
