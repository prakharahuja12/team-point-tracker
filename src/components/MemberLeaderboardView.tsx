import { Fragment, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileDown,
  Search,
  X,
} from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import {
  getCompletionCount,
  getCompletionPoints,
  isVariableTask,
} from '../storage';
import { MemberLeaderboardRow, TabId, TrackerData } from '../types';

interface MemberLeaderboardViewProps {
  rows: MemberLeaderboardRow[];
  data: TrackerData;
  showHindi: boolean;
  isAdmin: boolean;
  onNavigateTab: (tab: TabId) => void;
}

export function MemberLeaderboardView({
  rows,
  data,
  showHindi,
  isAdmin,
  onNavigateTab,
}: MemberLeaderboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('all');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);

  const teamsInRows = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rows) {
      if (!map.has(r.teamId)) {
        map.set(r.teamId, r.teamName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [rows]);

  const effectiveTeamFilter =
    selectedTeamId === 'all' || teamsInRows.some((t) => t.id === selectedTeamId)
      ? selectedTeamId
      : 'all';

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (effectiveTeamFilter !== 'all' && row.teamId !== effectiveTeamFilter) {
        return false;
      }
      if (normalizedQuery) {
        return (
          row.name.toLowerCase().includes(normalizedQuery) ||
          row.teamName.toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    });
  }, [rows, effectiveTeamFilter, normalizedQuery]);

  const totalAwardedPoints = rows.reduce((sum, r) => sum + r.totalPoints, 0);
  const topScore = rows.length > 0 ? Math.max(rows[0].totalPoints, 1) : 1;
  const allPodiumCandidates = rows.filter(
    (r) => r.rank <= 3 && r.totalPoints > 0
  );
  const podiumRows = allPodiumCandidates.slice(0, 3);
  const extraTiedPodiumCount = Math.max(
    0,
    allPodiumCandidates.length - podiumRows.length
  );

  const taskMap = useMemo(
    () => new Map(data.tasks.map((t) => [t.id, t])),
    [data.tasks]
  );

  const toggleMemberExpanded = (memberId: string) => {
    setExpandedMemberId((prev) => (prev === memberId ? null : memberId));
  };

  const getMemberTaskBreakdown = (memberId: string) => {
    const completedIds = data.completions[memberId] ?? [];
    return completedIds
      .map((taskId) => {
        const task = taskMap.get(taskId);
        if (!task) return null;
        const count = getCompletionCount(
          memberId,
          taskId,
          data.completions,
          data.completionCounts
        );
        if (count <= 0) return null;
        const earnedPoints = getCompletionPoints(
          memberId,
          task,
          data.awardedPoints,
          data.completionCounts
        );
        return {
          taskId,
          taskName: task.name,
          count,
          earnedPoints,
          unitPoints: task.points,
          variable: isVariableTask(task),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => {
        if (b.earnedPoints !== a.earnedPoints) {
          return b.earnedPoints - a.earnedPoints;
        }
        return a.taskName.localeCompare(b.taskName);
      });
  };

  const renderMemberTasksPanel = (memberId: string, compact = false) => {
    const items = getMemberTaskBreakdown(memberId);
    const totalCount = items.reduce((sum, item) => sum + item.count, 0);

    if (items.length === 0) {
      return (
        <div
          className={`animate-panel-reveal text-xs text-slate-600 dark:text-slate-400 sm:text-sm ${
            compact ? 'pt-3 border-t border-slate-200/80 dark:border-white/10' : ''
          }`}
        >
          No tasks completed yet.
        </div>
      );
    }

    return (
      <div
        className={`animate-panel-reveal ${
          compact ? 'mt-3.5 border-t border-slate-200/80 pt-3 dark:border-white/10' : ''
        }`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-600 dark:text-slate-400">
            <CheckCircle2
              className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span>Completed Tasks</span>
          </div>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {items.length} {items.length === 1 ? 'task' : 'tasks'} · {totalCount} counted
          </span>
        </div>

        <ul className="divide-y divide-slate-200/75 overflow-hidden rounded-xl border border-slate-200/80 bg-white/55 dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.04]">
          {items.map((item) => (
            <li
              key={item.taskId}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                  {item.taskName}
                </p>
                <p className="text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {item.variable ? (
                    <>
                      {item.count} {item.count === 1 ? 'time' : 'times'} · varying
                    </>
                  ) : (
                    <>
                      {item.count}× ({item.unitPoints} {LABELS.actions.pts.en} each)
                    </>
                  )}
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums whitespace-nowrap shrink-0 dark:text-emerald-400 sm:text-sm">
                +{item.earnedPoints} {LABELS.actions.pts.en}
              </span>
            </li>
          ))}
        </ul>
      </div>
    );
  };

  const handleExportPdf = async () => {
    if (exportingPdf || rows.length === 0) return;
    setExportingPdf(true);
    try {
      const { exportMemberLeaderboardPdf } = await import('../pdfExport');
      exportMemberLeaderboardPdf(filteredRows.length > 0 ? filteredRows : rows);
    } finally {
      setExportingPdf(false);
    }
  };

  const getRankStyle = (rank: number, points: number) => {
    if (points <= 0) {
      return {
        rowBg:
          'bg-transparent hover:bg-white/35 dark:hover:bg-white/[0.06]',
        medalLabel: null as string | null,
        rankTextClass: 'text-slate-500 dark:text-slate-400',
        medalColorClass: '',
        pointsClass: 'text-slate-800 dark:text-slate-100',
        barClass: 'bg-slate-400 dark:bg-slate-500',
        cardHighlight: '',
      };
    }
    if (rank === 1) {
      return {
        rowBg:
          'bg-amber-50/35 hover:bg-amber-50/60 dark:bg-amber-500/10 dark:hover:bg-amber-500/16',
        medalLabel: formatBi(LABELS.leaderboards.gold, showHindi),
        rankTextClass: 'text-amber-700 dark:text-amber-300 font-bold',
        medalColorClass: 'text-amber-600 dark:text-amber-400',
        pointsClass: 'text-blue-700 dark:text-sky-300',
        barClass: 'bg-blue-600 dark:bg-sky-400',
        cardHighlight:
          'ring-1 ring-amber-300/80 dark:ring-amber-400/35',
      };
    }
    if (rank === 2) {
      return {
        rowBg:
          'bg-white/15 hover:bg-white/45 dark:bg-white/[0.03] dark:hover:bg-white/[0.07]',
        medalLabel: formatBi(LABELS.leaderboards.silver, showHindi),
        rankTextClass: 'text-slate-600 dark:text-slate-300 font-bold',
        medalColorClass: 'text-slate-500 dark:text-slate-300',
        pointsClass: 'text-slate-900 dark:text-slate-50',
        barClass: 'bg-slate-500 dark:bg-slate-400',
        cardHighlight: '',
      };
    }
    if (rank === 3) {
      return {
        rowBg:
          'bg-orange-50/25 hover:bg-orange-50/50 dark:bg-orange-500/8 dark:hover:bg-orange-500/14',
        medalLabel: formatBi(LABELS.leaderboards.bronze, showHindi),
        rankTextClass: 'text-orange-700 dark:text-orange-300 font-bold',
        medalColorClass: 'text-orange-600 dark:text-orange-400',
        pointsClass: 'text-slate-900 dark:text-slate-50',
        barClass: 'bg-orange-500 dark:bg-orange-400',
        cardHighlight: '',
      };
    }
    return {
      rowBg:
        'bg-transparent hover:bg-white/35 dark:hover:bg-white/[0.06]',
      medalLabel: null as string | null,
      rankTextClass: 'text-slate-500 dark:text-slate-400',
      medalColorClass: '',
      pointsClass: 'text-slate-800 dark:text-slate-100',
      barClass: 'bg-slate-400 dark:bg-slate-500',
      cardHighlight: '',
    };
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
            {formatBi(LABELS.leaderboards.memberHeading, showHindi)}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {LABELS.leaderboards.memberSubtitle.en}
            {showHindi && (
              <span className="mt-0.5 block text-slate-600 dark:text-slate-400">
                {LABELS.leaderboards.memberSubtitle.hi}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <p className="font-mono text-sm text-slate-600 tabular-nums dark:text-slate-400">
            {rows.length} {rows.length === 1 ? 'member' : 'members'}
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-blue-700 dark:text-sky-300">
              {totalAwardedPoints} {LABELS.actions.pts.en} total
            </span>
          </p>
          <button
            type="button"
            disabled={rows.length === 0 || exportingPdf}
            onClick={handleExportPdf}
            className="glass-button-secondary inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-800 transition-all duration-150 hover:border-blue-300 hover:text-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:text-sky-300 dark:focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
          >
            <FileDown
              className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <span>
              {exportingPdf
                ? 'Exporting...'
                : formatBi(LABELS.actions.exportPdf, showHindi)}
            </span>
          </button>
        </div>
      </div>

      {/* Top 3 Podium Spotlight */}
      {podiumRows.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {podiumRows.map((row) => {
            const style = getRankStyle(row.rank, row.totalPoints);
            const rankFormatted = String(row.rank).padStart(2, '0');

            return (
              <div
                key={row.memberId}
                className={`glass-panel glass-card-interactive flex flex-col justify-between rounded-2xl p-5 ${style.cardHighlight}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-[var(--font-display)] text-3xl font-bold leading-none tabular-nums ${style.rankTextClass}`}
                      >
                        {rankFormatted}
                      </span>
                      {style.medalLabel && (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${style.medalColorClass}`}
                        >
                          <Award
                            className={`h-4 w-4 shrink-0 ${style.medalColorClass}`}
                            aria-hidden="true"
                          />
                          <span>{style.medalLabel}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="mt-3 truncate text-lg font-semibold text-slate-900 dark:text-slate-50">
                      {row.name}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                      {row.teamName}
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">
                        {row.completedCount} counted
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono text-2xl font-bold leading-none tabular-nums ${style.pointsClass}`}
                    >
                      {row.totalPoints}
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                      {LABELS.actions.pts.en}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {extraTiedPodiumCount > 0 && (
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
          +{extraTiedPodiumCount} more{' '}
          {extraTiedPodiumCount === 1 ? 'member' : 'members'} tied in the top 3 —
          see full standings below.
        </p>
      )}

      {/* Search & Team Filter Bar */}
      {rows.length > 0 && (
        <div className="glass-panel flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
          {teamsInRows.length > 1 ? (
            <div
              className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
              role="group"
              aria-label="Filter leaderboard by team"
            >
              <button
                type="button"
                onClick={() => setSelectedTeamId('all')}
                className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 ${
                  effectiveTeamFilter === 'all'
                    ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                    : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
                }`}
              >
                {LABELS.completionSection.allTeams.en}
              </button>
              {teamsInRows.map((team) => (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => setSelectedTeamId(team.id)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 ${
                    effectiveTeamFilter === team.id
                      ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                      : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
                  }`}
                >
                  {team.name}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Showing {filteredRows.length} of {rows.length} members
            </p>
          )}

          <div className="relative w-full sm:w-64 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={LABELS.completionSection.searchMember.en}
              aria-label="Search member leaderboard"
              className="glass-input min-h-[42px] w-full rounded-xl pl-9 pr-9 text-base sm:min-h-[38px] sm:text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear member search"
                className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full Standings Table */}
      {rows.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-left">
          <p className="text-base text-slate-600 dark:text-slate-400">
            {isAdmin
              ? 'No members yet. Add teams and members to see the leaderboard.'
              : 'No members ranked yet. Check back once your mentor adds teams and scores.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigateTab('teams')}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap"
            >
              Go to {LABELS.tabs.teams.en}
            </button>
          )}
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 text-left sm:p-6">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No members match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedTeamId('all');
            }}
            className="glass-button-secondary inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          {/* Mobile Standings List (no horizontal scroll) */}
          <ul className="divide-y divide-slate-200/85 dark:divide-white/10 sm:hidden">
            {filteredRows.map((row) => {
              const style = getRankStyle(row.rank, row.totalPoints);
              const pct =
                row.totalPoints > 0
                  ? Math.max(4, Math.round((row.totalPoints / topScore) * 100))
                  : 0;
              const isExpanded = expandedMemberId === row.memberId;

              return (
                <li
                  key={row.memberId}
                  className={`px-4 py-3.5 transition-colors duration-150 ${style.rowBg}`}
                >
                  <button
                    type="button"
                    onClick={() => toggleMemberExpanded(row.memberId)}
                    aria-expanded={isExpanded}
                    className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          className={`pt-0.5 font-mono text-sm tabular-nums shrink-0 ${style.rankTextClass}`}
                        >
                          #{row.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-50">
                              {row.name}
                            </p>
                            {style.medalLabel && (
                              <Award
                                className={`h-3.5 w-3.5 shrink-0 ${style.medalColorClass}`}
                                aria-label={style.medalLabel}
                              />
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-600 dark:text-slate-400">
                            {row.teamName}
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="tabular-nums">
                              {row.completedCount} counted
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p
                          className={`font-mono text-base font-bold tabular-nums whitespace-nowrap ${style.pointsClass}`}
                        >
                          {row.totalPoints} {LABELS.actions.pts.en}
                        </p>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 dark:text-sky-300">
                          <span>{isExpanded ? 'Hide' : 'Tasks'}</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          )}
                        </span>
                      </div>
                    </div>
                    <div
                      className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800/80"
                      aria-hidden="true"
                    >
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ease-out ${style.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>

                  {isExpanded && renderMemberTasksPanel(row.memberId, true)}
                </li>
              );
            })}
          </ul>

          {/* Desktop / Tablet Standings Table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/85 bg-slate-50/55 text-xs font-semibold tracking-wider text-slate-600 dark:border-white/12 dark:bg-white/[0.04] dark:text-slate-400">
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {formatBi(LABELS.leaderboards.rank, showHindi)}
                  </th>
                  <th className="px-5 py-3.5">
                    {formatBi(LABELS.leaderboards.name, showHindi)}
                  </th>
                  <th className="px-5 py-3.5">
                    {formatBi(LABELS.leaderboards.team, showHindi)}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {formatBi(LABELS.leaderboards.totalPoints, showHindi)}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {LABELS.tabs.tasks.en}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/85 dark:divide-white/10">
                {filteredRows.map((row) => {
                  const style = getRankStyle(row.rank, row.totalPoints);
                  const pct =
                    row.totalPoints > 0
                      ? Math.max(4, Math.round((row.totalPoints / topScore) * 100))
                      : 0;
                  const isExpanded = expandedMemberId === row.memberId;

                  return (
                    <Fragment key={row.memberId}>
                      <tr
                        onClick={() => toggleMemberExpanded(row.memberId)}
                        className={`cursor-pointer transition-colors duration-150 ${style.rowBg}`}
                      >
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`font-mono text-base tabular-nums ${style.rankTextClass}`}
                            >
                              #{row.rank}
                            </span>
                            {style.medalLabel && (
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-semibold ${style.medalColorClass}`}
                              >
                                <Award
                                  className={`h-4 w-4 shrink-0 ${style.medalColorClass}`}
                                  aria-hidden="true"
                                />
                                <span>{style.medalLabel}</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-base font-semibold text-slate-900 dark:text-slate-50">
                            {row.name}
                          </div>
                          <div
                            className="mt-1.5 h-1.5 w-32 max-w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800/80"
                            aria-hidden="true"
                          >
                            <div
                              className={`h-full rounded-full transition-[width] duration-500 ease-out ${style.barClass}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600 dark:text-slate-400">
                          {row.teamName}
                        </td>
                        <td
                          className={`px-5 py-4 text-right font-mono text-base font-bold tabular-nums whitespace-nowrap ${style.pointsClass}`}
                        >
                          {row.totalPoints} {LABELS.actions.pts.en}
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMemberExpanded(row.memberId);
                            }}
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? 'Hide' : 'View'} completed tasks for ${row.name}`}
                            className="glass-button-secondary inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-300 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-100 dark:hover:border-sky-400/50 dark:hover:text-sky-300 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                          >
                            <span className="font-mono tabular-nums">
                              {row.completedCount}
                            </span>
                            <span>{isExpanded ? 'Hide' : 'View'}</span>
                            {isExpanded ? (
                              <ChevronUp
                                className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-sky-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/55 dark:bg-white/[0.025]">
                          <td colSpan={5} className="px-5 py-3.5">
                            {renderMemberTasksPanel(row.memberId)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
