import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Award,
  CheckSquare,
  KeyRound,
  Languages,
  ListChecks,
  LogOut,
  RotateCcw,
  Shield,
  Trophy,
  Users,
} from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { ConfirmModal } from './components/ConfirmModal';
import { LeagueSummaryStrip } from './components/LeagueSummaryStrip';
import { MarkCompletionView } from './components/MarkCompletionView';
import { MemberLeaderboardView } from './components/MemberLeaderboardView';
import { TasksView } from './components/TasksView';
import { TeamLeaderboardView } from './components/TeamLeaderboardView';
import { TeamsMembersView } from './components/TeamsMembersView';
import {
  addMemberInDb,
  addTaskInDb,
  addTeamInDb,
  auth,
  checkIsUserAdmin,
  deleteMemberInDb,
  deleteTaskInDb,
  deleteTeamInDb,
  editMemberInDb,
  editTaskInDb,
  linkAdminCodeWithGoogle,
  loadSampleDataInDb,
  markCompletedInDb,
  refreshAdminVerification,
  resendAdminVerificationEmail,
  resetAllInDb,
  setupAdminCodeFirstTime,
  signInAdminWithCode,
  signOutAdmin,
  subscribeToTrackerData,
  undoCompletedInDb,
  updateAdminCode,
  updateTeamMentorInDb,
} from './firebase';
import { LABELS, formatBi } from './labels';
import {
  computeMemberLeaderboard,
  computeTeamLeaderboard,
  getEmptyData,
  loadHindiPreference,
  saveHindiPreference,
} from './storage';
import { TabId, TaskPointsMode, TrackerData } from './types';

const MOBILE_TAB_META: Record<
  TabId,
  { shortLabel: string; icon: typeof Award }
> = {
  'member-leaderboard': { shortLabel: 'Members', icon: Award },
  'team-leaderboard': { shortLabel: 'Teams', icon: Trophy },
  tasks: { shortLabel: 'Tasks', icon: ListChecks },
  completion: { shortLabel: 'Mark', icon: CheckSquare },
  teams: { shortLabel: 'Roster', icon: Users },
};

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

function formatActionError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('Quota exceeded')) {
    return 'Daily Firestore free-tier quota exceeded. Quota resets at midnight Pacific.';
  }
  if (raw.includes('permission') || raw.includes('PERMISSION_DENIED')) {
    return 'Permission denied. Please make sure you are signed in with your verified mentor admin account.';
  }
  return 'Could not save changes to the cloud database. Please try again.';
}

