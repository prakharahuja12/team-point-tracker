import { FileDown, Trophy } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import { exportTeamLeaderboardPdf } from '../pdfExport';
import { TabId, TeamLeaderboardRow } from '../types';
import { TeamCrest } from './TeamCrest';

interface TeamLeaderboardViewProps {
  rows: TeamLeaderboardRow[];
  showHindi: boolean;
  isAdmin: boolean;
  onNavigateTab: (tab: TabId) => void;
}

export function TeamLeaderboardView({
  rows,
  showHindi,
  isAdmin,
  onNavigateTab,
}: TeamLeaderboardViewProps) {
  const totalTeamPoints = rows.reduce((sum, r) => sum + r.totalPoints, 0);
  const topTeamScore = rows.length > 0 ? Math.max(rows[0].totalPoints, 1) : 1;
  const leader = rows.length > 0 && rows[0].totalPoints > 0 ? rows[0] : null;
  const runnerUp = rows.length > 1 ? rows[1] : null;
  const leadMargin =
    leader && runnerUp ? leader.totalPoints - runnerUp.totalPoints : null;

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-slate-900">
            {formatBi(LABELS.leaderboards.teamHeading, showHindi)}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            {LABELS.leaderboards.teamSubtitle.en}
            {showHindi && (
              <span className="mt-0.5 block text-slate-600">
                {LABELS.leaderboards.teamSubtitle.hi}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <p className="font-mono text-sm text-slate-600 tabular-nums">
            {rows.length} {rows.length === 1 ? 'team' : 'teams'}
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-blue-700">
              {totalTeamPoints} {LABELS.actions.pts.en} combined
            </span>
          </p>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => exportTeamLeaderboardPdf(rows)}
            className="glass-button-secondary inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-800 hover:border-blue-300 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <FileDown className="h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
            <span>{formatBi(LABELS.actions.exportPdf, showHindi)}</span>
          </button>
        </div>
      </div>

      {/* Leading Team Spotlight Banner */}
      {leader && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-blue-50/45 p-5 ring-1 ring-blue-300/70">
          <div className="flex items-center gap-4">
            <TeamCrest name={leader.teamName} highlighted size="md" />
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-blue-700">
                <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formatBi(LABELS.leaderboards.leadingTeam, showHindi)}</span>
              </div>
              <h3 className="mt-1 font-[var(--font-display)] text-3xl font-bold leading-none tracking-wide text-slate-900">
                {leader.teamName}
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
                {leader.memberCount}{' '}
                {leader.memberCount === 1 ? 'member' : 'members'}
                {leader.mentorName?.trim() && (
                  <>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    <span>Mentor: {leader.mentorName.trim()}</span>
                  </>
                )}
                {leadMargin !== null && (
                  <>
                    <span className="mx-2" aria-hidden="true">
                      ·
                    </span>
                    {leadMargin > 0 ? (
                      <span>
                        +{leadMargin} {LABELS.actions.pts.en} ahead of{' '}
                        {runnerUp?.teamName}
                      </span>
                    ) : (
                      <span>Tied at the top with {runnerUp?.teamName}</span>
                    )}
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-3xl font-bold leading-none text-blue-700 tabular-nums">
              {leader.totalPoints}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-500">
              {LABELS.leaderboards.totalPoints.en}
            </p>
          </div>
        </div>
      )}

      {/* Standings Table */}
      {rows.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-left">
          <p className="text-base text-slate-600">
            {isAdmin
              ? 'No teams yet. Add teams and members to see the team standings.'
              : 'No teams ranked yet. Check back once your mentor adds teams and scores.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigateTab('teams')}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 whitespace-nowrap"
            >
              Go to {LABELS.tabs.teams.en}
            </button>
          )}
        </div>
      ) : (
        <div className="glass-panel overflow-hidden rounded-2xl">
          {/* Mobile Standings List (no horizontal scroll) */}
          <ul className="divide-y divide-slate-200/70 sm:hidden">
            {rows.map((row) => {
              const isLeading = row.rank === 1 && row.totalPoints > 0;
              const pct =
                row.totalPoints > 0
                  ? Math.max(4, Math.round((row.totalPoints / topTeamScore) * 100))
                  : 0;

              return (
                <li
                  key={row.teamId}
                  className={`px-4 py-3.5 transition-colors duration-150 ${
                    isLeading ? 'bg-blue-50/50' : 'bg-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`font-mono text-sm tabular-nums shrink-0 ${
                          isLeading
                            ? 'font-bold text-blue-700'
                            : 'text-slate-500'
                        }`}
                      >
                        #{row.rank}
                      </span>
                      <TeamCrest
                        name={row.teamName}
                        highlighted={isLeading}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p
                            className={`truncate text-base ${
                              isLeading
                                ? 'font-bold text-slate-900'
                                : 'font-semibold text-slate-900'
                            }`}
                          >
                            {row.teamName}
                          </p>
                          {isLeading && (
                            <Trophy
                              className="h-3.5 w-3.5 shrink-0 text-blue-600"
                              aria-label={LABELS.leaderboards.leadingTeam.en}
                            />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-600 tabular-nums">
                          {row.memberCount}{' '}
                          {row.memberCount === 1 ? 'member' : 'members'}
                          {row.mentorName?.trim() && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span>Mentor: {row.mentorName.trim()}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <p
                      className={`font-mono text-base font-bold tabular-nums whitespace-nowrap shrink-0 ${
                        isLeading ? 'text-blue-700' : 'text-slate-900'
                      }`}
                    >
                      {row.totalPoints} {LABELS.actions.pts.en}
                    </p>
                  </div>
                  <div
                    className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: isLeading ? '#2563EB' : '#94A3B8',
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Desktop / Tablet Standings Table */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/75 bg-white/45 text-xs font-semibold tracking-wider text-slate-600">
                  <th className="px-5 py-3.5 whitespace-nowrap">
                    {formatBi(LABELS.leaderboards.rank, showHindi)}
                  </th>
                  <th className="px-5 py-3.5">
                    {formatBi(LABELS.leaderboards.teamName, showHindi)}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {formatBi(LABELS.leaderboards.memberCount, showHindi)}
                  </th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">
                    {formatBi(LABELS.leaderboards.totalPoints, showHindi)}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {rows.map((row) => {
                  const isLeading = row.rank === 1 && row.totalPoints > 0;
                  const pct =
                    row.totalPoints > 0
                      ? Math.max(4, Math.round((row.totalPoints / topTeamScore) * 100))
                      : 0;

                  return (
                    <tr
                      key={row.teamId}
                      className={`transition-colors duration-150 ${
                        isLeading
                          ? 'bg-blue-50/50 hover:bg-blue-50/80'
                          : 'bg-white/25 hover:bg-white/60'
                      }`}
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-mono text-base tabular-nums ${
                              isLeading
                                ? 'font-bold text-blue-700'
                                : 'text-slate-500'
                            }`}
                          >
                            #{row.rank}
                          </span>
                          {isLeading && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                              <Trophy
                                className="h-4 w-4 shrink-0 text-blue-600"
                                aria-hidden="true"
                              />
                              <span>
                                {formatBi(LABELS.leaderboards.leadingTeam, showHindi)}
                              </span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <TeamCrest
                            name={row.teamName}
                            highlighted={isLeading}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-base ${
                                isLeading
                                  ? 'font-bold text-slate-900'
                                  : 'font-semibold text-slate-900'
                              }`}
                            >
                              {row.teamName}
                            </p>
                            {row.mentorName?.trim() && (
                              <p className="mt-0.5 text-xs text-slate-600">
                                Mentor: {row.mentorName.trim()}
                              </p>
                            )}
                            <div
                              className="mt-1.5 h-1.5 w-44 max-w-full overflow-hidden rounded-full bg-slate-200/75"
                              aria-hidden="true"
                            >
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: isLeading ? '#2563EB' : '#94A3B8',
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-sm text-slate-600 tabular-nums whitespace-nowrap">
                        {row.memberCount}
                      </td>
                      <td
                        className={`px-5 py-4 text-right font-mono text-base font-bold tabular-nums whitespace-nowrap ${
                          isLeading ? 'text-blue-700' : 'text-slate-900'
                        }`}
                      >
                        {row.totalPoints} {LABELS.actions.pts.en}
                      </td>
                    </tr>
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
