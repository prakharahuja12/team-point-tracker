import { Award, FileDown } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import { exportMemberLeaderboardPdf } from '../pdfExport';
import { MemberLeaderboardRow, TabId } from '../types';

interface MemberLeaderboardViewProps {
  rows: MemberLeaderboardRow[];
  showHindi: boolean;
  isAdmin: boolean;
  onNavigateTab: (tab: TabId) => void;
}

export function MemberLeaderboardView({
  rows,
  showHindi,
  isAdmin,
  onNavigateTab,
}: MemberLeaderboardViewProps) {
  const totalAwardedPoints = rows.reduce((sum, r) => sum + r.totalPoints, 0);
  const topScore = rows.length > 0 ? Math.max(rows[0].totalPoints, 1) : 1;
  const podiumRows = rows.filter((r) => r.rank <= 3 && r.totalPoints > 0).slice(0, 3);

  const getRankStyle = (rank: number, points: number) => {
    if (points <= 0) {
      return {
        rowBg: 'bg-[#111C33] hover:bg-[#15223D]',
        medalLabel: null as string | null,
        rankTextClass: 'text-[#8A97B2]',
        medalColorClass: '',
        pointsClass: 'text-[#F2F5FA]',
        barColor: '#2A3E66',
        borderHighlight: 'border-[#1F2D4A]',
      };
    }
    if (rank === 1) {
      return {
        rowBg: 'bg-[#16243F] hover:bg-[#1A2A48]',
        medalLabel: formatBi(LABELS.leaderboards.gold, showHindi),
        rankTextClass: 'text-[#C6F432] font-bold',
        medalColorClass: 'text-[#F5C542]',
        pointsClass: 'text-[#C6F432]',
        barColor: '#C6F432',
        borderHighlight: 'border-[#C6F432]',
      };
    }
    if (rank === 2) {
      return {
        rowBg: 'bg-[#142038] hover:bg-[#182744]',
        medalLabel: formatBi(LABELS.leaderboards.silver, showHindi),
        rankTextClass: 'text-[#C0C8D4] font-bold',
        medalColorClass: 'text-[#C0C8D4]',
        pointsClass: 'text-[#F2F5FA]',
        barColor: '#C0C8D4',
        borderHighlight: 'border-[#1F2D4A]',
      };
    }
    if (rank === 3) {
      return {
        rowBg: 'bg-[#131F36] hover:bg-[#172540]',
        medalLabel: formatBi(LABELS.leaderboards.bronze, showHindi),
        rankTextClass: 'text-[#CD7F4A] font-bold',
        medalColorClass: 'text-[#CD7F4A]',
        pointsClass: 'text-[#F2F5FA]',
        barColor: '#CD7F4A',
        borderHighlight: 'border-[#1F2D4A]',
      };
    }
    return {
      rowBg: 'bg-[#111C33] hover:bg-[#15223D]',
      medalLabel: null as string | null,
      rankTextClass: 'text-[#8A97B2]',
      medalColorClass: '',
      pointsClass: 'text-[#F2F5FA]',
      barColor: '#2A3E66',
      borderHighlight: 'border-[#1F2D4A]',
    };
  };

  return (
    <div className="space-y-6 text-left">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-[#F2F5FA]">
            {formatBi(LABELS.leaderboards.memberHeading, showHindi)}
          </h2>
          <p className="mt-1 text-sm text-[#8A97B2]">
            {LABELS.leaderboards.memberSubtitle.en}
            {showHindi && (
              <span className="mt-0.5 block text-[#8A97B2]">
                {LABELS.leaderboards.memberSubtitle.hi}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
          <p className="font-mono text-sm text-[#8A97B2] tabular-nums">
            {rows.length} {rows.length === 1 ? 'member' : 'members'}
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            <span className="font-semibold text-[#C6F432]">
              {totalAwardedPoints} {LABELS.actions.pts.en} total
            </span>
          </p>
          <button
            type="button"
            disabled={rows.length === 0}
            onClick={() => exportMemberLeaderboardPdf(rows)}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#111C33] px-3.5 py-2 text-sm font-semibold text-[#F2F5FA] hover:border-[#C6F432] hover:text-[#C6F432] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formatBi(LABELS.actions.exportPdf, showHindi)}</span>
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
                className={`flex flex-col justify-between rounded-[8px] border bg-[#111C33] p-5 ${style.borderHighlight}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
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
                    <h3 className="mt-3 text-lg font-semibold text-[#F2F5FA]">
                      {row.name}
                    </h3>
                    <p className="mt-0.5 text-sm text-[#8A97B2]">
                      {row.teamName}
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">
                        {row.completedCount} {LABELS.completionSection.tasksDone.en}
                      </span>
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono text-2xl font-bold leading-none tabular-nums ${style.pointsClass}`}
                    >
                      {row.totalPoints}
                    </p>
                    <p className="mt-1 font-mono text-xs text-[#8A97B2]">
                      {LABELS.actions.pts.en}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Standings Table */}
      {rows.length === 0 ? (
        <div className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left">
          <p className="text-base text-[#8A97B2]">
            {isAdmin
              ? 'No members yet. Add teams and members to see the leaderboard.'
              : 'No members ranked yet. Check back once your mentor adds teams and scores.'}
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
          {/* Mobile Standings List (no horizontal scroll) */}
          <ul className="divide-y divide-[#1F2D4A] sm:hidden">
            {rows.map((row) => {
              const style = getRankStyle(row.rank, row.totalPoints);
              const pct =
                row.totalPoints > 0
                  ? Math.max(4, Math.round((row.totalPoints / topScore) * 100))
                  : 0;

              return (
                <li key={row.memberId} className={`px-4 py-3.5 ${style.rowBg}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`pt-0.5 font-mono text-sm tabular-nums shrink-0 ${style.rankTextClass}`}
                      >
                        #{row.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-base font-semibold text-[#F2F5FA]">
                            {row.name}
                          </p>
                          {style.medalLabel && (
                            <Award
                              className={`h-3.5 w-3.5 shrink-0 ${style.medalColorClass}`}
                              aria-label={style.medalLabel}
                            />
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#8A97B2]">
                          {row.teamName}
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="tabular-nums">
                            {row.completedCount} {LABELS.completionSection.tasksDone.en}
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
                    </div>
                  </div>
                  <div
                    className="mt-2.5 h-1 w-full overflow-hidden rounded-[8px] bg-[#0B1426]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: style.barColor,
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
                <tr className="border-b border-[#1F2D4A] bg-[#0E182B] text-xs font-semibold tracking-wider text-[#8A97B2]">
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
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2D4A]">
                {rows.map((row) => {
                  const style = getRankStyle(row.rank, row.totalPoints);
                  const pct =
                    row.totalPoints > 0
                      ? Math.max(4, Math.round((row.totalPoints / topScore) * 100))
                      : 0;

                  return (
                    <tr key={row.memberId} className={style.rowBg}>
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
                        <div className="text-base font-semibold text-[#F2F5FA]">
                          {row.name}
                        </div>
                        <div
                          className="mt-1.5 h-1 w-32 max-w-full overflow-hidden rounded-[8px] bg-[#0B1426]"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: style.barColor,
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-[#8A97B2]">
                        {row.teamName}
                      </td>
                      <td
                        className={`px-5 py-4 text-right font-mono text-base font-bold tabular-nums whitespace-nowrap ${style.pointsClass}`}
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
