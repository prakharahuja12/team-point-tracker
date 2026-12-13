import { KeyboardEvent, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
} from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import {
  completionKey,
  getCompletionPoints,
  getMemberPoints,
  isVariableTask,
} from '../storage';
import { TabId, TrackerData } from '../types';
import { TeamCrest } from './TeamCrest';

interface MarkCompletionViewProps {
  data: TrackerData;
  showHindi: boolean;
  onMarkCompleted: (
    memberId: string,
    taskId: string,
    customPoints?: number
  ) => void;
  onUndoCompleted: (memberId: string, taskId: string) => void;
  onNavigateTab: (tab: TabId) => void;
}

export function MarkCompletionView({
  data,
  showHindi,
  onMarkCompleted,
  onUndoCompleted,
  onNavigateTab,
}: MarkCompletionViewProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMemberIds, setExpandedMemberIds] = useState<string[]>([]);
  const [customPointsDraft, setCustomPointsDraft] = useState<
    Record<string, string>
  >({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});

  const teamNameMap = new Map(data.teams.map((t) => [t.id, t.name]));

  if (data.members.length === 0) {
    return (
      <section className="glass-panel rounded-2xl p-6 text-left">
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
          {formatBi(LABELS.completionSection.heading, showHindi)}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Add at least one team and member before marking completed tasks.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTab('teams')}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap"
        >
          Go to {LABELS.tabs.teams.en}
        </button>
      </section>
    );
  }

  if (data.tasks.length === 0) {
    return (
      <section className="glass-panel rounded-2xl p-6 text-left">
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
          {formatBi(LABELS.completionSection.heading, showHindi)}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Add at least one task before marking completions for members.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTab('tasks')}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap"
        >
          Go to {LABELS.tabs.tasks.en}
        </button>
      </section>
    );
  }

  const effectiveTeamFilter =
    selectedTeamId === 'all' || data.teams.some((t) => t.id === selectedTeamId)
      ? selectedTeamId
      : 'all';

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredMembers = data.members.filter((member) => {
    if (effectiveTeamFilter !== 'all' && member.teamId !== effectiveTeamFilter) {
      return false;
    }
    if (normalizedQuery) {
      const teamName = (teamNameMap.get(member.teamId) ?? '').toLowerCase();
      return (
        member.name.toLowerCase().includes(normalizedQuery) ||
        teamName.includes(normalizedQuery)
      );
    }
    return true;
  });

  const expandedSet = new Set(expandedMemberIds);
  const allFilteredExpanded =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => expandedSet.has(m.id));

  const toggleMemberExpanded = (memberId: string) => {
    setExpandedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const handleToggleAllFiltered = () => {
    if (allFilteredExpanded) {
      const filteredIds = new Set(filteredMembers.map((m) => m.id));
      setExpandedMemberIds((prev) => prev.filter((id) => !filteredIds.has(id)));
    } else {
      const next = new Set(expandedMemberIds);
      for (const m of filteredMembers) {
        next.add(m.id);
      }
      setExpandedMemberIds(Array.from(next));
    }
  };

  const handleVariableComplete = (memberId: string, taskId: string) => {
    const key = completionKey(memberId, taskId);
    const raw = (customPointsDraft[key] ?? '').trim();
    const parsed = Number(raw);
    if (!raw || !Number.isInteger(parsed) || parsed <= 0) {
      setRowErrors((prev) => ({
        ...prev,
        [key]: 'Enter a whole number of points greater than 0.',
      }));
      return;
    }
    onMarkCompleted(memberId, taskId, parsed);
    setCustomPointsDraft((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleVariableKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    memberId: string,
    taskId: string
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleVariableComplete(memberId, taskId);
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header & Description */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
            {formatBi(LABELS.completionSection.heading, showHindi)}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Click any member below to open their task list and mark completions.
            {showHindi && (
              <span className="mt-0.5 block text-slate-600 dark:text-slate-400">
                कार्य सूची खोलने के लिए किसी भी सदस्य पर क्लिक करें।
              </span>
            )}
          </p>
        </div>

        {filteredMembers.length > 0 && (
          <button
            type="button"
            onClick={handleToggleAllFiltered}
            className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
          >
            {allFilteredExpanded ? (
              <>
                <ChevronUp
                  className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <span>Collapse All</span>
              </>
            ) : (
              <>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <span>Expand All</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div
          className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          role="group"
          aria-label="Filter by team"
        >
          <button
            type="button"
            onClick={() => setSelectedTeamId('all')}
            className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 ${
              effectiveTeamFilter === 'all'
                ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
            }`}
          >
            {LABELS.completionSection.allTeams.en}
          </button>
          {data.teams.map((team) => (
            <button
              key={team.id}
              type="button"
              onClick={() => setSelectedTeamId(team.id)}
              className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap shrink-0 ${
                effectiveTeamFilter === team.id
                  ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                  : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
              }`}
            >
              {team.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              showHindi
                ? `${LABELS.completionSection.searchMember.en} / ${LABELS.completionSection.searchMember.hi}`
                : LABELS.completionSection.searchMember.en
            }
            aria-label="Search member"
            className="glass-input min-h-[44px] w-full rounded-xl pl-9 pr-3 text-base sm:min-h-[40px] sm:text-sm"
          />
        </div>
      </div>

      {/* Collapsible Member List */}
      {filteredMembers.length === 0 ? (
        <div className="glass-panel rounded-2xl p-6 text-left text-sm text-slate-600 dark:text-slate-400">
          No members match your current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMembers.map((member) => {
            const teamName = teamNameMap.get(member.teamId) ?? 'Unassigned';
            const completedSet = new Set(data.completions[member.id] ?? []);
            const completedCount = data.tasks.filter((t) =>
              completedSet.has(t.id)
            ).length;
            const totalPoints = getMemberPoints(
              member.id,
              data.tasks,
              data.completions,
              data.awardedPoints
            );
            const progressPct =
              data.tasks.length > 0
                ? Math.round((completedCount / data.tasks.length) * 100)
                : 0;
            const isExpanded = expandedSet.has(member.id);

            return (
              <section
                key={member.id}
                className="glass-panel overflow-hidden rounded-2xl"
              >
                {/* Clickable Member Row */}
                <button
                  type="button"
                  onClick={() => toggleMemberExpanded(member.id)}
                  aria-expanded={isExpanded}
                  className={`block w-full px-4 py-3.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 sm:px-5 sm:py-4 ${
                    isExpanded
                      ? 'border-b border-slate-200/75 bg-white/55 dark:border-white/10 dark:bg-white/[0.06]'
                      : 'bg-white/25 hover:bg-white/55 dark:bg-white/[0.015] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <TeamCrest name={teamName} size="sm" />
                      <div className="min-w-0">
                        <h3 className="truncate font-[var(--font-display)] text-xl font-bold tracking-wide text-slate-900 dark:text-slate-50 sm:text-2xl">
                          {member.name}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-slate-600 tabular-nums dark:text-slate-400 sm:text-sm">
                          <span>{teamName}</span>
                          <span className="mx-1.5 sm:mx-2" aria-hidden="true">
                            ·
                          </span>
                          <span>
                            {completedCount} / {data.tasks.length}{' '}
                            {LABELS.completionSection.tasksDone.en}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end sm:gap-4 shrink-0">
                      <span className="font-mono text-lg font-bold text-blue-700 tabular-nums dark:text-sky-300 whitespace-nowrap sm:text-xl">
                        {totalPoints} {LABELS.actions.pts.en}
                      </span>
                      <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/10 dark:text-slate-100 whitespace-nowrap">
                        <span>
                          {isExpanded
                            ? showHindi
                              ? 'Hide Tasks (छिपाएं)'
                              : 'Hide Tasks'
                            : showHindi
                              ? 'View Tasks (कार्य देखें)'
                              : 'View Tasks'}
                        </span>
                        {isExpanded ? (
                          <ChevronUp
                            className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </div>
                  </div>

                  <div
                    className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800/80"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-blue-600 transition-[width] duration-500 ease-out dark:bg-sky-400"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </button>

                {/* Tasks Rows (Shown only when expanded) */}
                {isExpanded && (
                  <ul className="animate-panel-reveal divide-y divide-slate-200/70 dark:divide-white/10">
                    {data.tasks.map((task) => {
                      const isCompleted = completedSet.has(task.id);
                      const variable = isVariableTask(task);
                      const key = completionKey(member.id, task.id);
                      const earnedPoints = getCompletionPoints(
                        member.id,
                        task,
                        data.awardedPoints
                      );
                      const draftValue = customPointsDraft[key] ?? '';
                      const rowError = rowErrors[key];

                      return (
                        <li
                          key={task.id}
                          className={`flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                            isCompleted
                              ? 'bg-emerald-50/50 dark:bg-emerald-500/10'
                              : 'bg-white/25 dark:bg-white/[0.015]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                              {task.name}
                            </p>
                            <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
                              {isCompleted ? (
                                <>
                                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                    +{earnedPoints} {LABELS.actions.pts.en}
                                  </span>
                                  <span className="mx-2" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-medium text-emerald-800 dark:text-emerald-300">
                                    {formatBi(
                                      LABELS.completionSection.completed,
                                      showHindi
                                    )}
                                  </span>
                                </>
                              ) : variable ? (
                                <span>
                                  {formatBi(
                                    LABELS.tasksSection.variableShort,
                                    showHindi
                                  )}
                                </span>
                              ) : (
                                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                                  +{task.points} {LABELS.actions.pts.en}
                                </span>
                              )}
                            </p>
                            {rowError && !isCompleted && (
                              <p
                                className="mt-1 text-xs font-medium text-red-600 dark:text-red-400"
                                role="alert"
                              >
                                {rowError}
                              </p>
                            )}
                          </div>

                          <div className="flex w-full flex-wrap items-center justify-between gap-2.5 sm:w-auto sm:justify-end shrink-0">
                            {isCompleted ? (
                              <>
                                <span className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                                  <Check
                                    className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {LABELS.completionSection.completed.en}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUndoCompleted(member.id, task.id)
                                  }
                                  className="glass-button-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                                >
                                  <RotateCcw
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {showHindi
                                      ? `${LABELS.completionSection.undo.en} (${LABELS.completionSection.undo.hi})`
                                      : LABELS.completionSection.undo.en}
                                  </span>
                                </button>
                              </>
                            ) : variable ? (
                              <div className="flex w-full items-center gap-2 sm:w-auto">
                                <input
                                  type="number"
                                  min={1}
                                  step={1}
                                  inputMode="numeric"
                                  value={draftValue}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCustomPointsDraft((prev) => ({
                                      ...prev,
                                      [key]: val,
                                    }));
                                    if (rowError) {
                                      setRowErrors((prev) => {
                                        const next = { ...prev };
                                        delete next[key];
                                        return next;
                                      });
                                    }
                                  }}
                                  onKeyDown={(e) =>
                                    handleVariableKeyDown(e, member.id, task.id)
                                  }
                                  placeholder="Pts"
                                  aria-label={`Points for ${member.name} on ${task.name}`}
                                  className="glass-input min-h-[44px] w-24 rounded-xl px-3 py-2 font-mono text-base tabular-nums sm:text-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVariableComplete(member.id, task.id)
                                  }
                                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:flex-initial whitespace-nowrap"
                                >
                                  <Check
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {LABELS.completionSection.markCompleted.en}
                                  </span>
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onMarkCompleted(member.id, task.id)
                                }
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:w-auto whitespace-nowrap"
                              >
                                <Check
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>
                                  {LABELS.completionSection.markCompleted.en} (+
                                  {task.points})
                                </span>
                              </button>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
