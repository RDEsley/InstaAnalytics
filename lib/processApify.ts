// Converte a resposta do Apify no formato do app. Sem dependências de servidor:
// também é usado pelo modo demonstração no navegador.
import { AnalysisResult, InstagramPost, EngagementMetrics } from './types';
import { postEngagement, postsPerWeek, safeCount } from './analytics';

const toPost = (raw: any): InstagramPost => {
  const shortCode = raw.shortCode || raw.shortcode;
  const rawLikes = raw.likesCount ?? raw.likes;
  return {
    id: String(raw.id || shortCode || ''),
    caption: typeof raw.caption === 'string' ? raw.caption : '',
    likesCount: safeCount(rawLikes),
    commentsCount: safeCount(raw.commentsCount ?? raw.comments),
    likesHidden: Number(rawLikes) < 0,
    videoViewCount: raw.videoViewCount ? safeCount(raw.videoViewCount) : undefined,
    timestamp: raw.timestamp || raw.takenAt || new Date().toISOString(),
    url: raw.url || (shortCode ? `https://www.instagram.com/p/${shortCode}/` : 'https://www.instagram.com/'),
    mediaType: raw.type || raw.mediaType || 'image',
    mediaUrl: raw.displayUrl || raw.imageUrl || '',
    locationName: raw.locationName || undefined,
  };
};

export const processApifyData = (data: any[]): AnalysisResult => {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Perfil não encontrado. O perfil pode não existir ou ser privado.');
  }

  const profileData = data.find((item) => item?.username && typeof item.followersCount !== 'undefined');
  if (!profileData) {
    throw new Error('Perfil não encontrado. Verifique o nome de usuário.');
  }

  const profile = {
    username: String(profileData.username),
    fullName: profileData.fullName || profileData.name || '',
    biography: profileData.biography || profileData.bio || '',
    followersCount: safeCount(profileData.followersCount),
    followingCount: safeCount(profileData.followsCount ?? profileData.followingCount),
    postsCount: safeCount(profileData.postsCount),
    profilePicUrl: profileData.profilePicUrlHD || profileData.profilePicUrl || profileData.profilePic || '',
    isPrivate: Boolean(profileData.private ?? profileData.isPrivate),
    isVerified: Boolean(profileData.verified ?? profileData.isVerified),
  };

  const rawPosts: any[] = Array.isArray(profileData.latestPosts)
    ? profileData.latestPosts
    : data.filter((item) => item?.shortCode || item?.shortcode || (item?.id && item?.displayUrl));

  // Remove duplicados (posts fixados às vezes aparecem duas vezes).
  const seen = new Set<string>();
  const posts = rawPosts.map(toPost).filter((p) => {
    if (!p.id || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });

  const n = posts.length;
  const averageLikes = n ? posts.reduce((s, p) => s + p.likesCount, 0) / n : 0;
  const averageComments = n ? posts.reduce((s, p) => s + p.commentsCount, 0) / n : 0;
  const engagementRate = profile.followersCount > 0
    ? ((averageLikes + averageComments) / profile.followersCount) * 100
    : 0;

  const pickBest = (score: (p: InstagramPost) => number) =>
    n ? posts.reduce((best, cur) => (score(cur) > score(best) ? cur : best)) : undefined;
  const bestPostByLikes = pickBest((p) => p.likesCount);

  const engagementMetrics: EngagementMetrics = {
    engagementRate: Math.round(engagementRate * 100) / 100,
    postingFrequency: postsPerWeek(posts).perWeek,
    averageLikes: Math.round(averageLikes),
    averageComments: Math.round(averageComments),
    bestPerformingPost: bestPostByLikes,
    bestPostByLikes,
    bestPostByComments: pickBest((p) => p.commentsCount),
    bestPostByEngagement: pickBest(postEngagement),
  };

  return { profile, posts, engagementMetrics, timestamp: new Date().toISOString() };
};
