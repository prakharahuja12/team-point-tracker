import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  getAuth,
  linkWithCredential,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { createId, getSampleData } from './storage';
import {
  AwardedPointsMap,
  CompletionCountsMap,
  CompletionsMap,
  Member,
  Task,
  TaskPointsMode,
  Team,
  TrackerData,
} from './types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ahujaprakhar200@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function dbCompletionId(memberId: string, taskId: string): string {
  return `${memberId}__${taskId}`;
}

function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInAdminWithCode(code: string): Promise<User> {
  const result = await signInWithEmailAndPassword(
    auth,
    BOOTSTRAPPED_ADMIN_EMAIL,
    code
  );
  return result.user;
}

export async function setupAdminCodeFirstTime(
  code: string
): Promise<{ user: User; needsVerification: boolean }> {
  const result = await createUserWithEmailAndPassword(
    auth,
    BOOTSTRAPPED_ADMIN_EMAIL,
    code
  );
  if (!result.user.emailVerified) {
    await sendEmailVerification(result.user);
    return { user: result.user, needsVerification: true };
  }
  return { user: result.user, needsVerification: false };
}

export async function linkAdminCodeWithGoogle(code: string): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  const user = result.user;
  if (user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    throw new Error(
      `Please select ${BOOTSTRAPPED_ADMIN_EMAIL} to link your Admin Access Code.`
    );
  }
  const hasPasswordProvider = user.providerData.some(
    (p) => p.providerId === 'password'
  );
  if (hasPasswordProvider) {
    await updatePassword(user, code);
  } else {
    const credential = EmailAuthProvider.credential(
      BOOTSTRAPPED_ADMIN_EMAIL,
      code
    );
    try {
      await linkWithCredential(user, credential);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('provider-already-linked')) {
        await updatePassword(user, code);
      } else {
        throw err;
      }
    }
  }
  return user;
}

export async function updateAdminCode(newCode: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in as Admin to change the access code.');
  }
  const hasPasswordProvider = user.providerData.some(
    (p) => p.providerId === 'password'
  );
  if (hasPasswordProvider) {
    await updatePassword(user, newCode);
  } else {
    const credential = EmailAuthProvider.credential(
      BOOTSTRAPPED_ADMIN_EMAIL,
      newCode
    );
    await linkWithCredential(user, credential);
  }
}

export async function resendAdminVerificationEmail(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with your access code first.');
  }
  await sendEmailVerification(user);
}

export async function refreshAdminVerification(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await user.reload();
  await user.getIdToken(true);
  return auth.currentUser;
}

