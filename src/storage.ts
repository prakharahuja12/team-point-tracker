import {
  AwardedPointsMap,
  CompletionCountsMap,
  CompletionsMap,
  Member,
  MemberLeaderboardRow,
  Task,
  Team,
  TeamLeaderboardRow,
  TrackerData,
} from './types';

const STORAGE_KEY = 'team_points_tracker_v1';
const HINDI_PREF_KEY = 'team_points_tracker_hindi_v1';
const ADMIN_AUTH_KEY = 'team_points_tracker_admin_logged_in_v1';
const ADMIN_PASSWORD_KEY = 'team_points_tracker_admin_password_v1';
export const DEFAULT_ADMIN_PASSWORD = 'admin123';

export function completionKey(memberId: string, taskId: string): string {
  return `${memberId}:${taskId}`;
}

export function isVariableTask(task: Task): boolean {
  return task.pointsMode === 'variable';
}

export function getCompletionCount(
  memberId: string,
  taskId: string,
  completions: CompletionsMap,
  completionCounts?: CompletionCountsMap
): number {
  if (!(completions[memberId] ?? []).includes(taskId)) {
    return 0;
  }
  const raw = completionCounts?.[completionKey(memberId, taskId)];
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 1) {
    return Math.trunc(raw);
  }
  return 1;
}

