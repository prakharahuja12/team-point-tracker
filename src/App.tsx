import { MouseEvent, PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Award,
  CheckSquare,
  KeyRound,
  ListChecks,
  LogOut,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  Trophy,
  Users,
  WifiOff,
} from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { ConfirmModal } from './components/ConfirmModal';
import { LeagueSummaryStrip } from './components/LeagueSummaryStrip';
import { MarkCompletionView } from './components/MarkCompletionView';
import { MemberLeaderboardView } from './components/MemberLeaderboardView';
import { PookieLogo } from './components/PookieLogo';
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
  editTeamNameInDb,
  linkAdminCodeWithGoogle,
  loadSampleDataInDb,
  refreshAdminVerification,
  resendAdminVerificationEmail,
  resetAllInDb,
  sendAdminCodeResetEmail,
  setMentorTaskCompletionInDb,
  setTaskCompletionInDb,
  setupAdminCodeFirstTime,
  signInAdminWithCode,
  signOutAdmin,
  subscribeToTrackerData,
  updateAdminCode,
  updateTeamMentorInDb,
  updateTeamMentorPointsInDb,
} from './firebase';
import { LABELS, formatBi } from './labels';
import {
  completionKey,
  computeMemberLeaderboard,
  computeTeamLeaderboard,
  getCompletionCount,
  getEmptyData,
} from './storage';
import { TabId, TaskPointsMode, TrackerData } from './types';

interface PendingCountWrite {
  scope: 'member' | 'mentor';
  entityId: string;
  taskId: string;
  nextCount: number;
  nextAwardedPoints: number;
  timerId: number | null;
  seq: number;
}

function applyCompletionUpdateToData(
  prev: TrackerData,
  scope: 'member' | 'mentor',
  entityId: string,
  taskId: string,
  nextCount: number,
  nextAwardedPoints: number
): TrackerData {
  const key = completionKey(entityId, taskId);
  const srcCompletions =
    scope === 'mentor' ? prev.mentorCompletions ?? {} : prev.completions;
  const srcCounts =
    scope === 'mentor'
      ? prev.mentorCompletionCounts ?? {}
      : prev.completionCounts ?? {};
  const srcAwarded =
    scope === 'mentor'
      ? prev.mentorAwardedPoints ?? {}
      : prev.awardedPoints ?? {};

  const existingTaskIds = srcCompletions[entityId] ?? [];
  const nextCompletions = { ...srcCompletions };
  const nextCounts = { ...srcCounts };
  const nextAwarded = { ...srcAwarded };

  if (nextCount <= 0) {
    const filtered = existingTaskIds.filter((id) => id !== taskId);
    if (filtered.length > 0) {
      nextCompletions[entityId] = filtered;
    } else {
      delete nextCompletions[entityId];
    }
    delete nextCounts[key];
    delete nextAwarded[key];
  } else {
    const safeCount = Math.min(10000, Math.max(1, Math.trunc(nextCount)));
    const safeAwarded =
      typeof nextAwardedPoints === 'number' && nextAwardedPoints > 0
        ? Math.min(1000000, Math.trunc(nextAwardedPoints))
        : 0;
    if (!existingTaskIds.includes(taskId)) {
      nextCompletions[entityId] = [...existingTaskIds, taskId];
    }
    nextCounts[key] = safeCount;
    if (safeAwarded > 0) {
      nextAwarded[key] = safeAwarded;
    } else {
      delete nextAwarded[key];
    }
  }

  if (scope === 'mentor') {
    return {
      ...prev,
      mentorCompletions: nextCompletions,
      mentorCompletionCounts: nextCounts,
      mentorAwardedPoints: nextAwarded,
    };
  }

  return {
    ...prev,
    completions: nextCompletions,
    completionCounts: nextCounts,
    awardedPoints: nextAwarded,
  };
}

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

const TAB_PATHS: Record<TabId, string> = {
  'member-leaderboard': '/',
  'team-leaderboard': '/team-leaderboard',
  tasks: '/tasks',
  teams: '/teams',
  completion: '/completion',
};