export async function sendAdminCodeResetEmail(): Promise<void> {
  await sendPasswordResetEmail(auth, BOOTSTRAPPED_ADMIN_EMAIL);
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    return false;
  }
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToTrackerData(
  onData: (data: TrackerData) => void,
  onError: (err: Error) => void
): () => void {
  let teams: Team[] = [];
  let members: Member[] = [];
  let tasks: Task[] = [];
  let rawCompletions: {
    id: string;
    memberId: string;
    taskId: string;
    count: number;
    awardedPoints: number;
  }[] = [];
  let rawMentorCompletions: {
    id: string;
    teamId: string;
    taskId: string;
    count: number;
    awardedPoints: number;
  }[] = [];

  let loadedFlags = {
    teams: false,
    members: false,
    tasks: false,
    completions: false,
    mentorCompletions: false,
  };

  const emitIfReady = () => {
    if (
      !loadedFlags.teams ||
      !loadedFlags.members ||
      !loadedFlags.tasks ||
      !loadedFlags.completions ||
      !loadedFlags.mentorCompletions
    ) {
      return;
    }

    const teamIds = new Set(teams.map((t) => t.id));
    const validMembers = members.filter((m) => teamIds.has(m.teamId));
    const memberIds = new Set(validMembers.map((m) => m.id));
    const taskIds = new Set(tasks.map((t) => t.id));

    const completions: CompletionsMap = {};
    const completionCounts: CompletionCountsMap = {};
    const awardedPoints: AwardedPointsMap = {};

    for (const comp of rawCompletions) {
      if (!memberIds.has(comp.memberId) || !taskIds.has(comp.taskId)) continue;
      if (!completions[comp.memberId]) {
        completions[comp.memberId] = [];
      }
      if (!completions[comp.memberId].includes(comp.taskId)) {
        completions[comp.memberId].push(comp.taskId);
      }
      const key = `${comp.memberId}:${comp.taskId}`;
      completionCounts[key] = comp.count;
      if (comp.awardedPoints > 0) {
        awardedPoints[key] = comp.awardedPoints;
      }
    }

    const mentorCompletions: CompletionsMap = {};
    const mentorCompletionCounts: CompletionCountsMap = {};
    const mentorAwardedPoints: AwardedPointsMap = {};

    for (const comp of rawMentorCompletions) {
      if (!teamIds.has(comp.teamId) || !taskIds.has(comp.taskId)) continue;
      if (!mentorCompletions[comp.teamId]) {
        mentorCompletions[comp.teamId] = [];
      }
      if (!mentorCompletions[comp.teamId].includes(comp.taskId)) {
        mentorCompletions[comp.teamId].push(comp.taskId);
      }
      const key = `${comp.teamId}:${comp.taskId}`;
      mentorCompletionCounts[key] = comp.count;
      if (comp.awardedPoints > 0) {
        mentorAwardedPoints[key] = comp.awardedPoints;
      }
    }

    onData({
      teams,
      members: validMembers,
      tasks,
      completions,
      completionCounts,
      awardedPoints,
      mentorCompletions,
      mentorCompletionCounts,
      mentorAwardedPoints,
    });
  };

  const teamsQuery = query(
    collection(db, 'teams'),
    where('publicVisible', '==', true),
    limit(200)
  );
  const membersQuery = query(
    collection(db, 'members'),
    where('publicVisible', '==', true),
    limit(500)
  );
  const tasksQuery = query(
    collection(db, 'tasks'),
    where('publicVisible', '==', true),
    limit(200)
  );
  const completionsQuery = query(
    collection(db, 'completions'),
    where('publicVisible', '==', true),
    limit(2000)
  );
  const mentorCompletionsQuery = query(
    collection(db, 'mentorCompletions'),
    where('publicVisible', '==', true),
    limit(500)
  );

  const handleListenerError = (error: unknown, path: string) => {
    try {
      handleFirestoreError(error, OperationType.LIST, path);
    } catch (wrapped) {
      onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  const unsubTeams = onSnapshot(
    teamsQuery,
    (snapshot) => {
      teams = snapshot.docs
        .map((d) => {
          const v = d.data();
          return {
            id: typeof v.id === 'string' ? v.id : d.id,
            name: typeof v.name === 'string' ? v.name : '',
            mentorName: typeof v.mentorName === 'string' ? v.mentorName : '',
            mentorNote: typeof v.mentorNote === 'string' ? v.mentorNote : '',
            mentorPoints:
              typeof v.mentorPoints === 'number' &&
              Number.isFinite(v.mentorPoints) &&
              v.mentorPoints > 0
                ? Math.min(1000000, Math.trunc(v.mentorPoints))
                : 0,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      loadedFlags.teams = true;
      emitIfReady();
    },
    (error) => handleListenerError(error, 'teams')
  );

  const unsubMembers = onSnapshot(
    membersQuery,
    (snapshot) => {
      members = snapshot.docs
        .map((d) => {
          const v = d.data();
          return {
            id: typeof v.id === 'string' ? v.id : d.id,
            name: typeof v.name === 'string' ? v.name : '',
            teamId: typeof v.teamId === 'string' ? v.teamId : '',
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      loadedFlags.members = true;
      emitIfReady();
    },
    (error) => handleListenerError(error, 'members')
  );

  const unsubTasks = onSnapshot(
    tasksQuery,
    (snapshot) => {
      tasks = snapshot.docs
        .map((d) => {
          const v = d.data();
          const mode: TaskPointsMode =
            v.pointsMode === 'variable' ? 'variable' : 'fixed';
          return {
            id: typeof v.id === 'string' ? v.id : d.id,
            name: typeof v.name === 'string' ? v.name : '',
            points: typeof v.points === 'number' ? v.points : 0,
            pointsMode: mode,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      loadedFlags.tasks = true;
      emitIfReady();
    },
    (error) => handleListenerError(error, 'tasks')
  );

  const unsubCompletions = onSnapshot(
    completionsQuery,
    (snapshot) => {
      rawCompletions = snapshot.docs.map((d) => {
        const v = d.data();
        const rawCount =
          typeof v.count === 'number' && Number.isFinite(v.count) && v.count >= 1
            ? Math.trunc(v.count)
            : 1;
        return {
          id: typeof v.id === 'string' ? v.id : d.id,
          memberId: typeof v.memberId === 'string' ? v.memberId : '',
          taskId: typeof v.taskId === 'string' ? v.taskId : '',
          count: rawCount,
          awardedPoints:
            typeof v.awardedPoints === 'number' ? v.awardedPoints : 0,
        };
      });
      loadedFlags.completions = true;
      emitIfReady();
    },
    (error) => handleListenerError(error, 'completions')
  );

  const unsubMentorCompletions = onSnapshot(
    mentorCompletionsQuery,
    (snapshot) => {
      rawMentorCompletions = snapshot.docs.map((d) => {
        const v = d.data();
        const rawCount =
          typeof v.count === 'number' && Number.isFinite(v.count) && v.count >= 1
            ? Math.trunc(v.count)
            : 1;
        return {
          id: typeof v.id === 'string' ? v.id : d.id,
          teamId: typeof v.teamId === 'string' ? v.teamId : '',
          taskId: typeof v.taskId === 'string' ? v.taskId : '',
          count: rawCount,
          awardedPoints:
            typeof v.awardedPoints === 'number' ? v.awardedPoints : 0,
        };
      });
      loadedFlags.mentorCompletions = true;
      emitIfReady();
    },
    (error) => handleListenerError(error, 'mentorCompletions')
  );

  return () => {
    unsubTeams();
    unsubMembers();
    unsubTasks();
    unsubCompletions();
    unsubMentorCompletions();
  };
}

// -----------------------------------------------------------------------------
// Admin Write Operations
// -----------------------------------------------------------------------------

async function commitChunkedDeletes(
  refs: ReturnType<typeof doc>[]
): Promise<void> {
  const CHUNK_SIZE = 400;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export async function addTeamInDb(
  name: string,
  mentorName = '',
  mentorNote = ''
): Promise<void> {
  const id = createId('team');
  const safeName = sanitizeText(name, 80);
  const safeMentorName = sanitizeText(mentorName, 80);
  const safeMentorNote = sanitizeText(mentorNote, 240);
  const path = `teams/${id}`;
  try {
    await setDoc(doc(db, 'teams', id), {
      id,
      name: safeName,
      mentorName: safeMentorName,
      mentorNote: safeMentorNote,
      mentorPoints: 0,
      publicVisible: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function editTeamNameInDb(
  teamId: string,
  name: string
): Promise<void> {
  const safeName = sanitizeText(name, 80);
  if (!safeName) return;
  const path = `teams/${teamId}`;
  try {
    await updateDoc(doc(db, 'teams', teamId), {
      name: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTeamMentorInDb(
  teamId: string,
  mentorName: string,
  mentorNote: string
): Promise<void> {
  const safeMentorName = sanitizeText(mentorName, 80);
  const safeMentorNote = sanitizeText(mentorNote, 240);
  const path = `teams/${teamId}`;
  try {
    await updateDoc(doc(db, 'teams', teamId), {
      mentorName: safeMentorName,
      mentorNote: safeMentorNote,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateTeamMentorPointsInDb(
  teamId: string,
  mentorPoints: number
): Promise<void> {
  const safePoints =
    typeof mentorPoints === 'number' && Number.isFinite(mentorPoints)
      ? Math.min(1000000, Math.max(0, Math.trunc(mentorPoints)))
      : 0;
  const path = `teams/${teamId}`;
  try {
    await updateDoc(doc(db, 'teams', teamId), {
      mentorPoints: safePoints,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamInDb(
  teamId: string,
  data: TrackerData
): Promise<void> {
  const path = `teams/${teamId}`;
  try {
    const refs: ReturnType<typeof doc>[] = [];
    const removedMembers = data.members.filter((m) => m.teamId === teamId);
    for (const member of removedMembers) {
      const taskIds = data.completions[member.id] ?? [];
      for (const taskId of taskIds) {
        refs.push(doc(db, 'completions', dbCompletionId(member.id, taskId)));
      }
      refs.push(doc(db, 'members', member.id));
    }
    const mentorTaskIds = data.mentorCompletions?.[teamId] ?? [];
    for (const taskId of mentorTaskIds) {
      refs.push(doc(db, 'mentorCompletions', dbCompletionId(teamId, taskId)));
    }
    refs.push(doc(db, 'teams', teamId));
    await commitChunkedDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addMemberInDb(
  name: string,
  teamId: string
): Promise<void> {
  const id = createId('mem');
  const safeName = sanitizeText(name, 80);
  const path = `members/${id}`;
  try {
    await setDoc(doc(db, 'members', id), {
      id,
      name: safeName,
      teamId,
      publicVisible: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function editMemberInDb(
  memberId: string,
  name: string,
  teamId: string
): Promise<void> {
  const safeName = sanitizeText(name, 80);
  const path = `members/${memberId}`;
  try {
    await updateDoc(doc(db, 'members', memberId), {
      name: safeName,
      teamId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMemberInDb(
  memberId: string,
  data: TrackerData
): Promise<void> {
  const path = `members/${memberId}`;
  try {
    const refs: ReturnType<typeof doc>[] = [];
    const taskIds = data.completions[memberId] ?? [];
    for (const taskId of taskIds) {
      refs.push(doc(db, 'completions', dbCompletionId(memberId, taskId)));
    }
    refs.push(doc(db, 'members', memberId));
    await commitChunkedDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addTaskInDb(
  name: string,
  points: number,
  pointsMode: TaskPointsMode
): Promise<void> {
  const id = createId('task');
  const safeName = sanitizeText(name, 120);
  const safePoints =
    pointsMode === 'variable' ? 0 : Math.min(100000, Math.max(1, Math.trunc(points)));
  const path = `tasks/${id}`;
  try {
    await setDoc(doc(db, 'tasks', id), {
      id,
      name: safeName,
      points: safePoints,
      pointsMode,
      publicVisible: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function editTaskInDb(
  taskId: string,
  name: string,
  points: number,
  pointsMode: TaskPointsMode
): Promise<void> {
  const safeName = sanitizeText(name, 120);
  const safePoints =
    pointsMode === 'variable' ? 0 : Math.min(100000, Math.max(1, Math.trunc(points)));
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'tasks', taskId), {
      name: safeName,
      points: safePoints,
      pointsMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTaskInDb(
  taskId: string,
  data: TrackerData
): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    const refs: ReturnType<typeof doc>[] = [];
    for (const [memberId, taskIds] of Object.entries(data.completions)) {
      if (taskIds.includes(taskId)) {
        refs.push(doc(db, 'completions', dbCompletionId(memberId, taskId)));
      }
    }
    for (const [teamId, taskIds] of Object.entries(data.mentorCompletions ?? {})) {
      if (taskIds.includes(taskId)) {
        refs.push(doc(db, 'mentorCompletions', dbCompletionId(teamId, taskId)));
      }
    }
    refs.push(doc(db, 'tasks', taskId));
    await commitChunkedDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setTaskCompletionInDb(
  memberId: string,
  taskId: string,
  nextCount: number,
  nextAwardedPoints = 0,
  hasExistingDoc?: boolean
): Promise<void> {
  const id = dbCompletionId(memberId, taskId);
  const path = `completions/${id}`;
  const ref = doc(db, 'completions', id);

  if (nextCount <= 0) {
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return;
  }

  const safeCount = Math.min(10000, Math.max(1, Math.trunc(nextCount)));
  const safeAwarded =
    typeof nextAwardedPoints === 'number' && nextAwardedPoints > 0
      ? Math.min(1000000, Math.trunc(nextAwardedPoints))
      : 0;

  const createPayload = {
    id,
    memberId,
    taskId,
    count: safeCount,
    awardedPoints: safeAwarded,
    publicVisible: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const updatePayload = {
    count: safeCount,
    awardedPoints: safeAwarded,
    updatedAt: serverTimestamp(),
  };

  try {
    if (hasExistingDoc === true) {
      try {
        await updateDoc(ref, updatePayload);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('not-found') || msg.includes('No document to update')) {
          await setDoc(ref, createPayload);
        } else {
          throw err;
        }
      }
    } else if (hasExistingDoc === false) {
      try {
        await setDoc(ref, createPayload);
      } catch (err) {
        // Fallback if a rapid previous click just created the document before snapshot arrived
        try {
          await updateDoc(ref, updatePayload);
        } catch {
          throw err;
        }
      }
    } else {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, updatePayload);
      } else {
        await setDoc(ref, createPayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markCompletedInDb(
  memberId: string,
  taskId: string,
  customPoints?: number
): Promise<void> {
  await setTaskCompletionInDb(memberId, taskId, 1, customPoints ?? 0);
}

export async function undoCompletedInDb(
  memberId: string,
  taskId: string
): Promise<void> {
  await setTaskCompletionInDb(memberId, taskId, 0, 0);
}

export async function setMentorTaskCompletionInDb(
  teamId: string,
  taskId: string,
  nextCount: number,
  nextAwardedPoints = 0,
  hasExistingDoc?: boolean
): Promise<void> {
  const id = dbCompletionId(teamId, taskId);
  const path = `mentorCompletions/${id}`;
  const ref = doc(db, 'mentorCompletions', id);

  if (nextCount <= 0) {
    try {
      await deleteDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
    return;
  }

  const safeCount = Math.min(10000, Math.max(1, Math.trunc(nextCount)));
  const safeAwarded =
    typeof nextAwardedPoints === 'number' && nextAwardedPoints > 0
      ? Math.min(1000000, Math.trunc(nextAwardedPoints))
      : 0;

  const createPayload = {
    id,
    teamId,
    taskId,
    count: safeCount,
    awardedPoints: safeAwarded,
    publicVisible: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const updatePayload = {
    count: safeCount,
    awardedPoints: safeAwarded,
    updatedAt: serverTimestamp(),
  };

  try {
    if (hasExistingDoc === true) {
      try {
        await updateDoc(ref, updatePayload);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('not-found') || msg.includes('No document to update')) {
          await setDoc(ref, createPayload);
        } else {
          throw err;
        }
      }
    } else if (hasExistingDoc === false) {
      try {
        await setDoc(ref, createPayload);
      } catch (err) {
        try {
          await updateDoc(ref, updatePayload);
        } catch {
          throw err;
        }
      }
    } else {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, updatePayload);
      } else {
        await setDoc(ref, createPayload);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetAllInDb(data: TrackerData): Promise<void> {
  const refs: ReturnType<typeof doc>[] = [];
  for (const [memberId, taskIds] of Object.entries(data.completions)) {
    for (const taskId of taskIds) {
      refs.push(doc(db, 'completions', dbCompletionId(memberId, taskId)));
    }
  }
  for (const [teamId, taskIds] of Object.entries(data.mentorCompletions ?? {})) {
    for (const taskId of taskIds) {
      refs.push(doc(db, 'mentorCompletions', dbCompletionId(teamId, taskId)));
    }
  }
  for (const member of data.members) {
    refs.push(doc(db, 'members', member.id));
  }
  for (const task of data.tasks) {
    refs.push(doc(db, 'tasks', task.id));
  }
  for (const team of data.teams) {
    refs.push(doc(db, 'teams', team.id));
  }

  try {
    await commitChunkedDeletes(refs);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'reset-all');
  }
}

export async function loadSampleDataInDb(): Promise<void> {
  const sample = getSampleData();
  const teamIdMap = new Map<string, string>();
  const memberIdMap = new Map<string, string>();
  const taskIdMap = new Map<string, string>();

  for (const team of sample.teams) {
    teamIdMap.set(team.id, createId('team'));
  }
  for (const member of sample.members) {
    memberIdMap.set(member.id, createId('mem'));
  }
  for (const task of sample.tasks) {
    taskIdMap.set(task.id, createId('task'));
  }

  try {
    // Batch 1: Parent teams and tasks
    const batch1 = writeBatch(db);
    for (const team of sample.teams) {
      const id = teamIdMap.get(team.id)!;
      batch1.set(doc(db, 'teams', id), {
        id,
        name: team.name,
        mentorName: sanitizeText(team.mentorName ?? '', 80),
        mentorNote: sanitizeText(team.mentorNote ?? '', 240),
        mentorPoints: 0,
        publicVisible: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const task of sample.tasks) {
      const id = taskIdMap.get(task.id)!;
      batch1.set(doc(db, 'tasks', id), {
        id,
        name: task.name,
        points: task.points,
        pointsMode: task.pointsMode ?? 'fixed',
        publicVisible: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();

    // Batch 2: Members and completions referencing committed teams & tasks
    const batch2 = writeBatch(db);
    for (const member of sample.members) {
      const id = memberIdMap.get(member.id)!;
      const mappedTeamId = teamIdMap.get(member.teamId)!;
      batch2.set(doc(db, 'members', id), {
        id,
        name: member.name,
        teamId: mappedTeamId,
        publicVisible: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const [oldMemberId, oldTaskIds] of Object.entries(sample.completions)) {
      const mappedMemberId = memberIdMap.get(oldMemberId);
      if (!mappedMemberId) continue;
      for (const oldTaskId of oldTaskIds) {
        const mappedTaskId = taskIdMap.get(oldTaskId);
        if (!mappedTaskId) continue;
        const compId = dbCompletionId(mappedMemberId, mappedTaskId);
        const customPts =
          sample.awardedPoints?.[`${oldMemberId}:${oldTaskId}`] ?? 0;
        batch2.set(doc(db, 'completions', compId), {
          id: compId,
          memberId: mappedMemberId,
          taskId: mappedTaskId,
          count: 1,
          awardedPoints: customPts,
          publicVisible: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'load-sample');
  }
}
