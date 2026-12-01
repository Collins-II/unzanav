// Phase 1: Student Profiles and Academic Records
export { AcademicStandingBadge, AcademicStanding } from './AcademicStandingBadge';
export { StudentProfileCard } from './StudentProfileCard';
export { AcademicTranscript } from './AcademicTranscript';
export { StudentProfileHeader } from './StudentProfileHeader';
export { SkillsSection } from './SkillsSection';
export { RecommendationsSection } from './RecommendationsSection';

// Existing Components
export { default as ConnectionsList } from './ConnectionsList';
export { default as AddConnectionButton } from './AddConnectionButton';
export { default as EndorsementBadge } from './EndorsementBadge';
export { default as StudentSearchBar } from './StudentSearchBar';
export { default as StudentResultsGrid } from './StudentResultsGrid';
export { default as ConnectionStatusBadge } from './ConnectionStatusBadge';

// Leaderboard Components
export { LeaderboardTable } from './LeaderboardTable';
export { LeaderboardTypeSelector } from './LeaderboardTypeSelector';
export type { LeaderboardType } from './LeaderboardTypeSelector';
export { LeaderboardCard } from './LeaderboardCard';
export { StudentRankBadge } from './StudentRankBadge';
export { LeaderboardProgrammeFilter } from './LeaderboardProgrammeFilter';
export { LeaderboardMetricCard } from './LeaderboardMetricCard';

/**
 * Leaderboard Types
 */
export interface LeaderboardData {
  id: string;
  rank: number;
  name: string;
  headline: string;
  programme: string;
  cumulativeAverage?: number;
  connections?: number;
  endorsements?: number;
  avatar?: string;
  isCurrentUser?: boolean;
  previousRank?: number;
  lastUpdated?: Date;
}

export interface LeaderboardMetrics {
  cumulativeAverage: number;
  connections: number;
  endorsements: number;
}

export interface LeaderboardState {
  type: 'cumulative' | 'connections' | 'endorsements';
  programme: string | 'all';
  sortBy: 'rank' | 'name' | 'metric';
  sortDirection: 'asc' | 'desc' | null;
  currentPage: number;
  itemsPerPage: number;
}
