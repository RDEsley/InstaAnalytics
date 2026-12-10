import { buildInsights, extractHashtags, postsPerWeek, rankPosts, safeCount, engagementRating } from './analytics';
import { processApifyData } from './processApify';
import { InstagramPost } from './types';

const post = (id: string, likes: number, comments: number, timestamp: string, extra: Partial<InstagramPost> = {}): InstagramPost => ({
  id,
  caption: '',
  likesCount: likes,
  commentsCount: comments,
  timestamp,
  url: `https://www.instagram.com/p/${id}/`,
  mediaType: 'Image',
  ...extra,
});

describe('safeCount', () => {
  test('curtidas ocultas (-1) viram 0', () => expect(safeCount(-1)).toBe(0));
  test('aceita string numérica', () => expect(safeCount('42')).toBe(42));
  test('lixo vira 0', () => expect(safeCount('abc')).toBe(0));
});

describe('rankPosts', () => {
  const posts = [
    post('a', 10, 1, '2026-01-01T10:00:00Z'),
    post('b', 100, 5, '2026-01-02T10:00:00Z'),
    post('c', 50, 90, '2026-01-03T10:00:00Z'),
  ];

  test('ordena do melhor para o pior por engajamento', () => {
    expect(rankPosts(posts, 1000).map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  test('ordena por curtidas e por comentários', () => {
    expect(rankPosts(posts, 1000, 'likes').map((p) => p.id)).toEqual(['b', 'c', 'a']);
    expect(rankPosts(posts, 1000, 'comments').map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  test('ordena por mais recente', () => {
    expect(rankPosts(posts, 1000, 'recent').map((p) => p.id)).toEqual(['c', 'b', 'a']);
  });

  test('não altera o array original', () => {
    rankPosts(posts, 1000);
    expect(posts.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });

  test('calcula posição, taxa e comparação com a média', () => {
    const [first] = rankPosts(posts, 1000);
    expect(first.rank).toBe(1);
    expect(first.engagement).toBe(140);
    expect(first.engagementRate).toBe(14);
    expect(first.vsAverage).toBeGreaterThan(0);
  });

  test('empate: o mais recente fica na frente', () => {
    const tied = [post('old', 10, 0, '2026-01-01T00:00:00Z'), post('new', 10, 0, '2026-02-01T00:00:00Z')];
    expect(rankPosts(tied, 100)[0].id).toBe('new');
  });
});

describe('postsPerWeek', () => {
  test('usa o período real dos posts', () => {
    const now = new Date('2026-01-15T00:00:00Z');
    const posts = [post('1', 0, 0, '2026-01-01T00:00:00Z'), post('2', 0, 0, '2026-01-08T00:00:00Z')];
    expect(postsPerWeek(posts, now)).toEqual({ perWeek: 1, days: 14 });
  });
  test('sem posts', () => expect(postsPerWeek([])).toEqual({ perWeek: 0, days: 0 }));
});

describe('extractHashtags', () => {
  test('extrai sem duplicar e em minúsculas, com acentos', () => {
    expect(extractHashtags('Oi #Viagem #viagem #café_da_manhã')).toEqual(['#viagem', '#café_da_manhã']);
  });
});

describe('buildInsights', () => {
  test('agrega tipos de mídia, hashtags e melhor dia', () => {
    const posts = [
      post('1', 100, 0, '2026-03-02T12:00:00', { mediaType: 'Video', caption: '#a' }),
      post('2', 10, 0, '2026-03-03T12:00:00', { mediaType: 'Image', caption: '#a #b' }),
      post('3', 200, 0, '2026-03-09T12:00:00', { mediaType: 'Video' }),
    ];
    const insights = buildInsights(posts, 1000, new Date('2026-03-10T00:00:00'));
    expect(insights.mediaTypes[0]).toMatchObject({ type: 'video', posts: 2, avgEngagement: 150 });
    expect(insights.hashtags[0]).toMatchObject({ tag: '#a', posts: 2 });
    expect(insights.bestWeekday?.label).toBe('Segunda');
    expect(insights.ranked[0].id).toBe('3');
    expect(insights.timeline.map((t) => t.engagement)).toEqual([100, 10, 200]);
  });
});

describe('engagementRating', () => {
  test('perfis grandes têm referência menor', () => {
    expect(engagementRating(0.8, 5_000).label).toBe('Baixo');
    expect(engagementRating(0.8, 2_000_000).label).toBe('Médio');
  });
});

describe('processApifyData', () => {
  test('trata curtidas ocultas, shortCode e duplicados', () => {
    const result = processApifyData([
      {
        username: 'teste',
        followersCount: 1000,
        followsCount: 10,
        postsCount: 2,
        latestPosts: [
          { id: '1', shortCode: 'AAA', likesCount: -1, commentsCount: 5, timestamp: '2026-01-01T00:00:00Z', type: 'Sidecar' },
          { id: '1', shortCode: 'AAA', likesCount: -1, commentsCount: 5, timestamp: '2026-01-01T00:00:00Z' },
          { id: '2', shortCode: 'BBB', likesCount: 50, commentsCount: 5, timestamp: '2026-01-02T00:00:00Z' },
        ],
      },
    ]);
    expect(result.posts).toHaveLength(2);
    expect(result.posts[0]).toMatchObject({ likesCount: 0, likesHidden: true, url: 'https://www.instagram.com/p/AAA/' });
    expect(result.engagementMetrics.bestPostByEngagement?.id).toBe('2');
    expect(result.engagementMetrics.averageLikes).toBe(25);
  });

  test('sem dados lança "perfil não encontrado"', () => {
    expect(() => processApifyData([])).toThrow(/Perfil não encontrado/);
  });
});
