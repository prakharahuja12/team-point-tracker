import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Languages, LogOut, RotateCcw, Shield } from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { ConfirmModal } from './components/ConfirmModal';
import { LeagueSummaryStrip } from './components/LeagueSummaryStrip';
import { MarkCompletionView } from './components/MarkCompletionView';
import { MemberLeaderboardView } from './components/MemberLeaderboardView';
import { TasksView } from './components/TasksView';
import { TeamLeaderboardView } from './components/TeamLeaderboardView';
import { TeamsMembersView } from './components/TeamsMembersView';
import { LABELS, formatBi } from './labels';
import {
  completionKey,
  computeMemberLeaderboard,
  computeTeamLeaderboard,
  createId,
  getEmptyData,
  getSampleData,
  loadAdminLoggedIn,
  loadAdminPassword,
  loadHindiPreference,
  loadTrackerData,
  saveAdminLoggedIn,
  saveAdminPassword,
  saveHindiPreference,
  saveTrackerData,
} from './storage';
import { TabId, TaskPointsMode, TrackerData } from './types';

const ADMIN_TABS: { id: TabId; label: { en: string; hi: string } }[] = [
  { id: 'teams', label: LABELS.tabs.teams },
  { id: 'tasks', label: LABELS.tabs.tasks },
  { id: 'completion', label: LABELS.tabs.completion },
  { id: 'member-leaderboard', label: LABELS.tabs.memberLeaderboard },
  { id: 'team-leaderboard', label: LABELS.tabs.teamLeaderboard },
];

const USER_TABS: { id: TabId; label: { en: string; hi: string } }[] = [
  { id: 'member-leaderboard', label: LABELS.tabs.memberLeaderboard },
  { id: 'team-leaderboard', label: LABELS.tabs.teamLeaderboard },
  { id: 'tasks', label: LABELS.tabs.tasks },
  { id: 'teams', label: LABELS.tabs.teams },
];