export default function App() {
  const [data, setData] = useState<TrackerData>(() => getEmptyData());
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('member-leaderboard');
  const [showHindi, setShowHindi] = useState<boolean>(() => loadHindiPreference());
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [actionError, setActionError] = useState('');

  const visibleTabs = isAdmin ? ADMIN_TABS : USER_TABS;

  useEffect(() => {
    saveHindiPreference(showHindi);
  }, [showHindi]);

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(''), 3000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  // Subscribe to Firebase Auth state (persists admin login across refreshes)
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setAuthUser(user);
      if (!user) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }
      try {
        const adminStatus = await checkIsUserAdmin(user);
        if (!active) return;
        setIsAdmin(adminStatus);
        if (adminStatus) {
          setAuthModalOpen(false);
        }
      } catch {
        if (!active) return;
        setIsAdmin(false);
      } finally {
        if (active) {
          setAuthReady(true);
        }
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Live Firestore real-time subscription (public scoreboard readable on all devices)
  useEffect(() => {
    if (!authReady) return;
    const unsubscribe = subscribeToTrackerData(
      (nextData) => {
        setData(nextData);
        setIsLoadingData(false);
        setActionError('');
      },
      (err) => {
        setIsLoadingData(false);
        setActionError(formatActionError(err));
      }
    );
    return unsubscribe;
  }, [authReady]);

  const memberLeaderboard = useMemo(() => computeMemberLeaderboard(data), [data]);
  const teamLeaderboard = useMemo(() => computeTeamLeaderboard(data), [data]);

  const handleNavigateTab = (tab: TabId) => {
    if (!isAdmin && tab === 'completion') {
      setActiveTab('member-leaderboard');
      return;
    }
    setActiveTab(tab);
  };

  const handleSignInWithCode = async (code: string) => {
    setActionError('');
    const user = await signInAdminWithCode(code);
    const adminStatus = await checkIsUserAdmin(user);
    setAuthUser(user);
    setIsAdmin(adminStatus);
    if (adminStatus) {
      setAuthModalOpen(false);
      setStatusNotice('Logged in to Admin Panel.');
    }
  };

  const handleSetupCodeFirstTime = async (code: string): Promise<boolean> => {
    setActionError('');
    const { user, needsVerification } = await setupAdminCodeFirstTime(code);
    setAuthUser(user);
    if (!needsVerification) {
      const adminStatus = await checkIsUserAdmin(user);
      setIsAdmin(adminStatus);
      if (adminStatus) {
        setAuthModalOpen(false);
        setStatusNotice('Admin Access Code saved and logged in.');
      }
    }
    return needsVerification;
  };

  const handleLinkCodeWithGoogle = async (code: string) => {
    setActionError('');
    const user = await linkAdminCodeWithGoogle(code);
    const adminStatus = await checkIsUserAdmin(user);
    setAuthUser(user);
    setIsAdmin(adminStatus);
    if (adminStatus) {
      setAuthModalOpen(false);
      setStatusNotice('Admin Access Code linked and logged in.');
    }
  };

  const handleUpdateCode = async (newCode: string) => {
    setActionError('');
    await updateAdminCode(newCode);
    setStatusNotice('Admin Access Code updated.');
  };

  const handleResendVerification = async () => {
    await resendAdminVerificationEmail();
  };

  const handleCheckVerification = async (): Promise<boolean> => {
    const refreshed = await refreshAdminVerification();
    setAuthUser(refreshed);
    const adminStatus = await checkIsUserAdmin(refreshed);
    setIsAdmin(adminStatus);
    if (adminStatus) {
      setAuthModalOpen(false);
      setStatusNotice('Email verified. Logged in to Admin Panel.');
      return true;
    }
    return false;
  };

  const handleAdminLogout = async () => {
    setActionError('');
    try {
      await signOutAdmin();
      setIsAdmin(false);
      setAuthUser(null);
      setResetModalOpen(false);
      if (activeTab === 'completion') {
        setActiveTab('member-leaderboard');
      }
      setStatusNotice('Logged out to User Panel.');
    } catch (error) {
      setActionError(formatActionError(error));
    }
  };

  const runAdminMutation = async (fn: () => Promise<void>) => {
    if (!isAdmin) return;
    setActionError('');
    try {
      await fn();
    } catch (error) {
      setActionError(formatActionError(error));
    }
  };

  // Teams handlers (Admin only -> Firestore)
  const handleAddTeam = (name: string, mentorName?: string) => {
    void runAdminMutation(() => addTeamInDb(name, mentorName));
  };

  const handleUpdateTeamMentor = (
    teamId: string,
    mentorName: string,
    mentorNote: string
  ) => {
    void runAdminMutation(() =>
      updateTeamMentorInDb(teamId, mentorName, mentorNote)
    );
  };

  const handleDeleteTeam = (teamId: string) => {
    void runAdminMutation(() => deleteTeamInDb(teamId, data));
  };

  // Members handlers (Admin only -> Firestore)
  const handleAddMember = (name: string, teamId: string) => {
    void runAdminMutation(() => addMemberInDb(name, teamId));
  };

  const handleEditMember = (memberId: string, name: string, teamId: string) => {
    void runAdminMutation(() => editMemberInDb(memberId, name, teamId));
  };

  const handleDeleteMember = (memberId: string) => {
    void runAdminMutation(() => deleteMemberInDb(memberId, data));
  };

  // Tasks handlers (Admin only -> Firestore)
  const handleAddTask = (
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => {
    void runAdminMutation(() => addTaskInDb(name, points, pointsMode));
  };

  const handleEditTask = (
    taskId: string,
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) => {
    void runAdminMutation(() => editTaskInDb(taskId, name, points, pointsMode));
  };

  const handleDeleteTask = (taskId: string) => {
    void runAdminMutation(() => deleteTaskInDb(taskId, data));
  };

  // Completion handlers (Admin only -> Firestore, strictly once per member per task)
  const handleMarkCompleted = (
    memberId: string,
    taskId: string,
    customPoints?: number
  ) => {
    if ((data.completions[memberId] ?? []).includes(taskId)) return;
    void runAdminMutation(() =>
      markCompletedInDb(memberId, taskId, customPoints)
    );
  };

  const handleUndoCompleted = (memberId: string, taskId: string) => {
    void runAdminMutation(() => undoCompletedInDb(memberId, taskId));
  };

  const handleResetAll = () => {
    setResetModalOpen(false);
    void runAdminMutation(async () => {
      await resetAllInDb(data);
      setStatusNotice('All cloud data cleared.');
    });
  };

  const handleLoadSample = () => {
    void runAdminMutation(async () => {
      await loadSampleDataInDb();
      setStatusNotice('Sample mentor data loaded.');
    });
  };

  const currentTab: TabId =
    !isAdmin && activeTab === 'completion' ? 'member-leaderboard' : activeTab;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B1426] text-[#F2F5FA]">
      {/* Top Bar: Sticky compact mobile header & 3-zone desktop broadcast header */}
      <header className="sticky top-0 z-30 border-b border-[#1F2D4A] bg-[#111C33]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
          {/* Zone 1: Brand Title */}
          <h1 className="truncate font-[var(--font-display)] text-xl font-bold tracking-wide text-[#F2F5FA] sm:text-2xl">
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-xs font-semibold text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:px-3.5 sm:text-sm whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4 shrink-0 text-[#C6F432]" aria-hidden="true" />
              <span className="hidden sm:inline">Admin · </span>
              <span>{LABELS.panel.logout.en}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#C6F432] px-3 py-2 text-xs font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:px-4 sm:text-sm whitespace-nowrap shrink-0"
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{LABELS.panel.adminPanel.en}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 text-left sm:px-6 sm:py-8">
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
                ? authUser?.email || 'Edit teams, tasks, and mark completions'
                : showHindi
                  ? LABELS.panel.userDesc.hi
                  : 'Live standings, tasks, and team rosters (read-only)'}
            </span>
            {statusNotice && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#C6F432]">{statusNotice}</span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#111C33] px-3.5 py-2 text-sm font-medium text-[#8A97B2] hover:border-[#8A97B2] hover:text-[#F2F5FA] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432]"
              >
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formatBi(LABELS.panel.changePassword, showHindi)}</span>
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

        {actionError && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#DC2626] bg-[#111C33] px-4 py-3 text-sm text-[#F87171]"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError('')}
              className="text-xs font-semibold text-[#F2F5FA] hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <LeagueSummaryStrip
          data={data}
          memberLeaderboard={memberLeaderboard}
          teamLeaderboard={teamLeaderboard}
          showHindi={showHindi}
          isAdmin={isAdmin}
          onNavigateTab={handleNavigateTab}
        />

        {isLoadingData ? (
          <div className="space-y-4">
            <div className="h-14 w-full rounded-[8px] border border-[#1F2D4A] bg-[#111C33]" />
            <div className="h-14 w-full rounded-[8px] border border-[#1F2D4A] bg-[#111C33]" />
            <div className="h-14 w-full rounded-[8px] border border-[#1F2D4A] bg-[#111C33]" />
          </div>
        ) : (
          <>
            {currentTab === 'teams' && (
              <TeamsMembersView
                data={data}
                showHindi={showHindi}
                isAdmin={isAdmin}
                onAddTeam={handleAddTeam}
                onUpdateTeamMentor={handleUpdateTeamMentor}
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
          </>
        )}
      </main>

      {/* Scoreboard Footer (with bottom spacing on mobile for fixed nav bar) */}
      <footer className="border-t border-[#1F2D4A] bg-[#111C33] pb-20 lg:pb-0">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-[#8A97B2]">
            {formatBi(LABELS.footer.savedLocally, showHindi)}
          </p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#DC2626] hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:w-auto whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatBi(LABELS.actions.resetAll, showHindi)}</span>
            </button>
          )}
        </div>
      </footer>

      {/* Mobile / Tablet Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#1F2D4A] bg-[#111C33] pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div
          className={`mx-auto grid max-w-2xl ${
            visibleTabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {visibleTabs.map((tab) => {
            const isActive = currentTab === tab.id;
            const meta = MOBILE_TAB_META[tab.id];
            const Icon = meta.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleNavigateTab(tab.id)}
                className={`flex min-h-[58px] flex-col items-center justify-center gap-1 border-t-2 px-1 py-2 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C6F432] ${
                  isActive
                    ? 'border-[#C6F432] bg-[#15223D] text-[#C6F432]'
                    : 'border-transparent text-[#8A97B2] hover:text-[#F2F5FA]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ConfirmModal
        open={isAdmin && resetModalOpen}
        title={formatBi(LABELS.actions.resetAll, showHindi)}
        description={
          showHindi
            ? 'This will permanently clear all teams, members, tasks, and completed points from the shared cloud database for all devices. (यह सभी डिवाइस के लिए क्लाउड डेटाबेस से सभी टीमें, सदस्य, कार्य और अंक हटा देगा।)'
            : 'This will permanently clear all teams, members, tasks, and completed points from the shared cloud database for everyone. This action cannot be undone.'
        }
        confirmLabel={LABELS.actions.confirmReset.en}
        cancelLabel={LABELS.actions.cancel.en}
        onConfirm={handleResetAll}
        onCancel={() => setResetModalOpen(false)}
      />

      <AdminAuthModal
        open={authModalOpen}
        authUser={authUser}
        isAdmin={isAdmin}
        showHindi={showHindi}
        onSignInWithCode={handleSignInWithCode}
        onSetupCodeFirstTime={handleSetupCodeFirstTime}
        onLinkCodeWithGoogle={handleLinkCodeWithGoogle}
        onUpdateCode={handleUpdateCode}
        onResendVerification={handleResendVerification}
        onCheckVerification={handleCheckVerification}
        onSignOut={handleAdminLogout}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
