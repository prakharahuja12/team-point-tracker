import { Award, CheckSquare, Trophy, Zap } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import {
  MemberLeaderboardRow,
  TabId,
  TeamLeaderboardRow,
  TrackerData,
} from '../types';

interface LeagueSummaryStripProps {
  data: TrackerData;
  memberLeaderboard: MemberLeaderboardRow[];
  teamLeaderboard: TeamLeaderboardRow[];
  showHindi: boolean;
  isAdmin: boolean;
  onNavigateTab: (tab: TabId) => void;
}

export function LeagueSummaryStrip({
  data,
  memberLeaderboard,
  teamLeaderboard,
  showHindi,
  isAdmin,
  onNavigateTab,
}: LeagueSummaryStripProps) {
  const leadingTeam =
    teamLeaderboard.length > 0 && teamLeaderboard[0].totalPoints > 0
      ? teamLeaderboard[0]
      : null;

  const topMember =
    memberLeaderboard.length > 0 && memberLeaderboard[0].totalPoints > 0
      ? memberLeaderboard[0]
      : null;

  const totalPointsAwarded = memberLeaderboard.reduce(
    (sum, row) => sum + row.totalPoints,
    0
  );

  const taskIds = new Set(data.tasks.map((t) => t.id));
  const totalCompletions = data.members.reduce((sum, member) => {
    const validDone = (data.completions[member.id] ?? []).filter((id) =>
      taskIds.has(id)
    ).length;
    return sum + validDone;
  }, 0);
  const maxPossibleCompletions = data.members.length * data.tasks.length;
  const completionPct =
    maxPossibleCompletions > 0
      ? Math.round((totalCompletions / maxPossibleCompletions) * 100)
      : 0;

  return (
    <section
      aria-label="League overview"
      className="mb-8 grid grid-cols-1 divide-y divide-[#1F2D4A] overflow-hidden rounded-[8px] border border-[#1F2D4A] bg-[#111C33] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x"
    >
      {/* 1. Leading Team */}
      <button
        type="button"
        onClick={() => onNavigateTab('team-leaderboard')}
        className="flex flex-col items-start justify-between gap-2 p-4 text-left hover:bg-[#15223D] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C6F432] sm:border-b sm:border-r sm:border-[#1F2D4A] lg:border-b-0 lg:border-r-0"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#8A97B2]">
          <Trophy className="h-3.5 w-3.5 shrink-0 text-[#C6F432]" aria-hidden="true" />
          <span>{formatBi(LABELS.leaderboards.leadingTeam, showHindi)}</span>
        </div>
        <div className="w-full min-w-0">
          <p className="truncate font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
            {leadingTeam ? leadingTeam.teamName : 'No leader yet'}
          </p>
          <p className="mt-0.5 font-mono text-sm tabular-nums text-[#8A97B2]">
            {leadingTeam ? (
              <>
                <span className="font-bold text-[#C6F432]">
                  {leadingTeam.totalPoints} {LABELS.actions.pts.en}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>
                  {leadingTeam.memberCount}{' '}
                  {leadingTeam.memberCount === 1 ? 'member' : 'members'}
                </span>
              </>
            ) : (
              <span>{data.teams.length} teams registered</span>
            )}
          </p>
        </div>
      </button>

      {/* 2. Top Member */}
      <button
        type="button"
        onClick={() => onNavigateTab('member-leaderboard')}
        className="flex flex-col items-start justify-between gap-2 p-4 text-left hover:bg-[#15223D] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C6F432] sm:border-b sm:border-[#1F2D4A] lg:border-b-0"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#8A97B2]">
          <Award className="h-3.5 w-3.5 shrink-0 text-[#F5C542]" aria-hidden="true" />
          <span>{showHindi ? 'Top Scorer (शीर्ष सदस्य)' : 'Top Scorer'}</span>
        </div>
        <div className="w-full min-w-0">
          <p className="truncate font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
            {topMember ? topMember.name : 'No scores yet'}
          </p>
          <p className="mt-0.5 truncate text-sm text-[#8A97B2] tabular-nums">
            {topMember ? (
              <>
                <span className="font-mono font-bold text-[#F5C542]">
                  {topMember.totalPoints} {LABELS.actions.pts.en}
                </span>
                <span className="mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span>{topMember.teamName}</span>
              </>
            ) : (
              <span>{data.members.length} members registered</span>
            )}
          </p>
        </div>
      </button>

      {/* 3. Completion Rate */}
      <button
        type="button"
        onClick={() =>
          onNavigateTab(isAdmin ? 'completion' : 'member-leaderboard')
        }
        className="flex flex-col items-start justify-between gap-2 p-4 text-left hover:bg-[#15223D] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C6F432] sm:border-r sm:border-[#1F2D4A] lg:border-r-0"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#8A97B2]">
          <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#8A97B2]" aria-hidden="true" />
          <span>{showHindi ? 'Completions (पूर्ण कार्य)' : 'Completions'}</span>
        </div>
        <div className="w-full">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-bold text-[#F2F5FA] tabular-nums">
              {totalCompletions}
              <span className="text-sm font-medium text-[#8A97B2]">
                /{maxPossibleCompletions}
              </span>
            </p>
            <span className="font-mono text-xs font-semibold text-[#C6F432] tabular-nums">
              {completionPct}%
            </span>
          </div>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-[8px] bg-[#0B1426]"
            aria-hidden="true"
          >
            <div
              className="h-full bg-[#C6F432]"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </button>

      {/* 4. Total League Points */}
      <button
        type="button"
        onClick={() => onNavigateTab('tasks')}
        className="flex flex-col items-start justify-between gap-2 p-4 text-left hover:bg-[#15223D] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C6F432]"
      >
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#8A97B2]">
          <Zap className="h-3.5 w-3.5 shrink-0 text-[#C6F432]" aria-hidden="true" />
          <span>{formatBi(LABELS.leaderboards.totalPoints, showHindi)}</span>
        </div>
        <div className="w-full">
          <p className="font-mono text-2xl font-bold text-[#C6F432] tabular-nums">
            {totalPointsAwarded}{' '}
            <span className="text-sm font-semibold text-[#8A97B2]">
              {LABELS.actions.pts.en}
            </span>
          </p>
          <p className="mt-0.5 font-mono text-xs text-[#8A97B2] tabular-nums">
            {data.teams.length} teams · {data.members.length} members ·{' '}
            {data.tasks.length} tasks
          </p>
        </div>
      </button>
    </section>
  );
}