export function getCompletionPoints(
  memberId: string,
  task: Task,
  awardedPoints?: AwardedPointsMap,
  completionCounts?: CompletionCountsMap
): number {
  const key = completionKey(memberId, task.id);
  if (isVariableTask(task)) {
    const custom = awardedPoints?.[key];
    if (typeof custom === 'number' && Number.isFinite(custom) && custom > 0) {
      return custom;
    }
    return task.points > 0 ? task.points : 0;
  }
  const rawCount = completionCounts?.[key];
  const count =
    typeof rawCount === 'number' && Number.isFinite(rawCount) && rawCount >= 1
      ? Math.trunc(rawCount)
      : 1;
  return task.points * count;
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getEmptyData(): TrackerData {
  return {
    teams: [],
    members: [],
    tasks: [],
    completions: {},
    completionCounts: {},
    awardedPoints: {},
    mentorCompletions: {},
    mentorCompletionCounts: {},
    mentorAwardedPoints: {},
  };
}

export function getSampleData(): TrackerData {
  const teams: Team[] = [
    {
      id: 'team_1',
      name: 'Team Disha',
      mentorName: 'Dr. Priya Nair',
      mentorNote: 'Design & weekly presentation mentor',
      mentorPoints: 0,
    },
    {
      id: 'team_2',
      name: 'Team Udaan',
      mentorName: 'Prof. Vikram Rao',
      mentorNote: 'Technical reviews & peer mentoring lead',
      mentorPoints: 0,
    },
    {
      id: 'team_3',
      name: 'Team Pragati',
      mentorName: 'Anjali Kulkarni',
      mentorNote: 'Reflection & team coordination mentor',
      mentorPoints: 0,
    },
  ];

  const members: Member[] = [
    { id: 'mem_1', name: 'Ananya Verma', teamId: 'team_1' },
    { id: 'mem_2', name: 'Rohan Nair', teamId: 'team_1' },
    { id: 'mem_3', name: 'Kavya Patel', teamId: 'team_2' },
    { id: 'mem_4', name: 'Arjun Mehta', teamId: 'team_2' },
    { id: 'mem_5', name: 'Meera Joshi', teamId: 'team_3' },
    { id: 'mem_6', name: 'Dev Sharma', teamId: 'team_3' },
  ];

  const tasks: Task[] = [
    { id: 'task_1', name: 'Poster Making', points: 20, pointsMode: 'fixed' },
    { id: 'task_2', name: 'Group Presentation', points: 30, pointsMode: 'fixed' },
    { id: 'task_3', name: 'Peer Mentoring Session', points: 15, pointsMode: 'fixed' },
    { id: 'task_4', name: 'Weekly Reflection Note', points: 10, pointsMode: 'fixed' },
    { id: 'task_5', name: 'Mentor Bonus Challenge', points: 0, pointsMode: 'variable' },
  ];

  const completions: CompletionsMap = {
    mem_1: ['task_1', 'task_2', 'task_4', 'task_5'],
    mem_2: ['task_1', 'task_3'],
    mem_3: ['task_2', 'task_3', 'task_5'],
    mem_4: ['task_1'],
    mem_5: ['task_2', 'task_4'],
    mem_6: ['task_3', 'task_4'],
  };

  const awardedPoints: AwardedPointsMap = {
    'mem_1:task_5': 25,
    'mem_3:task_5': 15,
  };

  return {
    teams,
    members,
    tasks,
    completions,
    completionCounts: {},
    awardedPoints,
    mentorCompletions: {},
    mentorCompletionCounts: {},
    mentorAwardedPoints: {},
  };
}

function sanitizeData(raw: unknown): TrackerData {
  if (!raw || typeof raw !== 'object') {
    return getSampleData();
  }
  const obj = raw as Record<string, unknown>;
  const teams: Team[] = Array.isArray(obj.teams)
    ? obj.teams
        .filter(
          (t): t is Team =>
            Boolean(t) &&
            typeof t === 'object' &&
            typeof (t as Team).id === 'string' &&
            typeof (t as Team).name === 'string'
        )
        .map((t) => ({
          ...t,
          mentorPoints: getMentorPoints(t),
        }))
    : [];

  const teamIds = new Set(teams.map((t) => t.id));

  const members: Member[] = Array.isArray(obj.members)
    ? obj.members.filter(
        (m): m is Member =>
          Boolean(m) &&
          typeof m === 'object' &&
          typeof (m as Member).id === 'string' &&
          typeof (m as Member).name === 'string' &&
          typeof (m as Member).teamId === 'string' &&
          teamIds.has((m as Member).teamId)
      )
    : [];

  const tasks: Task[] = Array.isArray(obj.tasks)
    ? obj.tasks
        .filter((tk): tk is Task => {
          if (!tk || typeof tk !== 'object') return false;
          const candidate = tk as Task;
          if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') {
            return false;
          }
          if (typeof candidate.points !== 'number' || !Number.isFinite(candidate.points)) {
            return false;
          }
          const mode = candidate.pointsMode === 'variable' ? 'variable' : 'fixed';
          return mode === 'variable' ? candidate.points >= 0 : candidate.points > 0;
        })
        .map((tk) => ({
          id: tk.id,
          name: tk.name,
          points: tk.points,
          pointsMode: tk.pointsMode === 'variable' ? 'variable' : 'fixed',
        }))
    : [];

  const memberIds = new Set(members.map((m) => m.id));
  const taskIds = new Set(tasks.map((tk) => tk.id));

  const completions: CompletionsMap = {};
  if (obj.completions && typeof obj.completions === 'object') {
    for (const [mId, list] of Object.entries(obj.completions as Record<string, unknown>)) {
      if (!memberIds.has(mId) || !Array.isArray(list)) continue;
      const validUnique = Array.from(
        new Set(list.filter((id): id is string => typeof id === 'string' && taskIds.has(id)))
      );
      if (validUnique.length > 0) {
        completions[mId] = validUnique;
      }
    }
  }

  const awardedPoints: AwardedPointsMap = {};
  if (obj.awardedPoints && typeof obj.awardedPoints === 'object') {
    for (const [key, value] of Object.entries(obj.awardedPoints as Record<string, unknown>)) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        continue;
      }
      const [mId, tId] = key.split(':');
      if (mId && tId && completions[mId]?.includes(tId)) {
        awardedPoints[key] = value;
      }
    }
  }

  const completionCounts: CompletionCountsMap = {};
  if (obj.completionCounts && typeof obj.completionCounts === 'object') {
    for (const [key, value] of Object.entries(
      obj.completionCounts as Record<string, unknown>
    )) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) {
        continue;
      }
      const [mId, tId] = key.split(':');
      if (mId && tId && completions[mId]?.includes(tId)) {
        completionCounts[key] = Math.trunc(value);
      }
    }
  }

  const mentorCompletions: CompletionsMap = {};
  if (obj.mentorCompletions && typeof obj.mentorCompletions === 'object') {
    for (const [tId, list] of Object.entries(obj.mentorCompletions as Record<string, unknown>)) {
      if (!teamIds.has(tId) || !Array.isArray(list)) continue;
      const validUnique = Array.from(
        new Set(list.filter((id): id is string => typeof id === 'string' && taskIds.has(id)))
      );
      if (validUnique.length > 0) {
        mentorCompletions[tId] = validUnique;
      }
    }
  }

  const mentorAwardedPoints: AwardedPointsMap = {};
  if (obj.mentorAwardedPoints && typeof obj.mentorAwardedPoints === 'object') {
    for (const [key, value] of Object.entries(obj.mentorAwardedPoints as Record<string, unknown>)) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) continue;
      const [teamId, taskId] = key.split(':');
      if (teamId && taskId && mentorCompletions[teamId]?.includes(taskId)) {
        mentorAwardedPoints[key] = value;
      }
    }
  }

  const mentorCompletionCounts: CompletionCountsMap = {};
  if (obj.mentorCompletionCounts && typeof obj.mentorCompletionCounts === 'object') {
    for (const [key, value] of Object.entries(obj.mentorCompletionCounts as Record<string, unknown>)) {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 1) continue;
      const [teamId, taskId] = key.split(':');
      if (teamId && taskId && mentorCompletions[teamId]?.includes(taskId)) {
        mentorCompletionCounts[key] = Math.trunc(value);
      }
    }
  }

  return {
    teams,
    members,
    tasks,
    completions,
    completionCounts,
    awardedPoints,
    mentorCompletions,
    mentorCompletionCounts,
    mentorAwardedPoints,
  };
}

