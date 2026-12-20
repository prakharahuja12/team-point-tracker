import { KeyboardEvent, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Minus,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import {
  completionKey,
  getCompletionCount,
  getCompletionPoints,
  getMemberPoints,
  getMentorPoints,
  isVariableTask,
} from '../storage';
import { TabId, Team, TrackerData } from '../types';
import { TeamCrest } from './TeamCrest';

interface MarkCompletionViewProps {
  data: TrackerData;
  showHindi: boolean;
  onUpdateTaskCount: (
    memberId: string,
    taskId: string,
    nextCount: number,
    nextAwardedPoints?: number,
    options?: { debounceMs?: number }
  ) => void;
  onUpdateTeamMentorPoints: (
    teamId: string,
    mentorPoints: number
  ) => Promise<void> | void;
  onNavigateTab: (tab: TabId) => void;
}

export function MarkCompletionView({
  data,
  showHindi,
  onUpdateTaskCount,
  onUpdateTeamMentorPoints,
  onNavigateTab,
}: MarkCompletionViewProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedMemberIds, setExpandedMemberIds] = useState<string[]>([]);
  const [customPointsDraft, setCustomPointsDraft] = useState<
    Record<string, string>
  >({});
  const [fixedCountDraft, setFixedCountDraft] = useState<
    Record<string, string>
  >({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [mentorPointsDraft, setMentorPointsDraft] = useState<
    Record<string, string>
  >({});
  const [mentorPointsError, setMentorPointsError] = useState<
    Record<string, string>
  >({});
  const fixedEditStartRef = useRef<Record<string, number>>({});

  const teamNameMap = new Map(data.teams.map((t) => [t.id, t.name]));

  const clearMentorDraftAndError = (teamId: string) => {
    setMentorPointsDraft((prev) => {
      if (!(teamId in prev)) return prev;
      const next = { ...prev };
      delete next[teamId];
      return next;
    });
    setMentorPointsError((prev) => {
      if (!(teamId in prev)) return prev;
      const next = { ...prev };
      delete next[teamId];
      return next;
    });
  };

  const handleAdjustMentorPoints = (team: Team, mode: 'add' | 'sub') => {
    const currentPoints = getMentorPoints(team);
    const raw = (mentorPointsDraft[team.id] ?? '').trim();
    const parsed = Number(raw);
    if (!raw || !Number.isInteger(parsed) || parsed <= 0) {
      setMentorPointsError((prev) => ({
        ...prev,
        [team.id]:
          mode === 'add'
            ? 'Enter a whole number of points greater than 0.'
            : 'Enter points to subtract (whole number greater than 0).',
      }));
      return;
    }
    if (mode === 'add' && currentPoints + parsed > 1000000) {
      setMentorPointsError((prev) => ({
        ...prev,
        [team.id]: 'Mentor points cannot exceed 1,000,000.',
      }));
      return;
    }
    const nextPoints =
      mode === 'add'
        ? currentPoints + parsed
        : Math.max(0, currentPoints - parsed);
    onUpdateTeamMentorPoints(team.id, nextPoints);
    clearMentorDraftAndError(team.id);
  };

  if (data.teams.length === 0) {
    return (
      <section className="glass-panel rounded-2xl p-6 text-left">
        <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
          {formatBi(LABELS.completionSection.heading, showHindi)}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Add at least one team and member before counting tasks and awarding points.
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

  const renderMentorPointsCard = (teamsList: Team[]) => {
    if (teamsList.length === 0) return null;
    return (
      <section className="glass-panel overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/85 bg-slate-50/55 px-4 py-3.5 dark:border-white/12 dark:bg-white/[0.04] sm:px-5">
          <div className="flex items-center gap-2.5">
            <GraduationCap
              className="h-5 w-5 shrink-0 text-blue-600 dark:text-sky-400"
              aria-hidden="true"
            />
            <div>
              <h3 className="font-[var(--font-display)] text-xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
                {formatBi(LABELS.teamsSection.mentorPoints, showHindi)}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Add bonus points directly to team mentors. These count toward each team&apos;s total.
              </p>
            </div>
          </div>
        </div>
        <ul className="divide-y divide-slate-200/85 dark:divide-white/10">
          {teamsList.map((team) => {
            const mentorPts = getMentorPoints(team);
            const hasMentor = Boolean(team.mentorName?.trim());
            return (
              <li
                key={team.id}
                className="flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-white/35 dark:hover:bg-white/[0.04] sm:flex-row sm:items-center sm:justify-between sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <TeamCrest name={team.name} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-50">
                      {hasMentor ? team.mentorName?.trim() : `${team.name} Mentor`}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-600 tabular-nums dark:text-slate-400 sm:text-sm">
                      <span>{team.name}</span>
                      <span className="mx-1.5 sm:mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-semibold text-blue-700 dark:text-sky-300">
                        {mentorPts} {LABELS.actions.pts.en}
                      </span>
                    </p>
                    {mentorPointsError[team.id] && (
                      <p
                        className="mt-1 text-xs font-medium text-red-600 dark:text-red-400"
                        role="alert"
                      >
                        {mentorPointsError[team.id]}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end shrink-0">
                  <input
                    type="number"
                    min={1}
                    max={1000000}
                    step={1}
                    inputMode="numeric"
                    value={mentorPointsDraft[team.id] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMentorPointsDraft((prev) => ({
                        ...prev,
                        [team.id]: val,
                      }));
                      if (mentorPointsError[team.id]) {
                        setMentorPointsError((prev) => {
                          const next = { ...prev };
                          delete next[team.id];
                          return next;
                        });
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAdjustMentorPoints(team, 'add');
                      }
                    }}
                    placeholder="Pts"
                    aria-label={`Add or subtract mentor points for ${team.name}`}
                    className="glass-input min-h-[42px] w-24 rounded-xl px-3 py-2 font-mono text-base tabular-nums sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjustMentorPoints(team, 'add')}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:flex-initial whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{LABELS.teamsSection.addMentorPoints.en}</span>
                  </button>
                  {mentorPts > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAdjustMentorPoints(team, 'sub')}
                        title="Subtract entered points"
                        aria-label={`Subtract mentor points for ${team.name}`}
                        className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                      >
                        <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{LABELS.teamsSection.subtractMentorPoints.en}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateTeamMentorPoints(team.id, 0);
                          clearMentorDraftAndError(team.id);
                        }}
                        title={LABELS.teamsSection.resetMentorPoints.en}
                        aria-label={`Reset mentor points for ${team.name}`}
                        className="glass-button-secondary inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl px-2.5 py-2 text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400"
                      >
                        <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  if (data.members.length === 0 || data.tasks.length === 0) {
    return (
      <div className="space-y-6 text-left">
        {renderMentorPointsCard(data.teams)}
        <section className="glass-panel rounded-2xl p-6 text-left">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
            {formatBi(LABELS.completionSection.heading, showHindi)}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {data.members.length === 0
              ? 'Add at least one member before counting tasks and awarding member points.'
              : 'Add at least one task before counting completions for members.'}
          </p>
          <button
            type="button"
            onClick={() =>
              onNavigateTab(data.members.length === 0 ? 'teams' : 'tasks')
            }
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap"
          >
            Go to {data.members.length === 0 ? LABELS.tabs.teams.en : LABELS.tabs.tasks.en}
          </button>
        </section>
      </div>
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

  const filteredMentorTeams = data.teams.filter((team) => {
    if (effectiveTeamFilter !== 'all' && team.id !== effectiveTeamFilter) {
      return false;
    }
    if (normalizedQuery) {
      return (
        team.name.toLowerCase().includes(normalizedQuery) ||
        (team.mentorName ?? '').toLowerCase().includes(normalizedQuery)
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

  const clearDraftAndError = (key: string) => {
    setCustomPointsDraft((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFixedCountDraft((prev) => {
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

  const handleFixedCountChange = (
    memberId: string,
    taskId: string,
    rawValue: string
  ) => {
    const key = completionKey(memberId, taskId);
    const digitsOnly = rawValue.replace(/\D/g, '');

    if (digitsOnly === '') {
      setFixedCountDraft((prev) => ({ ...prev, [key]: '' }));
      setRowErrors((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }

    let parsed = Number.parseInt(digitsOnly, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      parsed = 0;
    }

    if (parsed > 10000) {
      parsed = 10000;
      setRowErrors((prev) => ({
        ...prev,
        [key]: 'Maximum count is 10,000.',
      }));
    } else {
      setRowErrors((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }

    setFixedCountDraft((prev) => ({ ...prev, [key]: String(parsed) }));
    onUpdateTaskCount(memberId, taskId, parsed, 0, { debounceMs: 1000 });
  };

  const handleFixedCountBlur = (memberId: string, taskId: string) => {
    const key = completionKey(memberId, taskId);
    const wasEditing = key in fixedEditStartRef.current;
    delete fixedEditStartRef.current[key];
    const raw = fixedCountDraft[key];

    setFixedCountDraft((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

    if (wasEditing && raw !== undefined && raw.trim() !== '') {
      const parsed = Math.min(
        10000,
        Math.max(0, Number.parseInt(raw, 10) || 0)
      );
      onUpdateTaskCount(memberId, taskId, parsed, 0);
    }
  };

  const handleFixedCountKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    memberId: string,
    taskId: string,
    currentCount: number
  ) => {
    const key = completionKey(memberId, taskId);
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      const startCount = fixedEditStartRef.current[key];
      delete fixedEditStartRef.current[key];
      clearDraftAndError(key);
      if (typeof startCount === 'number' && startCount !== currentCount) {
        onUpdateTaskCount(memberId, taskId, startCount, 0);
      }
      e.currentTarget.blur();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(10000, currentCount + 1);
      setFixedCountDraft((prev) => ({ ...prev, [key]: String(next) }));
      onUpdateTaskCount(memberId, taskId, next, 0, { debounceMs: 1000 });
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(0, currentCount - 1);
      setFixedCountDraft((prev) => ({ ...prev, [key]: String(next) }));
      onUpdateTaskCount(memberId, taskId, next, 0, { debounceMs: 1000 });
    }
  };

  const handleVariableAdd = (
    memberId: string,
    taskId: string,
    currentCount: number,
    currentPoints: number
  ) => {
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
    if (currentPoints + parsed > 1000000) {
      setRowErrors((prev) => ({
        ...prev,
        [key]: 'Total points for a single task cannot exceed 1,000,000.',
      }));
      return;
    }
    if (currentCount + 1 > 10000) {
      setRowErrors((prev) => ({
        ...prev,
        [key]: 'Maximum count is 10,000.',
      }));
      return;
    }
    onUpdateTaskCount(
      memberId,
      taskId,
      currentCount + 1,
      currentPoints + parsed
    );
    clearDraftAndError(key);
  };

  const handleVariableSubtract = (
    memberId: string,
    taskId: string,
    currentCount: number,
    currentPoints: number
  ) => {
    const key = completionKey(memberId, taskId);
    const raw = (customPointsDraft[key] ?? '').trim();
    const parsed = Number(raw);
    if (!raw || !Number.isInteger(parsed) || parsed <= 0) {
      setRowErrors((prev) => ({
        ...prev,
        [key]: 'Enter points to subtract (whole number greater than 0).',
      }));
      return;
    }
    const nextPoints = Math.max(0, currentPoints - parsed);
    if (nextPoints <= 0) {
      onUpdateTaskCount(memberId, taskId, 0, 0);
    } else {
      onUpdateTaskCount(
        memberId,
        taskId,
        Math.max(1, currentCount),
        nextPoints
      );
    }
    clearDraftAndError(key);
  };

  const handleVariableKeyDown = (
    e: KeyboardEvent<HTMLInputElement>,
    memberId: string,
    taskId: string,
    currentCount: number,
    currentPoints: number
  ) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleVariableAdd(memberId, taskId, currentCount, currentPoints);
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
            Click any member below to count tasks and add more points anytime.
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
            placeholder={LABELS.completionSection.searchMember.en}
            aria-label="Search member"
            className="glass-input min-h-[44px] w-full rounded-xl pl-9 pr-3 text-base sm:min-h-[40px] sm:text-sm"
          />
        </div>
      </div>

      {/* Mentor Points Section */}
      {renderMentorPointsCard(filteredMentorTeams)}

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
            const uniqueDoneCount = data.tasks.filter((t) =>
              completedSet.has(t.id)
            ).length;
            const totalCountLogged = data.tasks.reduce(
              (sum, t) =>
                sum +
                getCompletionCount(
                  member.id,
                  t.id,
                  data.completions,
                  data.completionCounts
                ),
              0
            );
            const totalPoints = getMemberPoints(
              member.id,
              data.tasks,
              data.completions,
              data.awardedPoints,
              data.completionCounts
            );
            const progressPct =
              data.tasks.length > 0
                ? Math.round((uniqueDoneCount / data.tasks.length) * 100)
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
                      ? 'border-b border-slate-200/85 bg-slate-50/55 dark:border-white/12 dark:bg-white/[0.05]'
                      : 'bg-transparent hover:bg-white/40 dark:hover:bg-white/[0.05]'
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
                            {totalCountLogged} counted ({uniqueDoneCount}/
                            {data.tasks.length} tasks)
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end sm:gap-4 shrink-0">
                      <span className="font-mono text-lg font-bold text-blue-700 tabular-nums dark:text-sky-300 whitespace-nowrap sm:text-xl">
                        {totalPoints} {LABELS.actions.pts.en}
                      </span>
                      <span className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:border-white/15 dark:bg-white/10 dark:text-slate-100 whitespace-nowrap">
                        <span>{isExpanded ? 'Hide Tasks' : 'Count Tasks'}</span>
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

                {/* Task Counter Rows (Shown when expanded) */}
                {isExpanded && (
                  <ul className="animate-panel-reveal divide-y divide-slate-200/85 dark:divide-white/10">
                    {data.tasks.map((task) => {
                      const count = getCompletionCount(
                        member.id,
                        task.id,
                        data.completions,
                        data.completionCounts
                      );
                      const hasCount = count > 0;
                      const variable = isVariableTask(task);
                      const key = completionKey(member.id, task.id);
                      const earnedPoints = hasCount
                        ? getCompletionPoints(
                            member.id,
                            task,
                            data.awardedPoints,
                            data.completionCounts
                          )
                        : 0;
                      const draftValue = customPointsDraft[key] ?? '';
                      const rowError = rowErrors[key];

                      return (
                        <li
                          key={task.id}
                          className={`flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                            hasCount
                              ? 'bg-emerald-50/35 dark:bg-emerald-500/10'
                              : 'bg-transparent'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                              {task.name}
                            </p>
                            <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
                              {variable ? (
                                hasCount ? (
                                  <>
                                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                      +{earnedPoints} {LABELS.actions.pts.en} total
                                    </span>
                                    <span className="mx-2" aria-hidden="true">
                                      ·
                                    </span>
                                    <span className="font-medium text-emerald-800 dark:text-emerald-300">
                                      {count} {count === 1 ? 'time' : 'times'}
                                    </span>
                                  </>
                                ) : (
                                  <span>
                                    {LABELS.tasksSection.variableShort.en} · 0 times
                                  </span>
                                )
                              ) : hasCount ? (
                                <>
                                  <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                    +{earnedPoints} {LABELS.actions.pts.en}
                                  </span>
                                  <span className="mx-2" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-medium text-emerald-800 dark:text-emerald-300">
                                    {count}× ({task.points} {LABELS.actions.pts.en} each)
                                  </span>
                                </>
                              ) : (
                                <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                                  +{task.points} {LABELS.actions.pts.en} each · 0×
                                </span>
                              )}
                            </p>
                            {rowError && (
                              <p
                                className="mt-1 text-xs font-medium text-red-600 dark:text-red-400"
                                role="alert"
                              >
                                {rowError}
                              </p>
                            )}
                          </div>

                          {/* Right Controls: Counter Stepper (Fixed) or Stackable Points Adder (Variable) */}
                          <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end shrink-0">
                            {variable ? (
                              <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                                <input
                                  type="number"
                                  min={1}
                                  max={1000000}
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
                                    handleVariableKeyDown(
                                      e,
                                      member.id,
                                      task.id,
                                      count,
                                      earnedPoints
                                    )
                                  }
                                  placeholder="Pts"
                                  aria-label={`Add or subtract points for ${member.name} on ${task.name}`}
                                  className="glass-input min-h-[42px] w-24 rounded-xl px-3 py-2 font-mono text-base tabular-nums sm:text-sm"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleVariableAdd(
                                      member.id,
                                      task.id,
                                      count,
                                      earnedPoints
                                    )
                                  }
                                  className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:flex-initial whitespace-nowrap"
                                >
                                  <Plus
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Add Pts</span>
                                </button>
                                {hasCount && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleVariableSubtract(
                                          member.id,
                                          task.id,
                                          count,
                                          earnedPoints
                                        )
                                      }
                                      title="Subtract entered points"
                                      aria-label={`Subtract points for ${member.name} on ${task.name}`}
                                      className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                                    >
                                      <Minus
                                        className="h-4 w-4 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>Sub</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onUpdateTaskCount(member.id, task.id, 0, 0);
                                        clearDraftAndError(key);
                                      }}
                                      title="Reset points to 0"
                                      aria-label={`Reset ${task.name} for ${member.name}`}
                                      className="glass-button-secondary inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl px-2.5 py-2 text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400"
                                    >
                                      <RotateCcw
                                        className="h-4 w-4 shrink-0"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </>
                                )}
                              </div>
                            ) : (
                              <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                                <div className="inline-flex flex-1 items-center justify-between gap-1 rounded-xl border border-slate-200/80 bg-white/70 p-1 dark:border-white/12 dark:bg-white/[0.06] sm:flex-initial">
                                  <button
                                    type="button"
                                    disabled={count <= 0}
                                    onClick={() => {
                                      clearDraftAndError(key);
                                      onUpdateTaskCount(
                                        member.id,
                                        task.id,
                                        Math.max(0, count - 1),
                                        0
                                      );
                                    }}
                                    aria-label={`Decrease count for ${task.name}`}
                                    className="glass-button-secondary inline-flex h-10 w-10 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400"
                                  >
                                    <Minus
                                      className="h-4 w-4 shrink-0"
                                      aria-hidden="true"
                                    />
                                  </button>

                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    value={
                                      fixedCountDraft[key] !== undefined
                                        ? fixedCountDraft[key]
                                        : String(count)
                                    }
                                    onFocus={(e) => {
                                      fixedEditStartRef.current[key] = count;
                                      e.currentTarget.select();
                                    }}
                                    onChange={(e) =>
                                      handleFixedCountChange(
                                        member.id,
                                        task.id,
                                        e.target.value
                                      )
                                    }
                                    onBlur={() =>
                                      handleFixedCountBlur(member.id, task.id)
                                    }
                                    onKeyDown={(e) =>
                                      handleFixedCountKeyDown(
                                        e,
                                        member.id,
                                        task.id,
                                        count
                                      )
                                    }
                                    aria-label={`Count for ${task.name} for ${member.name}`}
                                    className={`h-10 w-16 rounded-lg border border-slate-200/80 bg-white/85 px-1.5 text-center font-mono text-base font-bold tabular-nums shadow-inner shadow-slate-900/[0.03] transition-all duration-150 hover:border-blue-300/80 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-white/15 dark:bg-slate-900/60 dark:hover:border-sky-400/45 dark:focus:border-sky-400 dark:focus:bg-slate-900/90 dark:focus:ring-sky-400/30 ${
                                      hasCount
                                        ? 'text-emerald-700 dark:text-emerald-300'
                                        : 'text-slate-700 dark:text-slate-300'
                                    }`}
                                  />

                                  <button
                                    type="button"
                                    disabled={count >= 10000}
                                    onClick={() => {
                                      clearDraftAndError(key);
                                      onUpdateTaskCount(
                                        member.id,
                                        task.id,
                                        Math.min(10000, count + 1),
                                        0
                                      );
                                    }}
                                    aria-label={`Increase count for ${task.name} (+${task.points} pts)`}
                                    className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                                  >
                                    <Plus
                                      className="h-4 w-4 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span className="font-mono text-xs tabular-nums">
                                      +{task.points}
                                    </span>
                                  </button>
                                </div>

                                {hasCount && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      clearDraftAndError(key);
                                      onUpdateTaskCount(member.id, task.id, 0, 0);
                                    }}
                                    title="Reset count to 0"
                                    aria-label={`Reset count for ${task.name} to 0`}
                                    className="glass-button-secondary inline-flex h-[48px] w-[44px] shrink-0 items-center justify-center rounded-xl text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400"
                                  >
                                    <RotateCcw
                                      className="h-4 w-4 shrink-0"
                                      aria-hidden="true"
                                    />
                                  </button>
                                )}
                              </div>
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
