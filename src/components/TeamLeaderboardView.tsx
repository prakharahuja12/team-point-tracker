import { Trophy } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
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
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-[#F2F5FA]">
            {formatBi(LABELS.leaderboards.teamHeading, showHindi)}
          </h2>
          <p className="mt-1 text-sm text-[#8A97B2]">
            {LABELS.leaderboards.teamSubtitle.en}
            {showHindi && (
              <span className="mt-0.5 block text-[#8A97B2]">
                {LABELS.leaderboards.teamSubtitle.hi}
              </span>
            )}
          </p>
        </div>
        <p className="font-mono text-sm text-[#8A97B2] tabular-nums">
          {rows.length} {rows.length === 1 ? 'team' : 'teams'}
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span className="font-semibold text-[#C6F432]">
            {totalTeamPoints} {LABELS.actions.pts.en} combined
          </span>
        </p>
      </div>

      {/* Leading Team Broadcast Banner */}
      {leader && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#C6F432] bg-[#111C33] p-5">
          <div className="flex items-center gap-4">
            <TeamCrest name={leader.teamName} highlighted size="md" />
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#C6F432]">
                <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formatBi(LABELS.leaderboards.leadingTeam, showHindi)}</span>
              </div>
              <h3 className="mt-1 font-[var(--font-display)] text-3xl font-bold leading-none tracking-wide text-[#F2F5FA]">
                {leader.teamName}
              </h3>
              <p className="mt-1.5 text-sm text-[#8A97B2] tabular-nums">
                {leader.memberCount}{' '}
                {leader.memberCount === 1 ? 'member' : 'members'}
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
            <p className="font-mono text-3xl font-bold leading-none text-[#C6F432] tabular-nums">
              {leader.totalPoints}
            </p>
            <p className="mt-1 font-mono text-xs text-[#8A97B2]">
              {LABELS.leaderboards.totalPoints.en}
            </p>
          </div>
        </div>
      )}

      {/* Standings Table */}
      {rows.length === 0 ? (
        <div className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left">
          <p className="text-base text-[#8A97B2]">
            {isAdmin
              ? 'No teams yet. Add teams and members to see the team standings.'
              : 'No teams ranked yet. Check back once your mentor adds teams and scores.'}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigateTab('teams')}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] whitespace-nowrap"
            >
              Go to {LABELS.tabs.teams.en}
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[8px] border border-[#1F2D4A] bg-[#111C33]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1F2D4A] bg-[#0E182B] text-xs font-semibold tracking-wider text-[#8A97B2]">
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
              <tbody className="divide-y divide-[#1F2D4A]">
                {rows.map((row) => {
                  const isLeading = row.rank === 1 && row.totalPoints > 0;
                  const pct =
                    row.totalPoints > 0
                      ? Math.max(4, Math.round((row.totalPoints / topTeamScore) * 100))
                      : 0;

                  return (
                    <tr
                      key={row.teamId}
                      className={
                        isLeading
                          ? 'bg-[#16243F] hover:bg-[#1A2A48]'
                          : 'bg-[#111C33] hover:bg-[#15223D]'
                      }
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-mono text-base tabular-nums ${
                              isLeading
                                ? 'font-bold text-[#C6F432]'
                                : 'text-[#8A97B2]'
                            }`}
                          >
                            #{row.rank}
                          </span>
                          {isLeading && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#C6F432]">
                              <Trophy
                                className="h-4 w-4 shrink-0 text-[#C6F432]"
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
                                  ? 'font-bold text-[#F2F5FA]'
                                  : 'font-semibold text-[#F2F5FA]'
                              }`}
                            >
                              {row.teamName}
                            </p>
                            <div
                              className="mt-1.5 h-1.5 w-44 max-w-full overflow-hidden rounded-[8px] bg-[#0B1426]"
                              aria-hidden="true"
                            >
                              <div
                                className="h-full"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: isLeading ? '#C6F432' : '#3A517D',
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-sm text-[#8A97B2] tabular-nums whitespace-nowrap">
                        {row.memberCount}
                      </td>
                      <td
                        className={`px-5 py-4 text-right font-mono text-base font-bold tabular-nums whitespace-nowrap ${
                          isLeading ? 'text-[#C6F432]' : 'text-[#F2F5FA]'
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