export function loadTrackerData(): TrackerData {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      return getSampleData();
    }
    return sanitizeData(JSON.parse(stored));
  } catch {
    return getSampleData();
  }
}

export function saveTrackerData(data: TrackerData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or storage restriction errors silently
  }
}

export function loadHindiPreference(): boolean {
  try {
    return window.localStorage.getItem(HINDI_PREF_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveHindiPreference(enabled: boolean): void {
  try {
    window.localStorage.setItem(HINDI_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage restriction errors silently
  }
}

export function loadAdminLoggedIn(): boolean {
  try {
    return window.localStorage.getItem(ADMIN_AUTH_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAdminLoggedIn(loggedIn: boolean): void {
  try {
    window.localStorage.setItem(ADMIN_AUTH_KEY, loggedIn ? 'true' : 'false');
  } catch {
    // Ignore storage restriction errors silently
  }
}

export function loadAdminPassword(): string {
  try {
    const stored = window.localStorage.getItem(ADMIN_PASSWORD_KEY);
    return stored && stored.length >= 4 ? stored : DEFAULT_ADMIN_PASSWORD;
  } catch {
    return DEFAULT_ADMIN_PASSWORD;
  }
}

export function saveAdminPassword(password: string): void {
  try {
    window.localStorage.setItem(ADMIN_PASSWORD_KEY, password);
  } catch {
    // Ignore storage restriction errors silently
  }
}

export function getMentorPoints(team: Pick<Team, 'mentorPoints'>): number {
  const raw = team.mentorPoints;
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return Math.min(1000000, Math.trunc(raw));
  }
  return 0;
}

export function getMentorTaskPoints(
  teamId: string,
  tasks: Task[],
  mentorCompletions?: CompletionsMap,
  mentorAwardedPoints?: AwardedPointsMap,
  mentorCompletionCounts?: CompletionCountsMap
): number {
  const completedIds = mentorCompletions?.[teamId];
  if (!completedIds || completedIds.length === 0) return 0;
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  return completedIds.reduce((sum, taskId) => {
    const task = taskMap.get(taskId);
    if (!task) return sum;
    return (
      sum +
      getCompletionPoints(
        teamId,
        task,
        mentorAwardedPoints,
        mentorCompletionCounts
      )
    );
  }, 0);
}

export function getMentorTotalCount(
  teamId: string,
  tasks: Task[],
  mentorCompletions?: CompletionsMap,
  mentorCompletionCounts?: CompletionCountsMap
): number {
  const completedIds = mentorCompletions?.[teamId];
  if (!completedIds || completedIds.length === 0) return 0;
  const taskIds = new Set(tasks.map((t) => t.id));
  return completedIds
    .filter((id) => taskIds.has(id))
    .reduce(
      (sum, taskId) =>
        sum +
        getCompletionCount(
          teamId,
          taskId,
          mentorCompletions ?? {},
          mentorCompletionCounts
        ),
      0
    );
}

export function getMemberPoints(
  memberId: string,
  tasks: Task[],
  completions: CompletionsMap,
  awardedPoints?: AwardedPointsMap,
  completionCounts?: CompletionCountsMap
): number {
  const completedIds = completions[memberId];
  if (!completedIds || completedIds.length === 0) return 0;
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  return completedIds.reduce((sum, taskId) => {
    const task = taskMap.get(taskId);
    if (!task) return sum;
    return sum + getCompletionPoints(memberId, task, awardedPoints, completionCounts);
  }, 0);
}

export function computeMemberLeaderboard(data: TrackerData): MemberLeaderboardRow[] {
  const teamNameMap = new Map(data.teams.map((t) => [t.id, t.name]));
  const taskMap = new Map(data.tasks.map((t) => [t.id, t]));

  const rows = data.members.map((member) => {
    const completedIds = (data.completions[member.id] ?? []).filter((id) =>
      taskMap.has(id)
    );
    const totalPoints = completedIds.reduce((sum, taskId) => {
      const task = taskMap.get(taskId);
      if (!task) return sum;
      return (
        sum +
        getCompletionPoints(
          member.id,
          task,
          data.awardedPoints,
          data.completionCounts
        )
      );
    }, 0);
    const completedCount = completedIds.reduce(
      (sum, taskId) =>
        sum +
        getCompletionCount(
          member.id,
          taskId,
          data.completions,
          data.completionCounts
        ),
      0
    );
    return {
      rank: 0,
      memberId: member.id,
      name: member.name,
      teamId: member.teamId,
      teamName: teamNameMap.get(member.teamId) ?? 'Unassigned',
      completedCount,
      totalPoints,
    };
  });

  rows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.name.localeCompare(b.name);
  });

  let lastPoints: number | null = null;
  let currentRank = 0;
  rows.forEach((row, index) => {
    if (lastPoints === null || row.totalPoints !== lastPoints) {
      currentRank = index + 1;
      lastPoints = row.totalPoints;
    }
    row.rank = currentRank;
  });

  return rows;
}

export function computeTeamLeaderboard(data: TrackerData): TeamLeaderboardRow[] {
  const taskMap = new Map(data.tasks.map((t) => [t.id, t]));

  const rows = data.teams.map((team) => {
    const teamMembers = data.members.filter((m) => m.teamId === team.id);
    const memberPoints = teamMembers.reduce((teamSum, member) => {
      const completedIds = data.completions[member.id] ?? [];
      const memberPts = completedIds.reduce((sum, taskId) => {
        const task = taskMap.get(taskId);
        if (!task) return sum;
        return (
          sum +
          getCompletionPoints(
            member.id,
            task,
            data.awardedPoints,
            data.completionCounts
          )
        );
      }, 0);
      return teamSum + memberPts;
    }, 0);
    const mentorTaskPoints = getMentorTaskPoints(
      team.id,
      data.tasks,
      data.mentorCompletions,
      data.mentorAwardedPoints,
      data.mentorCompletionCounts
    );
    const mentorBonusPoints = getMentorPoints(team);
    const mentorPoints = mentorTaskPoints + mentorBonusPoints;
    const totalPoints = memberPoints + mentorPoints;

    return {
      rank: 0,
      teamId: team.id,
      teamName: team.name,
      mentorName: team.mentorName,
      memberCount: teamMembers.length,
      memberPoints,
      mentorTaskPoints,
      mentorBonusPoints,
      mentorPoints,
      totalPoints,
    };
  });

  rows.sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    return a.teamName.localeCompare(b.teamName);
  });

  let lastPoints: number | null = null;
  let currentRank = 0;
  rows.forEach((row, index) => {
    if (lastPoints === null || row.totalPoints !== lastPoints) {
      currentRank = index + 1;
      lastPoints = row.totalPoints;
    }
    row.rank = currentRank;
  });

  return rows;
}
