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
      <section className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left">
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
          {formatBi(LABELS.completionSection.heading, showHindi)}
        </h2>
        <p className="mt-2 text-sm text-[#8A97B2]">
          Add at least one team and member before marking completed tasks.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTab('teams')}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] whitespace-nowrap"
        >
          Go to {LABELS.tabs.teams.en}
        </button>
      </section>
    );
  }

  if (data.tasks.length === 0) {
    return (
      <section className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left">
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
          {formatBi(LABELS.completionSection.heading, showHindi)}
        </h2>
        <p className="mt-2 text-sm text-[#8A97B2]">
          Add at least one task before marking completions for members.
        </p>
        <button
          type="button"
          onClick={() => onNavigateTab('tasks')}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] whitespace-nowrap"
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
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-[#F2F5FA]">
            {formatBi(LABELS.completionSection.heading, showHindi)}
          </h2>
          <p className="mt-1 text-sm text-[#8A97B2]">
            Click any member below to open their task list and mark completions.
            {showHindi && (
              <span className="mt-0.5 block text-[#8A97B2]">
                कार्य सूची खोलने के लिए किसी भी सदस्य पर क्लिक करें।
              </span>
            )}
          </p>
        </div>

        {filteredMembers.length > 0 && (
          <button
            type="button"
            onClick={handleToggleAllFiltered}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#111C33] px-3.5 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
          >
            {allFilteredExpanded ? (
              <>
                <ChevronUp className="h-4 w-4 shrink-0 text-[#8A97B2]" aria-hidden="true" />
                <span>Collapse All</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#8A97B2]" aria-hidden="true" />
                <span>Expand All</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div
          className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          role="group"
          aria-label="Filter by team"
        >
          <button
            type="button"
            onClick={() => setSelectedTeamId('all')}
            className={`min-h-[40px] rounded-[8px] border px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 ${
              effectiveTeamFilter === 'all'
                ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2] hover:border-[#8A97B2] hover:text-[#F2F5FA]'
            }`}
          >
            {LABELS.completionSection.allTeams.en}
          </button>
          {data.teams.map((team) => (
            <button
              key={team.id}
              type="button"
              onClick={() => setSelectedTeamId(team.id)}
              className={`min-h-[40px] rounded-[8px] border px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 ${
                effectiveTeamFilter === team.id
                  ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                  : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2] hover:border-[#8A97B2] hover:text-[#F2F5FA]'
              }`}
            >
              {team.name}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64 shrink-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A97B2]"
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
            className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] pl-9 pr-3 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none sm:min-h-[40px] sm:text-sm"
          />
        </div>
      </div>

      {/* Collapsible Member List */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left text-sm text-[#8A97B2]">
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
                className="overflow-hidden rounded-[8px] border border-[#1F2D4A] bg-[#111C33]"
              >
                {/* Clickable Member Row */}
                <button
                  type="button"
                  onClick={() => toggleMemberExpanded(member.id)}
                  aria-expanded={isExpanded}
                  className={`block w-full px-4 py-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C6F432] sm:px-5 sm:py-4 ${
                    isExpanded
                      ? 'border-b border-[#1F2D4A] bg-[#0E182B]'
                      : 'bg-[#111C33] hover:bg-[#15223D]'
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <TeamCrest name={teamName} size="sm" />
                      <div className="min-w-0">
                        <h3 className="truncate font-[var(--font-display)] text-xl font-bold tracking-wide text-[#F2F5FA] sm:text-2xl">
                          {member.name}
                        </h3>
                        <p className="mt-0.5 truncate text-xs text-[#8A97B2] tabular-nums sm:text-sm">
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
                      <span className="font-mono text-lg font-bold text-[#C6F432] tabular-nums whitespace-nowrap sm:text-xl">
                        {totalPoints} {LABELS.actions.pts.en}
                      </span>
                      <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-1.5 text-xs font-semibold text-[#F2F5FA] whitespace-nowrap">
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
                            className="h-4 w-4 shrink-0 text-[#C6F432]"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-[#8A97B2]"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </div>
                  </div>

                  <div
                    className="mt-3 h-1.5 w-full overflow-hidden rounded-[8px] bg-[#0B1426]"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full bg-[#C6F432]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </button>

                {/* Tasks Rows (Shown only when expanded) */}
                {isExpanded && (
                  <ul className="divide-y divide-[#1F2D4A]">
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
                          className={`flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                            isCompleted ? 'bg-[#15223D]' : 'bg-[#111C33]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-base font-semibold text-[#F2F5FA]">
                              {task.name}
                            </p>
                            <p className="text-sm text-[#8A97B2] tabular-nums">
                              {isCompleted ? (
                                <>
                                  <span className="font-mono font-semibold text-[#C6F432]">
                                    +{earnedPoints} {LABELS.actions.pts.en}
                                  </span>
                                  <span className="mx-2" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-medium text-[#F2F5FA]">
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
                                <span className="font-mono font-semibold text-[#F2F5FA]">
                                  +{task.points} {LABELS.actions.pts.en}
                                </span>
                              )}
                            </p>
                            {rowError && !isCompleted && (
                              <p
                                className="mt-1 text-xs text-[#F87171]"
                                role="alert"
                              >
                                {rowError}
                              </p>
                            )}
                          </div>

                          <div className="flex w-full flex-wrap items-center justify-between gap-2.5 sm:w-auto sm:justify-end shrink-0">
                            {isCompleted ? (
                              <>
                                <span className="inline-flex min-h-[44px] items-center gap-1.5 px-1 text-sm font-semibold text-[#F2F5FA] whitespace-nowrap">
                                  <Check
                                    className="h-4 w-4 shrink-0 text-[#C6F432]"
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
                                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap"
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
                                  className="min-h-[44px] w-24 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 font-mono text-base text-[#F2F5FA] tabular-nums placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none sm:text-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVariableComplete(member.id, task.id)
                                  }
                                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:flex-initial whitespace-nowrap"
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
                                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:w-auto whitespace-nowrap"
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
