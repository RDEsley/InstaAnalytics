export interface InstagramProfile {
  username: string;
  fullName?: string;
  biography?: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  profilePicUrl?: string;
  isPrivate?: boolean;
  isVerified?: boolean;
}

export interface InstagramPost {
  id: string;
  caption: string;
  likesCount: number;
  commentsCount: number;
  timestamp: string;
  url: string;
  mediaType: string;
  mediaUrl?: string;
  locationName?: string;
  /** true quando o autor ocultou as curtidas (o Instagram devolve -1). */
  likesHidden?: boolean;
  videoViewCount?: number;
}

export interface EngagementMetrics {
  engagementRate: number;
  /** Posts por semana no período coberto pelos posts analisados. */
  postingFrequency: number;
  averageLikes: number;
  averageComments: number;
  /**
   * Back-compat: historically this meant "post com mais curtidas".
   * Kept to avoid breaking UI/DB consumers.
   */
  bestPerformingPost?: InstagramPost;
  bestPostByLikes?: InstagramPost;
  bestPostByComments?: InstagramPost;
  bestPostByEngagement?: InstagramPost; // likes + comments
}

export interface AnalysisResult {
  profile: InstagramProfile;
  posts: InstagramPost[];
  engagementMetrics: EngagementMetrics;
  timestamp: string;
}

export interface ApiResponse {
  success: boolean;
  data?: AnalysisResult;
  error?: string;
  message?: string;
}

export interface FormData {
  username: string;
}

export interface SearchHistoryEntry {
  id: string;
  username: string;
  timestamp: string;
  result: AnalysisResult;
  status: 'success' | 'error';
  error_message?: string;
}

export interface SearchHistoryFilters {
  username?: string;
  status?: 'success' | 'error';
  page: number;
  limit: number;
  orderBy: 'timestamp' | 'username';
  orderDirection: 'asc' | 'desc';
}