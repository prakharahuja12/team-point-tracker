import { FormEvent, Fragment, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import {
  getCompletionCount,
  getCompletionPoints,
  isVariableTask,
} from '../storage';
import { Task, TaskPointsMode, TrackerData } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface TasksViewProps {
  data: TrackerData;
  showHindi: boolean;
  isAdmin: boolean;
  onAddTask: (
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => Promise<void> | void;
  onEditTask: (
    taskId: string,
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => Promise<void> | void;
  onDeleteTask: (taskId: string) => Promise<void> | void;
}

export function TasksView({
  data,
  showHindi,
  isAdmin,
  onAddTask,
  onEditTask,
  onDeleteTask,
}: TasksViewProps) {
  const [taskName, setTaskName] = useState('');
  const [pointsMode, setPointsMode] = useState<TaskPointsMode>('fixed');
  const [pointsStr, setPointsStr] = useState('20');
  const [formError, setFormError] = useState('');
  const [submittingTask, setSubmittingTask] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPointsMode, setEditPointsMode] = useState<TaskPointsMode>('fixed');
  const [editPointsStr, setEditPointsStr] = useState('');
  const [editError, setEditError] = useState('');

  const [pendingDeleteTask, setPendingDeleteTask] = useState<Task | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTaskIds, setExpandedTaskIds] = useState<string[]>([]);

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingTask) return;
    const trimmed = taskName.trim();

    if (!trimmed) {
      setFormError('Please enter a task name.');
      return;
    }
    if (trimmed.length > 120) {
      setFormError('Task name must be 120 characters or fewer.');
      return;
    }
    const duplicate = data.tasks.some(
      (t) => t.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setFormError('A task with this name already exists.');
      return;
    }

    let nextPoints = 0;
    if (pointsMode === 'fixed') {
      const parsedPoints = Number(pointsStr);
      if (
        !Number.isInteger(parsedPoints) ||
        parsedPoints <= 0 ||
        parsedPoints > 100000
      ) {
        setFormError('Please enter a whole number between 1 and 100,000.');
        return;
      }
      nextPoints = parsedPoints;
    }

    setSubmittingTask(true);
    try {
      await onAddTask(trimmed, nextPoints, pointsMode);
      setTaskName('');
      setPointsMode('fixed');
      setPointsStr('20');
      setFormError('');
    } finally {
      setSubmittingTask(false);
    }
  };

  const startEdit = (task: Task) => {
    const mode: TaskPointsMode = isVariableTask(task) ? 'variable' : 'fixed';
    setEditingTaskId(task.id);
    setEditName(task.name);
    setEditPointsMode(mode);
    setEditPointsStr(task.points > 0 ? String(task.points) : '20');
    setEditError('');
  };

  const saveEdit = (taskId: string) => {
    const trimmed = editName.trim();

    if (!trimmed) {
      setEditError('Task name cannot be empty.');
      return;
    }
    if (trimmed.length > 120) {
      setEditError('Task name must be 120 characters or fewer.');
      return;
    }
    const duplicate = data.tasks.some(
      (t) => t.id !== taskId && t.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setEditError('A task with this name already exists.');
      return;
    }

    if (editPointsMode === 'fixed') {
      const parsedPoints = Number(editPointsStr);
      if (
        !Number.isInteger(parsedPoints) ||
        parsedPoints <= 0 ||
        parsedPoints > 100000
      ) {
        setEditError('Points must be a whole number between 1 and 100,000.');
        return;
      }
      onEditTask(taskId, trimmed, parsedPoints, 'fixed');
    } else {
      onEditTask(taskId, trimmed, 0, 'variable');
    }

    setEditingTaskId(null);
    setEditError('');
  };

  const teamNameMap = new Map(data.teams.map((t) => [t.id, t.name]));

  const toggleTaskExpanded = (taskId: string) => {
    setExpandedTaskIds((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId]
    );
  };

  const getCompletedMembers = (task: Task) => {
    return data.members
      .filter((member) => (data.completions[member.id] ?? []).includes(task.id))
      .map((member) => ({
        memberId: member.id,
        name: member.name,
        teamName: teamNameMap.get(member.teamId) ?? 'Unassigned',
        count: getCompletionCount(
          member.id,
          task.id,
          data.completions,
          data.completionCounts
        ),
        points: getCompletionPoints(
          member.id,
          task,
          data.awardedPoints,
          data.completionCounts
        ),
      }))
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return a.name.localeCompare(b.name);
      });
  };

  const fixedTasksPoints = data.tasks.reduce(
    (sum, t) => sum + (isVariableTask(t) ? 0 : t.points),
    0
  );
  const variableTaskCount = data.tasks.filter(isVariableTask).length;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTasks = normalizedQuery
    ? data.tasks.filter((t) => t.name.toLowerCase().includes(normalizedQuery))
    : data.tasks;

  return (
    <div className="space-y-8 text-left">
      {/* Add Task Card (Admin Only) */}
      {isAdmin && (
        <section className="glass-panel rounded-2xl p-4 sm:p-6">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
            {formatBi(LABELS.tasksSection.addTask, showHindi)}
          </h2>
          <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
            {/* Points Type Selector */}
            <div>
              <span className="block text-sm font-medium text-slate-600 dark:text-slate-400">
                {formatBi(LABELS.tasksSection.pointsType, showHindi)}
              </span>
              <div
                className="mt-1.5 inline-flex flex-wrap gap-2"
                role="group"
                aria-label="Points type"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPointsMode('fixed');
                    if (formError) setFormError('');
                  }}
                  aria-pressed={pointsMode === 'fixed'}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                    pointsMode === 'fixed'
                      ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                      : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
                  }`}
                >
                  {formatBi(LABELS.tasksSection.fixedPoints, showHindi)}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPointsMode('variable');
                    if (formError) setFormError('');
                  }}
                  aria-pressed={pointsMode === 'variable'}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all duration-150 active:scale-[0.98] whitespace-nowrap ${
                    pointsMode === 'variable'
                      ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                      : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
                  }`}
                >
                  {formatBi(LABELS.tasksSection.variablePoints, showHindi)}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className={pointsMode === 'fixed' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                <label
                  htmlFor="new-task-name"
                  className="block text-sm font-medium text-slate-600 dark:text-slate-400"
                >
                  {formatBi(LABELS.tasksSection.taskName, showHindi)}
                </label>
                <input
                  id="new-task-name"
                  type="text"
                  maxLength={120}
                  value={taskName}
                  onChange={(e) => {
                    setTaskName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={LABELS.tasksSection.taskPlaceholder.en}
                  className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
                />
              </div>

              {pointsMode === 'fixed' && (
                <div>
                  <label
                    htmlFor="new-task-points"
                    className="block text-sm font-medium text-slate-600 dark:text-slate-400"
                  >
                    {formatBi(LABELS.tasksSection.pointsValue, showHindi)}
                  </label>
                  <input
                    id="new-task-points"
                    type="number"
                    min={1}
                    max={100000}
                    step={1}
                    inputMode="numeric"
                    value={pointsStr}
                    onChange={(e) => {
                      setPointsStr(e.target.value);
                      if (formError) setFormError('');
                    }}
                    className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 font-mono text-base tabular-nums"
                  />
                </div>
              )}
            </div>

            {pointsMode === 'variable' && (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Points are not fixed for this task. The mentor will enter the exact points each time it is marked completed for a member.
              </p>
            )}

            {formError && (
              <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingTask}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:w-auto whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{submittingTask ? 'Adding...' : LABELS.tasksSection.addTask.en}</span>
            </button>
          </form>
        </section>
      )}

      {/* Tasks Scoreboard Table */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
              {formatBi(LABELS.tasksSection.allTasks, showHindi)}
            </h2>
            <p className="mt-1 font-mono text-sm text-slate-600 tabular-nums dark:text-slate-400">
              {normalizedQuery ? (
                <>
                  {filteredTasks.length} of {data.tasks.length}{' '}
                  {data.tasks.length === 1 ? 'task' : 'tasks'}
                </>
              ) : (
                <>
                  {data.tasks.length} {data.tasks.length === 1 ? 'task' : 'tasks'}
                </>
              )}
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="font-semibold text-blue-700 dark:text-sky-300">
                {fixedTasksPoints} {LABELS.actions.pts.en} fixed
              </span>
              {variableTaskCount > 0 && (
                <>
                  <span className="mx-2" aria-hidden="true">
                    ·
                  </span>
                  <span>{variableTaskCount} varying</span>
                </>
              )}
            </p>
          </div>

          {data.tasks.length > 0 && (
            <div className="relative w-full sm:w-72 shrink-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  showHindi
                    ? `${LABELS.tasksSection.searchTask.en} / ${LABELS.tasksSection.searchTask.hi}`
                    : LABELS.tasksSection.searchTask.en
                }
                aria-label="Search tasks by name"
                className="glass-input min-h-[44px] w-full rounded-xl pl-9 pr-9 text-base backdrop-blur-md sm:min-h-[42px] sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear task search"
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100 dark:focus-visible:outline-sky-400"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {data.tasks.length === 0 ? (
          <div className="glass-panel rounded-2xl p-5 text-left sm:p-6">
            <p className="text-base text-slate-600 dark:text-slate-400">
              {isAdmin
                ? formatBi(LABELS.tasksSection.noTasks, showHindi)
                : 'No tasks yet. Check back once your mentor adds tasks.'}
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 text-left sm:p-6">
            <p className="text-base text-slate-600 dark:text-slate-400">
              {formatBi(LABELS.tasksSection.noMatchingTasks, showHindi)}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Clear Search</span>
            </button>
          </div>
        ) : (
          <div className="glass-panel overflow-hidden rounded-2xl">
            {/* Mobile Task Cards (no horizontal scroll) */}
            <ul className="divide-y divide-slate-200/70 dark:divide-white/10 sm:hidden">
              {filteredTasks.map((task) => {
                const isEditing = isAdmin && editingTaskId === task.id;
                const completedMembers = getCompletedMembers(task);
                const completedByCount = completedMembers.length;
                const isExpanded = expandedTaskIds.includes(task.id);
                const variable = isVariableTask(task);
                const completionRatio =
                  data.members.length > 0
                    ? Math.round((completedByCount / data.members.length) * 100)
                    : 0;

                if (isEditing) {
                  return (
                    <li
                      key={task.id}
                      className="bg-blue-50/45 p-4 dark:bg-sky-500/10"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditPointsMode('fixed');
                              if (editError) setEditError('');
                            }}
                            className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                              editPointsMode === 'fixed'
                                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                                : 'border-slate-200/80 bg-white/70 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
                            }`}
                          >
                            {LABELS.tasksSection.fixedPoints.en}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditPointsMode('variable');
                              if (editError) setEditError('');
                            }}
                            className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                              editPointsMode === 'variable'
                                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                                : 'border-slate-200/80 bg-white/70 text-slate-600 dark:border-white/10 dark:bg-white/5 dark:text-slate-400'
                            }`}
                          >
                            {LABELS.tasksSection.variablePoints.en}
                          </button>
                        </div>

                        <input
                          type="text"
                          maxLength={120}
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            if (editError) setEditError('');
                          }}
                          aria-label="Edit task name"
                          className="glass-input min-h-[44px] w-full rounded-xl px-3 py-2 text-base"
                        />

                        {editPointsMode === 'fixed' && (
                          <input
                            type="number"
                            min={1}
                            max={100000}
                            step={1}
                            inputMode="numeric"
                            value={editPointsStr}
                            onChange={(e) => {
                              setEditPointsStr(e.target.value);
                              if (editError) setEditError('');
                            }}
                            aria-label="Edit task points"
                            className="glass-input min-h-[44px] w-full rounded-xl px-3 py-2 font-mono text-base tabular-nums"
                          />
                        )}

                        {editError && (
                          <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                            {editError}
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => saveEdit(task.id)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                          >
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{LABELS.actions.save.en}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTaskId(null);
                              setEditError('');
                            }}
                            className="glass-button-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium"
                          >
                            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{LABELS.actions.cancel.en}</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={task.id}
                    className="bg-white/25 p-4 dark:bg-white/[0.015]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                          {task.name}
                        </p>
                        <p className="mt-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                          Completed by {completedByCount}
                          {data.members.length > 0 ? ` / ${data.members.length}` : ''}{' '}
                          {completedByCount === 1 && data.members.length === 0
                            ? 'member'
                            : 'members'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {variable ? (
                          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                            {LABELS.tasksSection.variableShort.en}
                          </span>
                        ) : (
                          <span className="font-mono text-base font-bold text-blue-700 tabular-nums dark:text-sky-300 whitespace-nowrap">
                            {task.points} {LABELS.actions.pts.en}
                          </span>
                        )}
                      </div>
                    </div>

                    {data.members.length > 0 && (
                      <div
                        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800/80"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full rounded-full bg-blue-500/80 transition-[width] duration-500 ease-out dark:bg-sky-400/85"
                          style={{ width: `${completionRatio}%` }}
                        />
                      </div>
                    )}

                    {/* Who Completed Toggle (Mobile) */}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => toggleTaskExpanded(task.id)}
                        aria-expanded={isExpanded}
                        className={`inline-flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 ${
                          isExpanded
                            ? 'border-blue-300 bg-blue-50/85 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                            : 'border-slate-200/80 bg-white/65 text-slate-800 hover:bg-white/90 dark:border-white/10 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {isExpanded
                              ? `Hide Completed By (${completedByCount})`
                              : `Who Completed (${completedByCount})`}
                          </span>
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400"
                            aria-hidden="true"
                          />
                        )}
                      </button>

                      {isExpanded && (
                        <div className="animate-panel-reveal mt-2 overflow-hidden rounded-xl border border-slate-200/75 bg-white/60 dark:border-white/10 dark:bg-white/[0.04]">
                          {completedMembers.length === 0 ? (
                            <p className="px-3 py-2.5 text-xs text-slate-600 dark:text-slate-400">
                              No one has completed this task yet.
                            </p>
                          ) : (
                            <ul className="divide-y divide-slate-200/70 dark:divide-white/10">
                              {completedMembers.map((entry) => (
                                <li
                                  key={entry.memberId}
                                  className="flex items-center justify-between gap-2 px-3 py-2.5"
                                >
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                      {entry.name}
                                    </p>
                                    <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                                      {entry.teamName}
                                      {entry.count > 1 && (
                                        <>
                                          <span className="mx-1.5" aria-hidden="true">
                                            ·
                                          </span>
                                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                            {entry.count}×
                                          </span>
                                        </>
                                      )}
                                    </p>
                                  </div>
                                  <span className="font-mono text-xs font-bold text-blue-700 tabular-nums dark:text-sky-300 whitespace-nowrap shrink-0">
                                    +{entry.points} {LABELS.actions.pts.en}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium"
                        >
                          <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{LABELS.actions.edit.en}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteTask(task)}
                          className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{LABELS.actions.delete.en}</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            {/* Desktop / Tablet Tasks Table */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/75 bg-white/45 text-xs font-semibold tracking-wider text-slate-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-400">
                    <th className="px-5 py-3.5">
                      {formatBi(LABELS.tasksSection.taskName, showHindi)}
                    </th>
                    <th className="px-5 py-3.5 text-right whitespace-nowrap">
                      {formatBi(LABELS.tasksSection.pointsValue, showHindi)}
                    </th>
                    {isAdmin && (
                      <th className="px-5 py-3.5 text-right whitespace-nowrap">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
                  {filteredTasks.map((task) => {
                    const isEditing = isAdmin && editingTaskId === task.id;
                    const completedMembers = getCompletedMembers(task);
                    const completedByCount = completedMembers.length;
                    const isExpanded = expandedTaskIds.includes(task.id);
                    const variable = isVariableTask(task);

                    if (isEditing) {
                      return (
                        <tr
                          key={task.id}
                          className="bg-blue-50/45 dark:bg-sky-500/10"
                        >
                          <td colSpan={isAdmin ? 3 : 2} className="px-5 py-4">
                            <div className="space-y-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditPointsMode('fixed');
                                    if (editError) setEditError('');
                                  }}
                                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                                    editPointsMode === 'fixed'
                                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                                      : 'border-slate-200/80 bg-white/70 text-slate-600 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:text-slate-100'
                                  }`}
                                >
                                  {LABELS.tasksSection.fixedPoints.en}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditPointsMode('variable');
                                    if (editError) setEditError('');
                                  }}
                                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
                                    editPointsMode === 'variable'
                                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                                      : 'border-slate-200/80 bg-white/70 text-slate-600 hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-400 dark:hover:text-slate-100'
                                  }`}
                                >
                                  {LABELS.tasksSection.variablePoints.en}
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  type="text"
                                  maxLength={120}
                                  value={editName}
                                  onChange={(e) => {
                                    setEditName(e.target.value);
                                    if (editError) setEditError('');
                                  }}
                                  aria-label="Edit task name"
                                  className={`glass-input min-h-[44px] w-full rounded-xl px-3 py-2 text-sm ${
                                    editPointsMode === 'fixed'
                                      ? 'sm:col-span-2'
                                      : 'sm:col-span-3'
                                  }`}
                                />
                                {editPointsMode === 'fixed' && (
                                  <input
                                    type="number"
                                    min={1}
                                    max={100000}
                                    step={1}
                                    inputMode="numeric"
                                    value={editPointsStr}
                                    onChange={(e) => {
                                      setEditPointsStr(e.target.value);
                                      if (editError) setEditError('');
                                    }}
                                    aria-label="Edit task points"
                                    className="glass-input min-h-[44px] w-full rounded-xl px-3 py-2 font-mono text-sm tabular-nums"
                                  />
                                )}
                              </div>
                              {editError && (
                                <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                                  {editError}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveEdit(task.id)}
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                                >
                                  <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  <span>{LABELS.actions.save.en}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTaskId(null);
                                    setEditError('');
                                  }}
                                  className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap"
                                >
                                  <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                                  <span>{LABELS.actions.cancel.en}</span>
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    }

                    const completionRatio =
                      data.members.length > 0
                        ? Math.round((completedByCount / data.members.length) * 100)
                        : 0;

                    return (
                      <Fragment key={task.id}>
                        <tr className="bg-white/25 transition-colors duration-150 hover:bg-white/60 dark:bg-white/[0.015] dark:hover:bg-white/[0.06]">
                          <td className="px-5 py-4">
                            <div className="text-base font-semibold text-slate-900 dark:text-slate-50">
                              {task.name}
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                              <span>
                                Completed by {completedByCount}
                                {data.members.length > 0
                                  ? ` / ${data.members.length}`
                                  : ''}{' '}
                                {completedByCount === 1 && data.members.length === 0
                                  ? 'member'
                                  : 'members'}
                              </span>
                              {data.members.length > 0 && (
                                <span
                                  className="inline-block h-1.5 w-24 overflow-hidden rounded-full bg-slate-200/75 dark:bg-slate-800/80"
                                  aria-hidden="true"
                                >
                                  <span
                                    className="block h-full rounded-full bg-blue-500/80 transition-[width] duration-500 ease-out dark:bg-sky-400/85"
                                    style={{ width: `${completionRatio}%` }}
                                  />
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleTaskExpanded(task.id)}
                                aria-expanded={isExpanded}
                                className={`inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap ${
                                  isExpanded
                                    ? 'border-blue-300 bg-blue-50/90 text-blue-700 dark:border-sky-400/40 dark:bg-sky-500/20 dark:text-sky-300'
                                    : 'border-slate-200/80 bg-white/70 text-slate-700 hover:bg-white hover:text-slate-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-slate-100'
                                }`}
                              >
                                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {isExpanded
                                    ? 'Hide list'
                                    : `Who completed (${completedByCount})`}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                ) : (
                                  <ChevronDown
                                    className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            {variable ? (
                              <span className="font-mono text-sm font-semibold text-slate-700 dark:text-slate-300">
                                {formatBi(LABELS.tasksSection.variableShort, showHindi)}
                              </span>
                            ) : (
                              <span className="font-mono text-base font-bold text-blue-700 tabular-nums dark:text-sky-300">
                                {task.points} {LABELS.actions.pts.en}
                              </span>
                            )}
                          </td>
                          {isAdmin && (
                            <td className="px-5 py-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => startEdit(task)}
                                  className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                                >
                                  <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{LABELS.actions.edit.en}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteTask(task)}
                                  className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                                >
                                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>{LABELS.actions.delete.en}</span>
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                        {isExpanded && (
                          <tr className="bg-slate-50/60 dark:bg-white/[0.03]">
                            <td colSpan={isAdmin ? 3 : 2} className="px-5 py-3.5">
                              <div className="animate-panel-reveal">
                                {completedMembers.length === 0 ? (
                                  <p className="text-sm text-slate-600 dark:text-slate-400">
                                    No one has completed this task yet.
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {completedMembers.map((entry) => (
                                      <div
                                        key={entry.memberId}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-white/90 bg-white/80 px-3.5 py-2.5 shadow-xs dark:border-white/10 dark:bg-white/[0.06]"
                                      >
                                        <div className="min-w-0">
                                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {entry.name}
                                          </p>
                                          <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                                            {entry.teamName}
                                            {entry.count > 1 && (
                                              <>
                                                <span className="mx-1.5" aria-hidden="true">
                                                  ·
                                                </span>
                                                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                                                  {entry.count}×
                                                </span>
                                              </>
                                            )}
                                          </p>
                                        </div>
                                        <span className="font-mono text-xs font-bold text-blue-700 tabular-nums dark:text-sky-300 whitespace-nowrap shrink-0">
                                          +{entry.points} {LABELS.actions.pts.en}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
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
      </section>

      <ConfirmModal
        open={pendingDeleteTask !== null}
        title={
          pendingDeleteTask
            ? `Delete "${pendingDeleteTask.name}"?`
            : 'Delete task?'
        }
        description={
          pendingDeleteTask
            ? isVariableTask(pendingDeleteTask)
              ? `Removing "${pendingDeleteTask.name}" will also subtract any points awarded for this task from members who completed it.`
              : `Removing "${pendingDeleteTask.name}" (${pendingDeleteTask.points} points) will also subtract its points from any member who completed it.`
            : ''
        }
        confirmLabel={LABELS.actions.delete.en}
        cancelLabel={LABELS.actions.cancel.en}
        onConfirm={() => {
          if (pendingDeleteTask) {
            onDeleteTask(pendingDeleteTask.id);
          }
          setPendingDeleteTask(null);
        }}
        onCancel={() => setPendingDeleteTask(null)}
      />
    </div>
  );
}
