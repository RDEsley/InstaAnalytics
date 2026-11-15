import {
  addGuestHistoryEntry,
  enterGuestMode,
  exitGuestMode,
  getGuestHistory,
  isGuestMode,
} from './guest';
import { AnalysisResult, SearchHistoryFilters } from './types';

const makeResult = (username: string) =>
  ({
    profile: { username },
    posts: [],
    engagementMetrics: {},
    timestamp: new Date().toISOString(),
  }) as unknown as AnalysisResult;

const filters: SearchHistoryFilters = {
  page: 1,
  limit: 5,
  orderBy: 'timestamp',
  orderDirection: 'desc',
};

describe('modo visitante', () => {
  beforeEach(() => window.localStorage.clear());

  test('entra e sai do modo visitante', () => {
    expect(isGuestMode()).toBe(false);
    enterGuestMode();
    expect(isGuestMode()).toBe(true);
    exitGuestMode();
    expect(isGuestMode()).toBe(false);
  });

  test('guarda o histórico localmente e filtra por usuário', () => {
    addGuestHistoryEntry(makeResult('Alpha'));
    addGuestHistoryEntry(makeResult('beta'));

    const all = getGuestHistory(filters);
    expect(all.total).toBe(2);
    expect(all.entries[0].username).toBe('beta');

    const filtered = getGuestHistory({ ...filters, username: 'alp' });
    expect(filtered.entries.map((entry) => entry.username)).toEqual(['alpha']);
  });

  test('sair do modo visitante apaga o histórico local', () => {
    enterGuestMode();
    addGuestHistoryEntry(makeResult('alpha'));
    exitGuestMode();
    expect(getGuestHistory(filters).total).toBe(0);
  });
});