function getTabFromPathname(pathname: string): TabId {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/teams':
      return 'teams';
    case '/tasks':
      return 'tasks';
    case '/completion':
      return 'completion';
    case '/team-leaderboard':
      return 'team-leaderboard';
    default:
      return 'member-leaderboard';
  }
}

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
  const [activeTab, setActiveTab] = useState<TabId>(() =>
    typeof window !== 'undefined'
      ? getTabFromPathname(window.location.pathname)
      : 'member-leaderboard'
  );
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('tpt_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const backdropLayerRef = useRef<HTMLDivElement | null>(null);
  const backdropGlowRef = useRef<HTMLDivElement | null>(null);
  const isThemeTransitioningRef = useRef(false);
  const themeTransitionIdRef = useRef(0);
  const themeFallbackTimerRef = useRef<number | null>(null);
  const hoverNavTimerRef = useRef<number | null>(null);
  const persistedDataRef = useRef<TrackerData>(getEmptyData());
  const pendingWritesRef = useRef<Record<string, PendingCountWrite>>({});
  const writeSeqRef = useRef(0);
  const showHindi = false;
  const visibleTabs = isAdmin ? ADMIN_TABS : USER_TABS;
  const currentTab: TabId =
    !isAdmin && activeTab === 'completion' ? 'member-leaderboard' : activeTab;
  const activeTabIndex = Math.max(
    0,
    visibleTabs.findIndex((t) => t.id === currentTab)
  );

  const applyPendingOverlay = (base: TrackerData): TrackerData => {
    const pendingEntries = Object.values(pendingWritesRef.current);
    if (pendingEntries.length === 0) return base;
    return pendingEntries.reduce(
      (acc, entry) =>
        applyCompletionUpdateToData(
          acc,
          entry.scope,
          entry.entityId,
          entry.taskId,
          entry.nextCount,
          entry.nextAwardedPoints
        ),
      base
    );
  };

  const clearAllPendingWrites = () => {
    for (const entry of Object.values(pendingWritesRef.current)) {
      if (entry.timerId !== null) {
        window.clearTimeout(entry.timerId);
      }
    }
    pendingWritesRef.current = {};
  };

  useEffect(() => {
    return () => {
      if (hoverNavTimerRef.current !== null) {
        window.clearTimeout(hoverNavTimerRef.current);
      }
      if (themeFallbackTimerRef.current !== null) {
        window.clearTimeout(themeFallbackTimerRef.current);
      }
      clearAllPendingWrites();
    };
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    if (prefersReducedMotion) return;

    let rafId: number | null = null;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let pointerTargetX = 50;
    let pointerTargetY = 30;
    let pointerCurrentX = 50;
    let pointerCurrentY = 30;

    const animate = () => {
      if (isThemeTransitioningRef.current) {
        rafId = null;
        return;
      }

      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;
      pointerCurrentX += (pointerTargetX - pointerCurrentX) * 0.09;
      pointerCurrentY += (pointerTargetY - pointerCurrentY) * 0.09;

      if (backdropLayerRef.current) {
        backdropLayerRef.current.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;
      }
      if (backdropGlowRef.current) {
        backdropGlowRef.current.style.transform = `translate3d(${((pointerCurrentX - 50) * 0.65).toFixed(2)}vw, ${((pointerCurrentY - 30) * 0.65).toFixed(2)}vh, 0)`;
      }

      if (
        Math.abs(targetX - currentX) > 0.05 ||
        Math.abs(targetY - currentY) > 0.05 ||
        Math.abs(pointerTargetX - pointerCurrentX) > 0.05 ||
        Math.abs(pointerTargetY - pointerCurrentY) > 0.05
      ) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    };

    const schedule = () => {
      if (isThemeTransitioningRef.current) return;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const handleMove = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const nx = e.clientX / vw - 0.5;
      const ny = e.clientY / vh - 0.5;
      targetX = -nx * 20;
      targetY = -ny * 16;
      pointerTargetX = (e.clientX / vw) * 100;
      pointerTargetY = (e.clientY / vh) * 100;
      schedule();
    };

    const handleLeave = () => {
      targetX = 0;
      targetY = 0;
      pointerTargetX = 50;
      pointerTargetY = 30;
      schedule();
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerleave', handleLeave);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerleave', handleLeave);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        theme === 'dark' ? '#070B12' : '#D9E0EA'
      );
    }

    try {
      localStorage.setItem('tpt_theme', theme);
    } catch {
      // Ignore storage write errors in restricted browsing modes
    }
  }, [theme]);

  const handleToggleTheme = (e: MouseEvent<HTMLButtonElement>) => {
    const nextTheme: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setTheme(nextTheme);
      return;
    }

    const doc = document as Document & {
      startViewTransition?: (callback: () => void) => {
        ready: Promise<void>;
        finished: Promise<void>;
      };
    };

    if (typeof doc.startViewTransition === 'function') {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const transitionId = ++themeTransitionIdRef.current;
      isThemeTransitioningRef.current = true;
      root.classList.add('theme-instant-flip');

      const transition = doc.startViewTransition(() => {
        root.classList.toggle('dark', nextTheme === 'dark');
        flushSync(() => {
          setTheme(nextTheme);
        });
      });

      transition.ready
        .then(() => {
          if (transitionId !== themeTransitionIdRef.current) return;
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 400,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Ignore aborted view transitions on rapid clicks
        });

      transition.finished
        .catch(() => {
          // Ignore aborted view transitions on rapid clicks
        })
        .finally(() => {
          if (transitionId === themeTransitionIdRef.current) {
            root.classList.remove('theme-instant-flip');
            isThemeTransitioningRef.current = false;
          }
        });
      return;
    }

    // Lightweight fallback transition for browsers without View Transitions API
    root.classList.add('theme-transitioning');
    setTheme(nextTheme);
    if (themeFallbackTimerRef.current !== null) {
      window.clearTimeout(themeFallbackTimerRef.current);
    }
    themeFallbackTimerRef.current = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
      themeFallbackTimerRef.current = null;
    }, 300);
  };

  useEffect(() => {
    if (!statusNotice) return;
    const timer = window.setTimeout(() => setStatusNotice(''), 3000);
    return () => window.clearTimeout(timer);
  }, [statusNotice]);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(getTabFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (authReady && !isAdmin && activeTab === 'completion') {
      setActiveTab('member-leaderboard');
      if (window.location.pathname !== '/') {
        window.history.replaceState({ tab: 'member-leaderboard' }, '', '/');
      }
    }
  }, [authReady, isAdmin, activeTab]);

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
        persistedDataRef.current = nextData;
        setData(applyPendingOverlay(nextData));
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

  const clearHoverNavTimer = () => {
    if (hoverNavTimerRef.current !== null) {
      window.clearTimeout(hoverNavTimerRef.current);
      hoverNavTimerRef.current = null;
    }
  };

  const syncTabUrl = (tab: TabId, mode: 'push' | 'replace') => {
    const nextPath = TAB_PATHS[tab];
    if (typeof window === 'undefined' || window.location.pathname === nextPath) {
      return;
    }
    if (mode === 'push') {
      window.history.pushState({ tab }, '', nextPath);
    } else {
      window.history.replaceState({ tab }, '', nextPath);
    }
  };

  const handleNavigateTab = (tab: TabId) => {
    clearHoverNavTimer();
    const resolvedTab: TabId =
      !isAdmin && tab === 'completion' ? 'member-leaderboard' : tab;
    setActiveTab(resolvedTab);
    syncTabUrl(resolvedTab, 'push');
  };

  const isEditingFormField = () => {
    const tag = document.activeElement?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  };

  const handleHoverNavigateTab = (
    tab: TabId,
    e: PointerEvent<HTMLButtonElement>
  ) => {
    if (e.pointerType === 'touch') return;
    if (isEditingFormField()) return;
    clearHoverNavTimer();
    if (tab === currentTab) return;
    hoverNavTimerRef.current = window.setTimeout(() => {
      hoverNavTimerRef.current = null;
      if (isEditingFormField()) return;
      if (!isAdmin && tab === 'completion') return;
      setActiveTab(tab);
      syncTabUrl(tab, 'replace');
    }, 180);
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

  const handleSendCodeReset = async () => {
    setActionError('');
    await sendAdminCodeResetEmail();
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
    clearAllPendingWrites();
    try {
      await signOutAdmin();
      setIsAdmin(false);
      setAuthUser(null);
      setResetModalOpen(false);
      if (activeTab === 'completion') {
        setActiveTab('member-leaderboard');
        syncTabUrl('member-leaderboard', 'replace');
      }
      setStatusNotice('Logged out to User Panel.');
    } catch (error) {
      setActionError(formatActionError(error));
    }
  };

  const runAdminMutation = async (
    fn: () => Promise<void>,
    successNotice?: string
  ): Promise<void> => {
    if (!isAdmin) return;
    setActionError('');
    try {
      await fn();
      if (successNotice) {
        setStatusNotice(successNotice);
      }
    } catch (error) {
      setActionError(formatActionError(error));
    }
  };

  // Teams handlers (Admin only -> Firestore)
  const handleAddTeam = (name: string, mentorName?: string) =>
    runAdminMutation(() => addTeamInDb(name, mentorName), 'Team added.');

  const handleEditTeamName = (teamId: string, name: string) =>
    runAdminMutation(() => editTeamNameInDb(teamId, name), 'Team name updated.');

  const handleUpdateTeamMentor = (
    teamId: string,
    mentorName: string,
    mentorNote: string
  ) =>
    runAdminMutation(
      () => updateTeamMentorInDb(teamId, mentorName, mentorNote),
      'Mentor details updated.'
    );

  const handleUpdateTeamMentorPoints = (teamId: string, mentorPoints: number) =>
    runAdminMutation(
      () => updateTeamMentorPointsInDb(teamId, mentorPoints),
      'Mentor points updated.'
    );

  const handleDeleteTeam = (teamId: string) =>
    runAdminMutation(() => deleteTeamInDb(teamId, data), 'Team deleted.');

  // Members handlers (Admin only -> Firestore)
  const handleAddMember = (name: string, teamId: string) =>
    runAdminMutation(() => addMemberInDb(name, teamId), 'Member added.');

  const handleEditMember = (memberId: string, name: string, teamId: string) =>
    runAdminMutation(
      () => editMemberInDb(memberId, name, teamId),
      'Member updated.'
    );

  const handleDeleteMember = (memberId: string) =>
    runAdminMutation(() => deleteMemberInDb(memberId, data), 'Member deleted.');

  // Tasks handlers (Admin only -> Firestore)
  const handleAddTask = (
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) =>
    runAdminMutation(() => addTaskInDb(name, points, pointsMode), 'Task added.');

  const handleEditTask = (
    taskId: string,
    name: string,
    points: number,
    pointsMode: TaskPointsMode
  ) =>
    runAdminMutation(
      () => editTaskInDb(taskId, name, points, pointsMode),
      'Task updated.'
    );

  const handleDeleteTask = (taskId: string) =>
    runAdminMutation(() => deleteTaskInDb(taskId, data), 'Task deleted.');

  const flushPendingTaskCount = async (writeKey: string) => {
    const entry = pendingWritesRef.current[writeKey];
    if (!entry) return;
    if (entry.timerId !== null) {
      window.clearTimeout(entry.timerId);
      entry.timerId = null;
    }

    const { scope, entityId, taskId, nextCount, nextAwardedPoints, seq } = entry;
    const rawKey = completionKey(entityId, taskId);
    const persisted = persistedDataRef.current;
    const srcCompletions =
      scope === 'mentor'
        ? persisted.mentorCompletions ?? {}
        : persisted.completions;
    const srcCounts =
      scope === 'mentor'
        ? persisted.mentorCompletionCounts
        : persisted.completionCounts;
    const srcAwarded =
      scope === 'mentor'
        ? persisted.mentorAwardedPoints
        : persisted.awardedPoints;

    const persistedCount = getCompletionCount(
      entityId,
      taskId,
      srcCompletions,
      srcCounts
    );
    const persistedAwarded = srcAwarded?.[rawKey] ?? 0;
    const safeCount =
      nextCount <= 0 ? 0 : Math.min(10000, Math.max(1, Math.trunc(nextCount)));
    const safeAwarded =
      safeCount <= 0
        ? 0
        : nextAwardedPoints > 0
          ? Math.min(1000000, Math.trunc(nextAwardedPoints))
          : 0;

    if (persistedCount === safeCount && persistedAwarded === safeAwarded) {
      if (pendingWritesRef.current[writeKey]?.seq === seq) {
        delete pendingWritesRef.current[writeKey];
      }
      return;
    }

    const hasExistingDoc = (srcCompletions[entityId] ?? []).includes(taskId);
    setActionError('');
    try {
      if (scope === 'mentor') {
        await setMentorTaskCompletionInDb(
          entityId,
          taskId,
          safeCount,
          safeAwarded,
          hasExistingDoc
        );
      } else {
        await setTaskCompletionInDb(
          entityId,
          taskId,
          safeCount,
          safeAwarded,
          hasExistingDoc
        );
      }
      if (pendingWritesRef.current[writeKey]?.seq === seq) {
        delete pendingWritesRef.current[writeKey];
      }
    } catch (error) {
      if (pendingWritesRef.current[writeKey]?.seq === seq) {
        delete pendingWritesRef.current[writeKey];
        setData(applyPendingOverlay(persistedDataRef.current));
      }
      setActionError(formatActionError(error));
    }
  };

  const enqueueTaskCountUpdate = (
    scope: 'member' | 'mentor',
    entityId: string,
    taskId: string,
    nextCount: number,
    nextAwardedPoints = 0,
    options?: { debounceMs?: number }
  ) => {
    if (!isAdmin) return;
    const writeKey = `${scope}:${completionKey(entityId, taskId)}`;
    const existing = pendingWritesRef.current[writeKey];
    if (existing && existing.timerId !== null) {
      window.clearTimeout(existing.timerId);
    }

    const seq = ++writeSeqRef.current;
    const safeCount =
      nextCount <= 0 ? 0 : Math.min(10000, Math.max(1, Math.trunc(nextCount)));
    const safeAwarded =
      safeCount <= 0
        ? 0
        : nextAwardedPoints > 0
          ? Math.min(1000000, Math.trunc(nextAwardedPoints))
          : 0;

    const entry: PendingCountWrite = {
      scope,
      entityId,
      taskId,
      nextCount: safeCount,
      nextAwardedPoints: safeAwarded,
      timerId: null,
      seq,
    };
    pendingWritesRef.current[writeKey] = entry;

    // Immediately reflect calculated points in the UI
    setData((prev) =>
      applyCompletionUpdateToData(
        prev,
        scope,
        entityId,
        taskId,
        safeCount,
        safeAwarded
      )
    );

    const debounceMs = options?.debounceMs ?? 0;
    if (debounceMs > 0) {
      entry.timerId = window.setTimeout(() => {
        void flushPendingTaskCount(writeKey);
      }, debounceMs);
    } else {
      void flushPendingTaskCount(writeKey);
    }
  };

  // Task counting & cumulative points handlers (Admin only -> Firestore)
  const handleUpdateTaskCount = (
    memberId: string,
    taskId: string,
    nextCount: number,
    nextAwardedPoints = 0,
    options?: { debounceMs?: number }
  ) => {
    enqueueTaskCountUpdate(
      'member',
      memberId,
      taskId,
      nextCount,
      nextAwardedPoints,
      options
    );
  };

  const handleUpdateMentorTaskCount = (
    teamId: string,
    taskId: string,
    nextCount: number,
    nextAwardedPoints = 0,
    options?: { debounceMs?: number }
  ) => {
    enqueueTaskCountUpdate(
      'mentor',
      teamId,
      taskId,
      nextCount,
      nextAwardedPoints,
      options
    );
  };

  const handleResetAll = () => {
    setResetModalOpen(false);
    clearAllPendingWrites();
    void runAdminMutation(async () => {
      await resetAllInDb(data);
      setStatusNotice('All cloud data cleared.');
    });
  };

  const handleLoadSample = () =>
    runAdminMutation(async () => {
      await loadSampleDataInDb();
      setStatusNotice('Sample mentor data loaded.');
    });

  return (
    <div className="relative flex min-h-screen flex-col text-slate-900 dark:text-slate-100">
      {/* Pure Monochrome Neutral Backdrop for Crisp 60fps Glassmorphism (zero color gradients, zero filter: blur) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 isolate overflow-hidden bg-[#D9E0EA] dark:bg-[#070B12]"
      >
        {/* GPU-composited cursor-parallax monochrome architectural grid & radial studio light */}
        <div
          ref={backdropLayerRef}
          className="absolute -inset-8 will-change-transform"
        >
          <div className="studio-grid-light absolute inset-0 opacity-100 dark:opacity-0" />
          <div className="studio-grid-dark absolute inset-0 opacity-0 dark:opacity-100" />
          <div className="studio-lights-light absolute inset-0 opacity-100 dark:opacity-0" />
          <div className="studio-lights-dark absolute inset-0 opacity-0 dark:opacity-100" />
        </div>

        {/* Zero-filter radial cursor highlight that gently refracts behind frosted glass cards */}
        <div
          ref={backdropGlowRef}
          className="studio-cursor-light absolute left-1/2 top-[30%] -ml-80 -mt-80 h-[40rem] w-[40rem] rounded-full will-change-transform"
        />
      </div>

      {/* Top Bar: Sticky frosted mobile header & 3-zone desktop header */}
      <header className="glass-bar sticky top-0 z-30 border-b border-slate-900/10 dark:border-white/15">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
          {/* Zone 1: Brand Logo & Title */}
          <button
            type="button"
            onClick={() => handleNavigateTab('member-leaderboard')}
            className="group flex min-w-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400"
          >
            <PookieLogo
              size="md"
              className="group-hover:scale-105 group-hover:-rotate-3"
            />
            <h1 className="truncate font-[var(--font-display)] text-xl font-bold tracking-wide text-slate-900 dark:text-slate-50 sm:text-2xl">
              {LABELS.appTitle.en}
            </h1>
          </button>

          {/* Zone 2: Desktop Top Navigation Tabs */}
          <nav
            className="hidden lg:flex items-center gap-1.5"
            aria-label="Primary navigation"
          >
            {visibleTabs.map((tab) => {
              const isActive = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNavigateTab(tab.id)}
                  onPointerEnter={(e) => handleHoverNavigateTab(tab.id, e)}
                  onPointerLeave={clearHoverNavTimer}
                  className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 ${
                    isActive
                      ? 'bg-blue-100/80 text-blue-700 ring-1 ring-blue-300/60 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-400/35'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-slate-100'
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
              className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 sm:px-3.5 sm:text-sm whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              <span className="hidden sm:inline">Admin · </span>
              <span>{LABELS.panel.logout.en}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:px-4 sm:text-sm whitespace-nowrap shrink-0"
            >
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{LABELS.panel.adminPanel.en}</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 text-left sm:px-6 sm:pt-8 lg:pb-8">
        {/* Workspace Utility Row */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          {statusNotice && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span className="animate-panel-reveal font-semibold text-emerald-700 dark:text-emerald-400">
                {statusNotice}
              </span>
            </div>
          )}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={theme === 'dark'}
              aria-label={
                theme === 'dark'
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="glass-button-secondary group inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400"
            >
              <span
                className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center"
                aria-hidden="true"
              >
                <Sun
                  className={`absolute h-4 w-4 text-amber-400 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    theme === 'dark'
                      ? 'rotate-0 scale-100 opacity-100 group-hover:rotate-12'
                      : '-rotate-90 scale-0 opacity-0'
                  }`}
                />
                <Moon
                  className={`absolute h-4 w-4 text-blue-600 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    theme === 'dark'
                      ? 'rotate-90 scale-0 opacity-0'
                      : 'rotate-0 scale-100 opacity-100 group-hover:-rotate-12'
                  }`}
                />
              </span>
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400"
              >
                <KeyRound
                  className="h-4 w-4 shrink-0 text-blue-600 dark:text-sky-400"
                  aria-hidden="true"
                />
                <span>{LABELS.panel.changePassword.en}</span>
              </button>
            )}
          </div>
        </div>

        {isOffline && (
          <div
            role="status"
            className="animate-panel-reveal mb-6 flex items-center gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50/85 px-4 py-3 text-sm text-amber-900 backdrop-blur-md dark:border-amber-500/35 dark:bg-amber-950/55 dark:text-amber-200"
          >
            <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              You appear to be offline. Live updates and edits will resume once
              your connection is restored.
            </span>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="animate-panel-reveal mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200/90 bg-red-50/80 px-4 py-3 text-sm text-red-700 backdrop-blur-md dark:border-red-500/35 dark:bg-red-950/55 dark:text-red-300"
          >
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError('')}
              className="text-xs font-semibold text-red-900 hover:underline dark:text-red-200"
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
            <div className="glass-panel h-14 w-full animate-pulse rounded-2xl" />
            <div className="glass-panel h-14 w-full animate-pulse rounded-2xl" />
            <div className="glass-panel h-14 w-full animate-pulse rounded-2xl" />
          </div>
        ) : (
          <div key={currentTab} className="animate-view-enter">
            {currentTab === 'teams' && (
              <TeamsMembersView
                data={data}
                showHindi={showHindi}
                isAdmin={isAdmin}
                onAddTeam={handleAddTeam}
                onEditTeamName={handleEditTeamName}
                onUpdateTeamMentor={handleUpdateTeamMentor}
                onUpdateTeamMentorPoints={handleUpdateTeamMentorPoints}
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
                onUpdateTaskCount={handleUpdateTaskCount}
                onUpdateMentorTaskCount={handleUpdateMentorTaskCount}
                onUpdateTeamMentorPoints={handleUpdateTeamMentorPoints}
                onNavigateTab={handleNavigateTab}
              />
            )}

            {currentTab === 'member-leaderboard' && (
              <MemberLeaderboardView
                rows={memberLeaderboard}
                data={data}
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
          </div>
        )}
      </main>

      {/* Admin Footer Actions */}
      {isAdmin && (
        <footer className="glass-bar border-t border-slate-900/10 pb-20 dark:border-white/15 lg:pb-0">
          <div className="mx-auto flex max-w-6xl justify-end px-4 py-5 sm:px-6">
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="glass-button-secondary inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium text-slate-700 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400 sm:w-auto whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatBi(LABELS.actions.resetAll, showHindi)}</span>
            </button>
          </div>
        </footer>
      )}

      {/* Mobile / Tablet Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="glass-bar fixed inset-x-0 bottom-0 z-40 border-t border-slate-900/10 pb-[env(safe-area-inset-bottom)] dark:border-white/15 lg:hidden"
      >
        <div
          className={`relative mx-auto grid max-w-2xl ${
            visibleTabs.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {/* Gliding Active Glass Indicator */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 left-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              width: `${100 / visibleTabs.length}%`,
              transform: `translateX(${activeTabIndex * 100}%)`,
            }}
          >
            <div className="mx-1 flex h-full flex-col items-center rounded-xl bg-blue-100/75 ring-1 ring-blue-300/60 dark:bg-sky-500/20 dark:ring-sky-400/35">
              <span className="h-0.5 w-8 rounded-full bg-blue-600 dark:bg-sky-400" />
            </div>
          </div>

          {visibleTabs.map((tab) => {
            const isActive = currentTab === tab.id;
            const meta = MOBILE_TAB_META[tab.id];
            const Icon = meta.icon;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavigateTab(tab.id)}
                onPointerEnter={(e) => handleHoverNavigateTab(tab.id, e)}
                onPointerLeave={clearHoverNavTimer}
                className={`group relative z-10 flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 ${
                  isActive
                    ? 'text-blue-700 dark:text-sky-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-out ${
                    isActive
                      ? '-translate-y-0.5 scale-110'
                      : 'group-hover:-translate-y-0.5 group-hover:scale-105'
                  }`}
                  aria-hidden="true"
                />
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
          'This will permanently clear all teams, members, tasks, and completed points from the shared cloud database for everyone. This action cannot be undone.'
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
        onSendCodeReset={handleSendCodeReset}
        onSignOut={handleAdminLogout}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
