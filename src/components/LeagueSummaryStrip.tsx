import { Award, CheckSquare, Trophy, Zap } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import { getCompletionCount } from '../storage';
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

  const totalMentorPoints = teamLeaderboard.reduce(
    (sum, row) => sum + row.mentorPoints,
    0
  );
  const totalPointsAwarded = teamLeaderboard.reduce(
    (sum, row) => sum + row.totalPoints,
    0
  );

  const taskIds = new Set(data.tasks.map((t) => t.id));
  const uniqueCompletions = data.members.reduce((sum, member) => {
    const validDone = (data.completions[member.id] ?? []).filter((id) =>
      taskIds.has(id)
    ).length;
    return sum + validDone;
  }, 0);
  const totalCompletions = data.members.reduce((sum, member) => {
    const validIds = (data.completions[member.id] ?? []).filter((id) =>
      taskIds.has(id)
    );
    return (
      sum +
      validIds.reduce(
        (mSum, taskId) =>
          mSum +
          getCompletionCount(
            member.id,
            taskId,
            data.completions,
            data.completionCounts
          ),
        0
      )
    );
  }, 0);
  const maxPossibleCompletions = data.members.length * data.tasks.length;
  const completionPct =
    maxPossibleCompletions > 0
      ? Math.min(100, Math.round((uniqueCompletions / maxPossibleCompletions) * 100))
      : 0;

  return (
    <section
      aria-label="League overview"
      className="glass-panel mb-6 grid grid-cols-2 divide-x divide-y divide-slate-200/85 overflow-hidden rounded-2xl dark:divide-white/12 sm:mb-8 lg:grid-cols-4 lg:divide-y-0"
    >
      {/* 1. Leading Team */}
      <button
        type="button"
        onClick={() => onNavigateTab('team-leaderboard')}
        className="group flex min-w-0 flex-col items-start justify-between gap-2 bg-transparent p-3.5 text-left transition-colors duration-150 hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:hover:bg-white/[0.07] dark:focus-visible:outline-sky-400 sm:p-4"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-600 dark:text-slate-400 sm:text-xs">
          <Trophy
            className="h-3.5 w-3.5 shrink-0 text-blue-600 transition-transform duration-200 group-hover:scale-110 dark:text-sky-400"
            aria-hidden="true"
          />
          <span className="truncate">{formatBi(LABELS.leaderboards.leadingTeam, showHindi)}</span>
        </div>
        <div className="w-full min-w-0">
          <p className="truncate font-[var(--font-display)] text-xl font-bold tracking-wide text-slate-900 dark:text-slate-50 sm:text-2xl">
            {leadingTeam ? leadingTeam.teamName : 'No leader yet'}
          </p>
          <p className="mt-0.5 truncate font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 sm:text-sm">
            {leadingTeam ? (
              <>
                <span className="font-bold text-blue-700 dark:text-sky-300">
                  {leadingTeam.totalPoints} {LABELS.actions.pts.en}
                </span>
                <span className="mx-1" aria-hidden="true">
                  ·
                </span>
                <span>
                  {leadingTeam.memberCount}{' '}
                  {leadingTeam.memberCount === 1 ? 'member' : 'members'}
                </span>
              </>
            ) : (
              <span>{data.teams.length} teams</span>
            )}
          </p>
        </div>
      </button>

      {/* 2. Top Member */}
      <button
        type="button"
        onClick={() => onNavigateTab('member-leaderboard')}
        className="group flex min-w-0 flex-col items-start justify-between gap-2 bg-transparent p-3.5 text-left transition-colors duration-150 hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:hover:bg-white/[0.07] dark:focus-visible:outline-sky-400 sm:p-4"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-600 dark:text-slate-400 sm:text-xs">
          <Award
            className="h-3.5 w-3.5 shrink-0 text-amber-600 transition-transform duration-200 group-hover:scale-110 dark:text-amber-400"
            aria-hidden="true"
          />
          <span className="truncate">{showHindi ? 'Top Scorer (शीर्ष सदस्य)' : 'Top Scorer'}</span>
        </div>
        <div className="w-full min-w-0">
          <p className="truncate font-[var(--font-display)] text-xl font-bold tracking-wide text-slate-900 dark:text-slate-50 sm:text-2xl">
            {topMember ? topMember.name : 'No scores yet'}
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-600 tabular-nums dark:text-slate-400 sm:text-sm">
            {topMember ? (
              <>
                <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                  {topMember.totalPoints} {LABELS.actions.pts.en}
                </span>
                <span className="mx-1" aria-hidden="true">
                  ·
                </span>
                <span>{topMember.teamName}</span>
              </>
            ) : (
              <span>{data.members.length} members</span>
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
        className="group flex min-w-0 flex-col items-start justify-between gap-2 bg-transparent p-3.5 text-left transition-colors duration-150 hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:hover:bg-white/[0.07] dark:focus-visible:outline-sky-400 sm:p-4"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-600 dark:text-slate-400 sm:text-xs">
          <CheckSquare
            className="h-3.5 w-3.5 shrink-0 text-emerald-600 transition-transform duration-200 group-hover:scale-110 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span className="truncate">{showHindi ? 'Completions (पूर्ण कार्य)' : 'Completions'}</span>
        </div>
        <div className="w-full">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-slate-50 sm:text-2xl">
              {totalCompletions}
              <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400 sm:text-sm">
                counted
              </span>
            </p>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
              {completionPct}%
            </span>
          </div>
          <div
            className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800/80"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-emerald-500 transition-[width] duration-500 ease-out dark:bg-emerald-400"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </button>

      {/* 4. Total League Points */}
      <button
        type="button"
        onClick={() => onNavigateTab('tasks')}
        className="group flex min-w-0 flex-col items-start justify-between gap-2 bg-transparent p-3.5 text-left transition-colors duration-150 hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:hover:bg-white/[0.07] dark:focus-visible:outline-sky-400 sm:p-4"
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-600 dark:text-slate-400 sm:text-xs">
          <Zap
            className="h-3.5 w-3.5 shrink-0 text-blue-600 transition-transform duration-200 group-hover:scale-110 dark:text-sky-400"
            aria-hidden="true"
          />
          <span className="truncate">{formatBi(LABELS.leaderboards.totalPoints, showHindi)}</span>
        </div>
        <div className="w-full min-w-0">
          <p className="font-mono text-xl font-bold text-blue-700 tabular-nums dark:text-sky-300 sm:text-2xl">
            {totalPointsAwarded}{' '}
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:text-sm">
              {LABELS.actions.pts.en}
            </span>
          </p>
          <p className="mt-0.5 truncate font-mono text-[11px] text-slate-600 tabular-nums dark:text-slate-400 sm:text-xs">
            {data.teams.length}T · {data.members.length}M · {data.tasks.length} tasks
            {totalMentorPoints > 0 ? ` · +${totalMentorPoints} mentor` : ''}
          </p>
        </div>
      </button>
    </section>
  );
}