export default function App() {
  const [data, setData] = useState<TrackerData>(() => loadTrackerData());
  const [isAdmin, setIsAdmin] = useState<boolean>(() => loadAdminLoggedIn());
  const [adminPassword, setAdminPassword] = useState<string>(() =>
    loadAdminPassword()
  );
  const [activeTab, setActiveTab] = useState<TabId>(() =>
    loadAdminLoggedIn() ? 'teams' : 'member-leaderboard'
  );
  const [showHindi, setShowHindi] = useState<boolean>(() => loadHindiPreference());
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'change' | null>(
    null
  );
  const [statusNotice, setStatusNotice] = useState('');

  const visibleTabs = isAdmin ? ADMIN_TABS : USER_TABS;

  useEffect(() => {
    saveTrackerData(data);
  }, [data]);

  useEffect(() => {
    saveHindiPreference(showHindi);
  }, [showHindi]);

  useEffect(() => {
    saveAdminLoggedIn(isAdmin);
  }, [isAdmin]);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(''), 2500);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  const memberLeaderboard = useMemo(() => computeMemberLeaderboard(data), [data]);
  const teamLeaderboard = useMemo(() => computeTeamLeaderboard(data), [data]);

  const handleNavigateTab = (tab: TabId) => {
    if (!isAdmin && tab === 'completion') {
      setActiveTab('member-leaderboard');
      return;
    }
    setActiveTab(tab);
  };

  const handleAdminLoginSuccess = () => {
    setIsAdmin(true);
    setAuthModalMode(null);
    setStatusNotice('Logged in to Admin Panel.');
  };

  const handleAdminLogout = () => {
    setIsAdmin(false);
    setResetModalOpen(false);
    if (activeTab === 'completion') {
      setActiveTab('member-leaderboard');
    }
  };

  const handleChangePassword = (newPassword: string) => {
    setAdminPassword(newPassword);
    saveAdminPassword(newPassword);
    setAuthModalMode(null);
    setStatusNotice('Admin password updated.');
  };

  // Teams handlers (Admin only)
  const handleAddTeam = (name: string) => {
    if (!isAdmin) return;
    setData((prev) => ({
      ...prev,
      teams: [...prev.teams, { id: createId('team'), name }],
    }));
  };

  const handleDeleteTeam = (teamId: string) => {
    if (!isAdmin) return;
    setData((prev) => {
      const removedMemberIds = new Set(
        prev.members.filter((m) => m.teamId === teamId).map((m) => m.id)
      );
      const nextCompletions = { ...prev.completions };
      for (const mId of removedMemberIds) {
        delete nextCompletions[mId];
      }
      const nextAwardedPoints = { ...(prev.awardedPoints ?? {}) };
      for (const key of Object.keys(nextAwardedPoints)) {
        const [mId] = key.split(':');
        if (removedMemberIds.has(mId)) {
          delete nextAwardedPoints[key];
        }
      }
      return {
        ...prev,
        teams: prev.teams.filter((t) => t.id !== teamId),
        members: prev.members.filter((m) => m.teamId !== teamId),
        completions: nextCompletions,
        awardedPoints: nextAwardedPoints,
      };
    });
  };

  // Members handlers (Admin only)
  const handleAddMember = (name: string, teamId: string) => {
    if (!isAdmin) return;
    setData((prev) => ({
      ...prev,
      members: [...prev.members, { id: createId('mem'), name, teamId }],
    }));
  };

  const handleEditMember = (memberId: string, name: string, teamId: string) => {
    if (!isAdmin) return;
    setData((prev) => ({
      ...prev,
      members: prev.members.map((m) =>
        m.id === memberId ? { ...m, name, teamId } : m
      ),
    }));
  };

  const handleDeleteMember = (memberId: string) => {
    if (!isAdmin) return;
    setData((prev) => {
      const nextCompletions = { ...prev.completions };
      delete nextCompletions[memberId];
      const nextAwardedPoints = { ...(prev.awardedPoints ?? {}) };
      for (const key of Object.keys(nextAwardedPoints)) {
        if (key.startsWith(`${memberId}:`)) {
          delete nextAwardedPoints[key];
        }
      }
      return {
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
        completions: nextCompletions,
        awardedPoints: nextAwardedPoints,
      };
    });
  };

  // Tasks handlers (Admin only)
  const handleAddTask = (
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => {
    if (!isAdmin) return;
    setData((prev) => ({
      ...prev,
      tasks: [...prev.tasks, { id: createId('task'), name, points, pointsMode }],
    }));
  };

  const handleEditTask = (
    taskId: string,
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => {
    if (!isAdmin) return;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, name, points, pointsMode } : t
      ),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    if (!isAdmin) return;
    setData((prev) => {
      const nextCompletions: TrackerData['completions'] = {};
      for (const [memberId, taskIds] of Object.entries(prev.completions)) {
        const filtered = taskIds.filter((id) => id !== taskId);
        if (filtered.length > 0) {
          nextCompletions[memberId] = filtered;
        }
      }
      const nextAwardedPoints = { ...(prev.awardedPoints ?? {}) };
      for (const key of Object.keys(nextAwardedPoints)) {
        if (key.endsWith(`:${taskId}`)) {
          delete nextAwardedPoints[key];
        }
      }
      return {
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        completions: nextCompletions,
        awardedPoints: nextAwardedPoints,
      };
    });
  };

  // Completion handlers (Admin only, strictly once per member per task)
  const handleMarkCompleted = (
    memberId: string,
    taskId: string,
    customPoints?: number
  ) => {
    if (!isAdmin) return;
    setData((prev) => {
      const existing = prev.completions[memberId] ?? [];
      if (existing.includes(taskId)) {
        return prev;
      }
      const nextAwardedPoints = { ...(prev.awardedPoints ?? {}) };
      if (typeof customPoints === 'number' && customPoints > 0) {
        nextAwardedPoints[completionKey(memberId, taskId)] = customPoints;
      }
      return {
        ...prev,
        completions: {
          ...prev.completions,
          [memberId]: [...existing, taskId],
        },
        awardedPoints: nextAwardedPoints,
      };
    });
  };

  const handleUndoCompleted = (memberId: string, taskId: string) => {
    if (!isAdmin) return;
    setData((prev) => {
      const existing = prev.completions[memberId] ?? [];
      if (!existing.includes(taskId)) {
        return prev;
      }
      const remaining = existing.filter((id) => id !== taskId);
      const nextCompletions = { ...prev.completions };
      if (remaining.length > 0) {
        nextCompletions[memberId] = remaining;
      } else {
        delete nextCompletions[memberId];
      }
      const nextAwardedPoints = { ...(prev.awardedPoints ?? {}) };
      delete nextAwardedPoints[completionKey(memberId, taskId)];
      return {
        ...prev,
        completions: nextCompletions,
        awardedPoints: nextAwardedPoints,
      };
    });
  };

  const handleResetAll = () => {
    if (!isAdmin) return;
    setData(getEmptyData());
    setResetModalOpen(false);
  };

  const handleLoadSample = () => {
    if (!isAdmin) return;
    setData(getSampleData());
  };

  const currentTab: TabId =
    !isAdmin && activeTab === 'completion' ? 'member-leaderboard' : activeTab;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1426] text-[#F2F5FA]">
      {/* Top Bar: 3-zone broadcast scoreboard header with Admin Panel in top right */}
      <header className="border-b border-[#1F2D4A] bg-[#111C33]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Brand Title */}
          <h1 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA] whitespace-nowrap shrink-0">
            {LABELS.appTitle.en}
          </h1>

          {/* Zone 2: Desktop Top Navigation Tabs */}
          <nav
            className="hidden lg:flex items-center gap-6"
            aria-label="Primary navigation"
          >
            {visibleTabs.map((tab) => {
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleNavigateTab(tab.id)}
                  className={`border-b-2 py-2 text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] ${
                    isActive
                      ? 'border-[#C6F432] text-[#C6F432]'
                      : 'border-transparent text-[#8A97B2] hover:border-[#1F2D4A] hover:text-[#F2F5FA]'
                  }`}
                >
                  {tab.label.en}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Admin Panel Login / Logout Action in Top Right */}
          {isAdmin ? (
            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-semibold text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4 shrink-0 text-[#C6F432]" aria-hidden="true" />
              <span>Admin · {LABELS.panel.logout.en}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalMode('login')}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{LABELS.panel.adminPanel.en}</span>
            </button>
          )}
        </div>

        {/* Mobile / Tablet Navigation Tabs */}
        <nav
          className="border-t border-[#1F2D4A] bg-[#111C33] lg:hidden"
          aria-label="Mobile navigation"
        >
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
            {visibleTabs.map((tab) => {
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleNavigateTab(tab.id)}
                  className={`min-h-[44px] border-b-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#C6F432] text-[#C6F432]'
                      : 'border-transparent text-[#8A97B2] hover:text-[#F2F5FA]'
                  }`}
                >
                  {tab.label.en}
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 text-left sm:px-6">
        {/* Workspace Utility Row */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#8A97B2]">
            <span
              className={`font-semibold ${
                isAdmin ? 'text-[#C6F432]' : 'text-[#F2F5FA]'
              }`}
            >
              {isAdmin
                ? formatBi(LABELS.panel.adminLoggedIn, showHindi)
                : formatBi(LABELS.panel.userPanel, showHindi)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isAdmin
                ? showHindi
                  ? LABELS.panel.adminDesc.hi
                  : 'Edit teams, tasks, and mark completions'
                : showHindi
                  ? LABELS.panel.userDesc.hi
                  : 'Read-only standings, tasks, and team rosters'}
            </span>
            {statusNotice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#C6F432]">{statusNotice}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAuthModalMode('change')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#111C33] px-3.5 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
              >
                <KeyRound className="h-4 w-4 shrink-0 text-[#8A97B2]" aria-hidden="true" />
                <span>{LABELS.panel.changePassword.en}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowHindi((prev) => !prev)}
              aria-pressed={showHindi}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border px-3.5 py-2 text-sm font-medium whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] ${
                showHindi
                  ? 'border-[#8A97B2] bg-[#182744] text-[#F2F5FA]'
                  : 'border-[#1F2D4A] bg-[#111C33] text-[#8A97B2] hover:border-[#8A97B2] hover:text-[#F2F5FA]'
              }`}
            >
              <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{showHindi ? 'हिंदी: On' : 'हिंदी Labels'}</span>
            </button>
          </div>
        </div>

        <LeagueSummaryStrip
          data={data}
          memberLeaderboard={memberLeaderboard}
          teamLeaderboard={teamLeaderboard}
          showHindi={showHindi}
          isAdmin={isAdmin}
          onNavigateTab={handleNavigateTab}
        />

        {currentTab === 'teams' && (
          <TeamsMembersView
            data={data}
            showHindi={showHindi}
            isAdmin={isAdmin}
            onAddTeam={handleAddTeam}
            onDeleteTeam={handleDeleteTeam}
            onAddMember={handleAddMember}
            onEditMember={handleEditMember}
            onDeleteMember={handleDeleteMember}
            onLoadSample={handleLoadSample}
          />
        )}

        {currentTab === 'tasks' && (
          <TasksView
            data={data}
            showHindi={showHindi}
            isAdmin={isAdmin}
            onAddTask={handleAddTask}
            onEditTask={handleEditTask}
            onDeleteTask={handleDeleteTask}
          />
        )}

        {isAdmin && currentTab === 'completion' && (
          <MarkCompletionView
            data={data}
            showHindi={showHindi}
            onMarkCompleted={handleMarkCompleted}
            onUndoCompleted={handleUndoCompleted}
            onNavigateTab={handleNavigateTab}
          />
        )}

        {currentTab === 'member-leaderboard' && (
          <MemberLeaderboardView
            rows={memberLeaderboard}
            showHindi={showHindi}
            isAdmin={isAdmin}
            onNavigateTab={handleNavigateTab}
          />
        )}

        {currentTab === 'team-leaderboard' && (
          <TeamLeaderboardView
            rows={teamLeaderboard}
            showHindi={showHindi}
            isAdmin={isAdmin}
            onNavigateTab={handleNavigateTab}
          />
        )}
      </main>

      {/* Scoreboard Footer */}
      <footer className="border-t border-[#1F2D4A] bg-[#111C33]">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-[#8A97B2]">
            {formatBi(LABELS.footer.savedLocally, showHindi)}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#DC2626] hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatBi(LABELS.actions.resetAll, showHindi)}</span>
            </button>
          )}
        </div>
      </footer>

      <ConfirmModal
        open={isAdmin && resetModalOpen}
        title={formatBi(LABELS.actions.resetAll, showHindi)}
        description={
          showHindi
            ? 'This will permanently clear all teams, members, tasks, and completed points stored in this browser. (यह इस ब्राउज़र में सहेजी गई सभी टीमें, सदस्य, कार्य और अंक हटा देगा।)'
            : 'This will permanently clear all teams, members, tasks, and completed points stored in this browser. This action cannot be undone.'
        }
        confirmLabel={LABELS.actions.confirmReset.en}
        cancelLabel={LABELS.actions.cancel.en}
        onConfirm={handleResetAll}
        onCancel={() => setResetModalOpen(false)}
      />

      <AdminAuthModal
        open={authModalMode !== null}
        mode={authModalMode ?? 'login'}
        currentPassword={adminPassword}
        showHindi={showHindi}
        onLoginSuccess={handleAdminLoginSuccess}
        onChangePassword={handleChangePassword}
        onClose={() => setAuthModalMode(null)}
      />
    </div>
  );
}
