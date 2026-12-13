import { FormEvent, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import { isVariableTask } from '../storage';
import { Task, TaskPointsMode, TrackerData } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface TasksViewProps {
  data: TrackerData;
  showHindi: boolean;
  isAdmin: boolean;
  onAddTask: (name: string, points: number, pointsMode: TaskPointsMode) => void;
  onEditTask: (
    taskId: string,
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => void;
  onDeleteTask: (taskId: string) => void;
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

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editPointsMode, setEditPointsMode] = useState<TaskPointsMode>('fixed');
  const [editPointsStr, setEditPointsStr] = useState('');
  const [editError, setEditError] = useState('');

  const [pendingDeleteTask, setPendingDeleteTask] = useState<Task | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = taskName.trim();

    if (!trimmed) {
      setFormError('Please enter a task name.');
      return;
    }

    if (pointsMode === 'fixed') {
      const parsedPoints = Number(pointsStr);
      if (!Number.isInteger(parsedPoints) || parsedPoints <= 0) {
        setFormError('Please enter a whole number of points greater than 0.');
        return;
      }
      onAddTask(trimmed, parsedPoints, 'fixed');
    } else {
      onAddTask(trimmed, 0, 'variable');
    }

    setTaskName('');
    setPointsMode('fixed');
    setPointsStr('20');
    setFormError('');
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

    if (editPointsMode === 'fixed') {
      const parsedPoints = Number(editPointsStr);
      if (!Number.isInteger(parsedPoints) || parsedPoints <= 0) {
        setEditError('Points must be a whole number greater than 0.');
        return;
      }
      onEditTask(taskId, trimmed, parsedPoints, 'fixed');
    } else {
      onEditTask(taskId, trimmed, 0, 'variable');
    }

    setEditingTaskId(null);
    setEditError('');
  };

  const getCompletionCount = (taskId: string): number => {
    return Object.values(data.completions).filter((list) =>
      list.includes(taskId)
    ).length;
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
        <section className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-4 sm:p-6">
          <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
            {formatBi(LABELS.tasksSection.addTask, showHindi)}
          </h2>
          <form onSubmit={handleAddSubmit} className="mt-4 space-y-4">
            {/* Points Type Selector */}
            <div>
              <span className="block text-sm font-medium text-[#8A97B2]">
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
                  className={`min-h-[40px] rounded-[8px] border px-3.5 py-2 text-sm font-medium whitespace-nowrap ${
                    pointsMode === 'fixed'
                      ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                      : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2] hover:border-[#8A97B2] hover:text-[#F2F5FA]'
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
                  className={`min-h-[40px] rounded-[8px] border px-3.5 py-2 text-sm font-medium whitespace-nowrap ${
                    pointsMode === 'variable'
                      ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                      : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2] hover:border-[#8A97B2] hover:text-[#F2F5FA]'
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
                  className="block text-sm font-medium text-[#8A97B2]"
                >
                  {formatBi(LABELS.tasksSection.taskName, showHindi)}
                </label>
                <input
                  id="new-task-name"
                  type="text"
                  value={taskName}
                  onChange={(e) => {
                    setTaskName(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={LABELS.tasksSection.taskPlaceholder.en}
                  className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none"
                />
              </div>

              {pointsMode === 'fixed' && (
                <div>
                  <label
                    htmlFor="new-task-points"
                    className="block text-sm font-medium text-[#8A97B2]"
                  >
                    {formatBi(LABELS.tasksSection.pointsValue, showHindi)}
                  </label>
                  <input
                    id="new-task-points"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={pointsStr}
                    onChange={(e) => {
                      setPointsStr(e.target.value);
                      if (formError) setFormError('');
                    }}
                    className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 font-mono text-base text-[#F2F5FA] tabular-nums focus:border-[#C6F432] focus:outline-none"
                  />
                </div>
              )}
            </div>

            {pointsMode === 'variable' && (
              <p className="text-sm text-[#8A97B2]">
                Points are not fixed for this task. The mentor will enter the exact points each time it is marked completed for a member.
              </p>
            )}

            {formError && (
              <p className="text-sm text-[#F87171]" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:w-auto whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{LABELS.tasksSection.addTask.en}</span>
            </button>
          </form>
        </section>
      )}

      {/* Tasks Scoreboard Table */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-[#F2F5FA]">
              {formatBi(LABELS.tasksSection.allTasks, showHindi)}
            </h2>
            <p className="mt-1 font-mono text-sm text-[#8A97B2] tabular-nums">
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
              <span className="font-semibold text-[#C6F432]">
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
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A97B2]"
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
                className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#111C33] pl-9 pr-9 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none sm:min-h-[42px] sm:text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear task search"
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[6px] text-[#8A97B2] hover:bg-[#182744] hover:text-[#F2F5FA] focus-visible:outline-2 focus-visible:outline-[#C6F432]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>

        {data.tasks.length === 0 ? (
          <div className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-5 text-left sm:p-6">
            <p className="text-base text-[#8A97B2]">
              {formatBi(LABELS.tasksSection.noTasks, showHindi)}
            </p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-5 text-left sm:p-6">
            <p className="text-base text-[#8A97B2]">
              {formatBi(LABELS.tasksSection.noMatchingTasks, showHindi)}
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Clear Search</span>
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[8px] border border-[#1F2D4A] bg-[#111C33]">
            {/* Mobile Task Cards (no horizontal scroll) */}
            <ul className="divide-y divide-[#1F2D4A] sm:hidden">
              {filteredTasks.map((task) => {
                const isEditing = isAdmin && editingTaskId === task.id;
                const completedByCount = getCompletionCount(task.id);
                const variable = isVariableTask(task);
                const completionRatio =
                  data.members.length > 0
                    ? Math.round((completedByCount / data.members.length) * 100)
                    : 0;

                if (isEditing) {
                  return (
                    <li key={task.id} className="bg-[#15223D] p-4">
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditPointsMode('fixed');
                              if (editError) setEditError('');
                            }}
                            className={`min-h-[40px] rounded-[8px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                              editPointsMode === 'fixed'
                                ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                                : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2]'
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
                            className={`min-h-[40px] rounded-[8px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                              editPointsMode === 'variable'
                                ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                                : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2]'
                            }`}
                          >
                            {LABELS.tasksSection.variablePoints.en}
                          </button>
                        </div>

                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            if (editError) setEditError('');
                          }}
                          aria-label="Edit task name"
                          className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-base text-[#F2F5FA] focus:border-[#C6F432] focus:outline-none"
                        />

                        {editPointsMode === 'fixed' && (
                          <input
                            type="number"
                            min={1}
                            step={1}
                            inputMode="numeric"
                            value={editPointsStr}
                            onChange={(e) => {
                              setEditPointsStr(e.target.value);
                              if (editError) setEditError('');
                            }}
                            aria-label="Edit task points"
                            className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 font-mono text-base text-[#F2F5FA] tabular-nums focus:border-[#C6F432] focus:outline-none"
                          />
                        )}

                        {editError && (
                          <p className="text-sm text-[#F87171]" role="alert">
                            {editError}
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => saveEdit(task.id)}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426]"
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
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA]"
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
                  <li key={task.id} className="bg-[#111C33] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-[#F2F5FA]">
                          {task.name}
                        </p>
                        <p className="mt-1 text-xs text-[#8A97B2] tabular-nums">
                          Completed by {completedByCount}
                          {data.members.length > 0 ? ` / ${data.members.length}` : ''}{' '}
                          {completedByCount === 1 && data.members.length === 0
                            ? 'member'
                            : 'members'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {variable ? (
                          <span className="font-mono text-xs font-semibold text-[#F2F5FA]">
                            {LABELS.tasksSection.variableShort.en}
                          </span>
                        ) : (
                          <span className="font-mono text-base font-bold text-[#C6F432] tabular-nums whitespace-nowrap">
                            {task.points} {LABELS.actions.pts.en}
                          </span>
                        )}
                      </div>
                    </div>

                    {data.members.length > 0 && (
                      <div
                        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-[8px] bg-[#0B1426]"
                        aria-hidden="true"
                      >
                        <div
                          className="h-full bg-[#3A517D]"
                          style={{ width: `${completionRatio}%` }}
                        />
                      </div>
                    )}

                    {isAdmin && (
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => startEdit(task)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2]"
                        >
                          <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{LABELS.actions.edit.en}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteTask(task)}
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-sm font-medium text-[#8A97B2] hover:border-[#DC2626] hover:text-[#F87171]"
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
                  <tr className="border-b border-[#1F2D4A] bg-[#0E182B] text-xs font-semibold tracking-wider text-[#8A97B2]">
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
                <tbody className="divide-y divide-[#1F2D4A]">
                  {filteredTasks.map((task) => {
                    const isEditing = isAdmin && editingTaskId === task.id;
                    const completedByCount = getCompletionCount(task.id);
                    const variable = isVariableTask(task);

                    if (isEditing) {
                      return (
                        <tr key={task.id} className="bg-[#15223D]">
                          <td colSpan={isAdmin ? 3 : 2} className="px-5 py-4">
                            <div className="space-y-3">
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditPointsMode('fixed');
                                    if (editError) setEditError('');
                                  }}
                                  className={`min-h-[38px] rounded-[8px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                                    editPointsMode === 'fixed'
                                      ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                                      : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2] hover:text-[#F2F5FA]'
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
                                  className={`min-h-[38px] rounded-[8px] border px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                                    editPointsMode === 'variable'
                                      ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                                      : 'border-[#1F2D4A] bg-[#0B1426] text-[#8A97B2] hover:text-[#F2F5FA]'
                                  }`}
                                >
                                  {LABELS.tasksSection.variablePoints.en}
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => {
                                    setEditName(e.target.value);
                                    if (editError) setEditError('');
                                  }}
                                  aria-label="Edit task name"
                                  className={`min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-sm text-[#F2F5FA] focus:border-[#C6F432] focus:outline-none ${
                                    editPointsMode === 'fixed'
                                      ? 'sm:col-span-2'
                                      : 'sm:col-span-3'
                                  }`}
                                />
                                {editPointsMode === 'fixed' && (
                                  <input
                                    type="number"
                                    min={1}
                                    step={1}
                                    inputMode="numeric"
                                    value={editPointsStr}
                                    onChange={(e) => {
                                      setEditPointsStr(e.target.value);
                                      if (editError) setEditError('');
                                    }}
                                    aria-label="Edit task points"
                                    className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 font-mono text-sm text-[#F2F5FA] tabular-nums focus:border-[#C6F432] focus:outline-none"
                                  />
                                )}
                              </div>
                              {editError && (
                                <p className="text-sm text-[#F87171]" role="alert">
                                  {editError}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => saveEdit(task.id)}
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] whitespace-nowrap"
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
                                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] whitespace-nowrap"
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
                      <tr key={task.id} className="bg-[#111C33] hover:bg-[#15223D]">
                        <td className="px-5 py-4">
                          <div className="text-base font-semibold text-[#F2F5FA]">
                            {task.name}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#8A97B2] tabular-nums">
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
                                className="inline-block h-1.5 w-24 overflow-hidden rounded-[8px] bg-[#0B1426]"
                                aria-hidden="true"
                              >
                                <span
                                  className="block h-full bg-[#3A517D]"
                                  style={{ width: `${completionRatio}%` }}
                                />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right whitespace-nowrap">
                          {variable ? (
                            <span className="font-mono text-sm font-semibold text-[#F2F5FA]">
                              {formatBi(LABELS.tasksSection.variableShort, showHindi)}
                            </span>
                          ) : (
                            <span className="font-mono text-base font-bold text-[#C6F432] tabular-nums">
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
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap"
                              >
                                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{LABELS.actions.edit.en}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteTask(task)}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-medium text-[#8A97B2] hover:border-[#DC2626] hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap"
                              >
                                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{LABELS.actions.delete.en}</span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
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
