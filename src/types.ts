export type TabId =
  | 'teams'
  | 'tasks'
  | 'completion'
  | 'member-leaderboard'
  | 'team-leaderboard';

export type PanelMode = 'admin' | 'user';

export type TaskPointsMode = 'fixed' | 'variable';

export interface Team {
  id: string;
  name: string;
  mentorName?: string;
  mentorNote?: string;
  mentorPoints?: number;
}

export interface Member {
  id: string;
  name: string;
  teamId: string;
}

export interface Task {
  id: string;
  name: string;
  points: number;
  pointsMode?: TaskPointsMode;
}

/**
 * Maps each memberId to a deduplicated list of taskIds with count >= 1.
 */
export type CompletionsMap = Record<string, string[]>;

/**
 * Maps `${memberId}:${taskId}` to the number of times the member completed the task (>= 1).
 */
export type CompletionCountsMap = Record<string, number>;

/**
 * Maps `${memberId}:${taskId}` to cumulative points awarded by the mentor
 * for variable-points tasks.
 */
export type AwardedPointsMap = Record<string, number>;

export interface TrackerData {
  teams: Team[];
  members: Member[];
  tasks: Task[];
  completions: CompletionsMap;
  completionCounts?: CompletionCountsMap;
  awardedPoints?: AwardedPointsMap;
  mentorCompletions?: CompletionsMap;
  mentorCompletionCounts?: CompletionCountsMap;
  mentorAwardedPoints?: AwardedPointsMap;
}

export interface MemberLeaderboardRow {
  rank: number;
  memberId: string;
  name: string;
  teamId: string;
  teamName: string;
  completedCount: number;
  totalPoints: number;
}

export interface TeamLeaderboardRow {
  rank: number;
  teamId: string;
  teamName: string;
  mentorName?: string;
  memberCount: number;
  memberPoints: number;
  mentorTaskPoints: number;
  mentorBonusPoints: number;
  mentorPoints: number;
  totalPoints: number;
}
