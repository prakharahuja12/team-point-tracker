/**
 * Security Rules Specification Verification Matrix
 * Documents expected PERMISSION_DENIED outcomes for the "Dirty Dozen" attack payloads
 * against firestore.rules for Team Points Tracker.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  actor: 'unauthenticated' | 'nonAdminUser' | 'unverifiedAdminEmail' | 'verifiedAdmin';
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Team Creation',
    actor: 'unauthenticated',
    operation: 'create',
    path: '/teams/team_x',
    payload: { id: 'team_x', name: 'Rogue', publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Task Points Tampering',
    actor: 'nonAdminUser',
    operation: 'update',
    path: '/tasks/task_1',
    payload: { points: 9999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Admin Spoofing',
    actor: 'unverifiedAdminEmail',
    operation: 'create',
    path: '/teams/team_spoof',
    payload: { id: 'team_spoof', name: 'Spoof', publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Team Create',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/teams/team_shadow',
    payload: { id: 'team_shadow', name: 'Alpha', publicVisible: true, isSuperAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Member Creation (Missing Team)',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/members/mem_orphan',
    payload: { id: 'mem_orphan', name: 'Ghost', teamId: 'missing_team', publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Orphaned Completion Creation (Missing Task)',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/completions/mem_1__missing_task',
    payload: { id: 'mem_1__missing_task', memberId: 'mem_1', taskId: 'missing_task', awardedPoints: 20, publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Non-Deterministic Completion ID (Duplicate Bypass)',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/completions/random_dup_id',
    payload: { id: 'random_dup_id', memberId: 'mem_1', taskId: 'task_1', awardedPoints: 20, publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'ID Poisoning with Invalid Characters',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/teams/bad$id!chars',
    payload: { id: 'bad$id!chars', name: 'Bad', publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized Team Name Exceeding 80 Chars',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/teams/team_big',
    payload: { id: 'team_big', name: 'A'.repeat(200), publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Negative Fixed Task Points',
    actor: 'verifiedAdmin',
    operation: 'create',
    path: '/tasks/task_neg',
    payload: { id: 'task_neg', name: 'Negative', points: -10, pointsMode: 'fixed', publicVisible: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable createdAt Mutation on Task Update',
    actor: 'verifiedAdmin',
    operation: 'update',
    path: '/tasks/task_1',
    payload: { name: 'Edited', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Non-Admin Self Privilege Escalation on /admins',
    actor: 'nonAdminUser',
    operation: 'create',
    path: '/admins/non_admin_uid',
    payload: { uid: 'non_admin_uid', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
