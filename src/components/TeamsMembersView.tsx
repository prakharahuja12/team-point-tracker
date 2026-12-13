import { FormEvent, useState } from 'react';
import {
  Check,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { LABELS, formatBi } from '../labels';
import { getCompletionCount, getMemberPoints } from '../storage';
import { Member, Team, TrackerData } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { TeamCrest } from './TeamCrest';

interface TeamsMembersViewProps {
  data: TrackerData;
  showHindi: boolean;
  isAdmin: boolean;
  onAddTeam: (name: string, mentorName?: string) => void;
  onEditTeamName: (teamId: string, name: string) => void;
  onUpdateTeamMentor: (
    teamId: string,
    mentorName: string,
    mentorNote: string
  ) => void;
  onDeleteTeam: (teamId: string) => void;
  onAddMember: (name: string, teamId: string) => void;
  onEditMember: (memberId: string, name: string, teamId: string) => void;
  onDeleteMember: (memberId: string) => void;
  onLoadSample: () => void;
}

export function TeamsMembersView({
  data,
  showHindi,
  isAdmin,
  onAddTeam,
  onEditTeamName,
  onUpdateTeamMentor,
  onDeleteTeam,
  onAddMember,
  onEditMember,
  onDeleteMember,
  onLoadSample,
}: TeamsMembersViewProps) {
  const [teamName, setTeamName] = useState('');
  const [teamMentorName, setTeamMentorName] = useState('');
  const [teamError, setTeamError] = useState('');

  const [memberName, setMemberName] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [memberError, setMemberError] = useState('');

  const [teamActiveTab, setTeamActiveTab] = useState<
    Record<string, 'members' | 'mentor'>
  >({});
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editTeamName, setEditTeamName] = useState('');
  const [editTeamError, setEditTeamError] = useState('');

  const [editingMentorTeamId, setEditingMentorTeamId] = useState<string | null>(
    null
  );
  const [editMentorName, setEditMentorName] = useState('');
  const [editMentorNote, setEditMentorNote] = useState('');

  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editTeamId, setEditTeamId] = useState('');
  const [editError, setEditError] = useState('');

  const [pendingDeleteTeam, setPendingDeleteTeam] = useState<Team | null>(null);
  const [pendingDeleteMember, setPendingDeleteMember] = useState<Member | null>(null);

  const effectiveTeamId =
    selectedTeamId && data.teams.some((t) => t.id === selectedTeamId)
      ? selectedTeamId
      : (data.teams[0]?.id ?? '');

  const handleTeamSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = teamName.trim();
    if (!trimmed) {
      setTeamError('Please enter a team name.');
      return;
    }
    const duplicate = data.teams.some(
      (t) => t.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setTeamError('A team with this name already exists.');
      return;
    }
    onAddTeam(trimmed, teamMentorName.trim());
    setTeamName('');
    setTeamMentorName('');
    setTeamError('');
  };

  const startEditingTeam = (team: Team) => {
    setEditingTeamId(team.id);
    setEditTeamName(team.name);
    setEditTeamError('');
  };

  const saveTeamEdit = (teamId: string) => {
    const trimmed = editTeamName.trim();
    if (!trimmed) {
      setEditTeamError('Team name cannot be empty.');
      return;
    }
    const duplicate = data.teams.some(
      (t) => t.id !== teamId && t.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setEditTeamError('A team with this name already exists.');
      return;
    }
    onEditTeamName(teamId, trimmed);
    setEditingTeamId(null);
    setEditTeamError('');
  };

  const cancelTeamEdit = () => {
    setEditingTeamId(null);
    setEditTeamError('');
  };

  const startEditingMentor = (team: Team) => {
    setEditingMentorTeamId(team.id);
    setEditMentorName(team.mentorName ?? '');
    setEditMentorNote(team.mentorNote ?? '');
  };

  const saveMentorEdit = (teamId: string) => {
    onUpdateTeamMentor(teamId, editMentorName.trim(), editMentorNote.trim());
    setEditingMentorTeamId(null);
  };

  const handleMemberSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = memberName.trim();
    if (!effectiveTeamId) {
      setMemberError('Please add a team first.');
      return;
    }
    if (!trimmed) {
      setMemberError('Please enter a member name.');
      return;
    }
    onAddMember(trimmed, effectiveTeamId);
    setMemberName('');
    setMemberError('');
  };

  const startEditingMember = (member: Member) => {
    setEditingMemberId(member.id);
    setEditName(member.name);
    setEditTeamId(member.teamId);
    setEditError('');
  };

  const saveMemberEdit = (memberId: string) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError('Member name cannot be empty.');
      return;
    }
    if (!editTeamId) {
      setEditError('Please select a team.');
      return;
    }
    onEditMember(memberId, trimmed, editTeamId);
    setEditingMemberId(null);
    setEditError('');
  };

  const cancelMemberEdit = () => {
    setEditingMemberId(null);
    setEditError('');
  };

  return (
    <div className="space-y-8 text-left">
      {/* Forms Row: Add Team & Add Member (Admin Only) */}
      {isAdmin && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Add Team Card */}
          <section className="glass-panel rounded-2xl p-4 sm:p-6">
            <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
              {formatBi(LABELS.teamsSection.addTeam, showHindi)}
            </h2>
            <form onSubmit={handleTeamSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-team-name"
                    className="block text-sm font-medium text-slate-600 dark:text-slate-400"
                  >
                    {formatBi(LABELS.teamsSection.teamName, showHindi)}
                  </label>
                  <input
                    id="new-team-name"
                    type="text"
                    value={teamName}
                    onChange={(e) => {
                      setTeamName(e.target.value);
                      if (teamError) setTeamError('');
                    }}
                    placeholder={LABELS.teamsSection.teamPlaceholder.en}
                    className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-team-mentor"
                    className="block text-sm font-medium text-slate-600 dark:text-slate-400"
                  >
                    {formatBi(LABELS.teamsSection.mentorName, showHindi)}
                  </label>
                  <input
                    id="new-team-mentor"
                    type="text"
                    value={teamMentorName}
                    onChange={(e) => setTeamMentorName(e.target.value)}
                    placeholder={LABELS.teamsSection.mentorPlaceholder.en}
                    className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
                  />
                </div>
              </div>
              {teamError && (
                <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                  {teamError}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:w-auto whitespace-nowrap"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{LABELS.teamsSection.addTeam.en}</span>
              </button>
            </form>
          </section>

          {/* Add Member Card */}
          <section className="glass-panel rounded-2xl p-4 sm:p-6">
            <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
              {formatBi(LABELS.membersSection.addMember, showHindi)}
            </h2>
            {data.teams.length === 0 ? (
              <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                {formatBi(LABELS.membersSection.needTeamFirst, showHindi)}
              </p>
            ) : (
              <form onSubmit={handleMemberSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-member-name"
                      className="block text-sm font-medium text-slate-600 dark:text-slate-400"
                    >
                      {formatBi(LABELS.membersSection.memberName, showHindi)}
                    </label>
                    <input
                      id="new-member-name"
                      type="text"
                      value={memberName}
                      onChange={(e) => {
                        setMemberName(e.target.value);
                        if (memberError) setMemberError('');
                      }}
                      placeholder={LABELS.membersSection.memberPlaceholder.en}
                      className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-member-team"
                      className="block text-sm font-medium text-slate-600 dark:text-slate-400"
                    >
                      {formatBi(LABELS.membersSection.selectTeam, showHindi)}
                    </label>
                    <select
                      id="new-member-team"
                      value={effectiveTeamId}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      className="glass-input mt-1.5 block min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base"
                    >
                      {data.teams.map((team) => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {memberError && (
                  <p className="text-sm font-medium text-red-600 dark:text-red-400" role="alert">
                    {memberError}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:shadow-sky-500/20 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 sm:w-auto whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{LABELS.membersSection.addMember.en}</span>
                </button>
              </form>
            )}
          </section>
        </div>
      )}

      {/* Teams & Members Roster */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
            {formatBi(LABELS.tabs.teams, showHindi)}
          </h2>
          <p className="font-mono text-sm text-slate-600 tabular-nums dark:text-slate-400">
            {data.teams.length} {data.teams.length === 1 ? 'team' : 'teams'}
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            {data.members.length} {data.members.length === 1 ? 'member' : 'members'}
          </p>
        </div>

        {data.teams.length === 0 ? (
          <div className="glass-panel rounded-2xl p-6 text-left">
            <p className="text-base text-slate-600 dark:text-slate-400">
              {formatBi(LABELS.teamsSection.noTeams, showHindi)}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={onLoadSample}
                className="glass-button-secondary mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
              >
                {LABELS.actions.loadSample.en}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {data.teams.map((team) => {
              const teamMembers = data.members.filter((m) => m.teamId === team.id);
              const teamPoints = teamMembers.reduce(
                (sum, m) =>
                  sum +
                  getMemberPoints(
                    m.id,
                    data.tasks,
                    data.completions,
                    data.awardedPoints,
                    data.completionCounts
                  ),
                0
              );

              const activeTeamPanel = teamActiveTab[team.id] ?? 'members';
              const hasMentor = Boolean(team.mentorName?.trim());
              const isEditingThisTeam = isAdmin && editingTeamId === team.id;
              const isEditingThisMentor = isAdmin && editingMentorTeamId === team.id;

              return (
                <div
                  key={team.id}
                  className="glass-panel overflow-hidden rounded-2xl"
                >
                  {/* Team Header Bar */}
                  <div className="border-b border-slate-200/75 bg-white/45 px-4 py-3.5 dark:border-white/10 dark:bg-white/[0.04] sm:px-5 sm:py-4">
                    {isEditingThisTeam ? (
                      <div className="space-y-3">
                        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <TeamCrest
                              name={editTeamName.trim() || team.name}
                              size="md"
                            />
                            <input
                              type="text"
                              autoFocus
                              value={editTeamName}
                              onChange={(e) => {
                                setEditTeamName(e.target.value);
                                if (editTeamError) setEditTeamError('');
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  saveTeamEdit(team.id);
                                } else if (e.key === 'Escape') {
                                  e.preventDefault();
                                  cancelTeamEdit();
                                }
                              }}
                              aria-label="Edit team name"
                              placeholder={LABELS.teamsSection.teamPlaceholder.en}
                              className="glass-input min-h-[44px] w-full rounded-xl px-3.5 py-2 text-base font-semibold"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center shrink-0">
                            <button
                              type="button"
                              onClick={() => saveTeamEdit(team.id)}
                              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                            >
                              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{LABELS.actions.save.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelTeamEdit}
                              className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 whitespace-nowrap"
                            >
                              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{LABELS.actions.cancel.en}</span>
                            </button>
                          </div>
                        </div>
                        {editTeamError && (
                          <p
                            className="text-sm font-medium text-red-600 dark:text-red-400"
                            role="alert"
                          >
                            {editTeamError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
                        <div className="flex min-w-0 items-center gap-3.5">
                          <TeamCrest name={team.name} size="md" />
                          <div className="min-w-0">
                            <h3 className="truncate font-[var(--font-display)] text-2xl font-bold tracking-wide text-slate-900 dark:text-slate-50">
                              {team.name}
                            </h3>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-slate-600 tabular-nums dark:text-slate-400">
                              <span>
                                {teamMembers.length}{' '}
                                {teamMembers.length === 1 ? 'member' : 'members'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono font-semibold text-blue-700 dark:text-sky-300">
                                {teamPoints} {LABELS.actions.pts.en}
                              </span>
                              {hasMentor && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                                    Mentor: {team.mentorName?.trim()}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                        {isAdmin && (
                          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditingTeam(team)}
                              className="glass-button-secondary inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium hover:border-blue-300 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:border-sky-400/50 dark:hover:text-sky-300 dark:focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
                            >
                              <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>{LABELS.actions.edit.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteTeam(team)}
                              className="glass-button-secondary inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
                            >
                              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{LABELS.teamsSection.deleteTeam.en}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Per-Team Tabs: Members | Mentor */}
                  <div
                    role="tablist"
                    aria-label={`${team.name} sections`}
                    className="flex border-b border-slate-200/75 bg-white/30 px-4 dark:border-white/10 dark:bg-white/[0.02] sm:px-5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTeamPanel === 'members'}
                      onClick={() =>
                        setTeamActiveTab((prev) => ({
                          ...prev,
                          [team.id]: 'members',
                        }))
                      }
                      className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition-colors duration-150 whitespace-nowrap ${
                        activeTeamPanel === 'members'
                          ? 'border-blue-600 text-blue-700 dark:border-sky-400 dark:text-sky-300'
                          : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {formatBi(LABELS.membersSection.heading, showHindi)} (
                        {teamMembers.length})
                      </span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTeamPanel === 'mentor'}
                      onClick={() =>
                        setTeamActiveTab((prev) => ({
                          ...prev,
                          [team.id]: 'mentor',
                        }))
                      }
                      className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition-colors duration-150 whitespace-nowrap ${
                        activeTeamPanel === 'mentor'
                          ? 'border-blue-600 text-blue-700 dark:border-sky-400 dark:text-sky-300'
                          : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                      }`}
                    >
                      <GraduationCap
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{formatBi(LABELS.teamsSection.mentorTab, showHindi)}</span>
                    </button>
                  </div>

                  {/* Team Panel Content */}
                  <div key={activeTeamPanel} className="animate-panel-reveal">
                    {activeTeamPanel === 'mentor' ? (
                      <div className="bg-white/25 p-4 dark:bg-white/[0.015] sm:p-5">
                        {isEditingThisMentor ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label
                                  htmlFor={`edit-mentor-name-${team.id}`}
                                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                                >
                                  {formatBi(LABELS.teamsSection.mentorName, showHindi)}
                                </label>
                                <input
                                  id={`edit-mentor-name-${team.id}`}
                                  type="text"
                                  value={editMentorName}
                                  onChange={(e) => setEditMentorName(e.target.value)}
                                  placeholder={LABELS.teamsSection.mentorPlaceholder.en}
                                  className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-base sm:text-sm"
                                />
                              </div>
                              <div>
                                <label
                                  htmlFor={`edit-mentor-note-${team.id}`}
                                  className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                                >
                                  {formatBi(LABELS.teamsSection.mentorNote, showHindi)}
                                </label>
                                <input
                                  id={`edit-mentor-note-${team.id}`}
                                  type="text"
                                  value={editMentorNote}
                                  onChange={(e) => setEditMentorNote(e.target.value)}
                                  placeholder={
                                    LABELS.teamsSection.mentorNotePlaceholder.en
                                  }
                                  className="glass-input mt-1 min-h-[44px] w-full rounded-xl px-3 py-2 text-base sm:text-sm"
                                />
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => saveMentorEdit(team.id)}
                                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                              >
                                <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{LABELS.actions.save.en}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingMentorTeamId(null)}
                                className="glass-button-secondary inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap"
                              >
                                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{LABELS.actions.cancel.en}</span>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/90 bg-white/80 shadow-xs dark:border-white/15 dark:bg-white/10">
                                <GraduationCap
                                  className={`h-5 w-5 ${
                                    hasMentor
                                      ? 'text-blue-600 dark:text-sky-400'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                  aria-hidden="true"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold tracking-wider text-slate-500 dark:text-slate-400">
                                  {formatBi(LABELS.teamsSection.mentorName, showHindi)}
                                </p>
                                {hasMentor ? (
                                  <>
                                    <p className="mt-0.5 text-lg font-semibold text-slate-900 dark:text-slate-50">
                                      {team.mentorName?.trim()}
                                    </p>
                                    {team.mentorNote?.trim() && (
                                      <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                                        {team.mentorNote.trim()}
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                                    {formatBi(LABELS.teamsSection.noMentor, showHindi)}
                                  </p>
                                )}
                              </div>
                            </div>

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => startEditingMentor(team)}
                                className="glass-button-secondary inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium hover:border-blue-300 hover:text-blue-700 dark:hover:border-sky-400/50 dark:hover:text-sky-300 sm:w-auto whitespace-nowrap shrink-0"
                              >
                                <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {hasMentor
                                    ? formatBi(LABELS.teamsSection.editMentor, showHindi)
                                    : formatBi(LABELS.teamsSection.assignMentor, showHindi)}
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ) : teamMembers.length === 0 ? (
                      <div className="px-4 py-5 text-sm text-slate-600 dark:text-slate-400 sm:px-5">
                        {formatBi(LABELS.membersSection.noMembers, showHindi)}
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-200/70 dark:divide-white/10">
                        {teamMembers.map((member) => {
                          const points = getMemberPoints(
                            member.id,
                            data.tasks,
                            data.completions,
                            data.awardedPoints,
                            data.completionCounts
                          );
                          const completedCount = (data.completions[member.id] ?? []).reduce(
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
                          const isEditing = isAdmin && editingMemberId === member.id;

                          return (
                            <li
                              key={member.id}
                              className="bg-white/25 px-4 py-3.5 transition-colors duration-150 hover:bg-white/50 dark:bg-white/[0.015] dark:hover:bg-white/[0.05] sm:px-5"
                            >
                              {isEditing ? (
                                <div className="space-y-3">
                                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <input
                                      type="text"
                                      value={editName}
                                      onChange={(e) => {
                                        setEditName(e.target.value);
                                        if (editError) setEditError('');
                                      }}
                                      aria-label="Edit member name"
                                      className="glass-input min-h-[44px] w-full rounded-xl px-3 py-2 text-sm"
                                    />
                                    <select
                                      value={editTeamId}
                                      onChange={(e) => setEditTeamId(e.target.value)}
                                      aria-label="Edit member team"
                                      className="glass-input min-h-[44px] w-full rounded-xl px-3 py-2 text-sm"
                                    >
                                      {data.teams.map((t) => (
                                        <option key={t.id} value={t.id}>
                                          {t.name}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  {editError && (
                                    <p
                                      className="text-sm font-medium text-red-600 dark:text-red-400"
                                      role="alert"
                                    >
                                      {editError}
                                    </p>
                                  )}
                                  <div className="flex flex-wrap gap-2">
                                    <button
                                      type="button"
                                      onClick={() => saveMemberEdit(member.id)}
                                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-blue-700 active:scale-[0.98] dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400 whitespace-nowrap"
                                    >
                                      <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>{LABELS.actions.save.en}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={cancelMemberEdit}
                                      className="glass-button-secondary inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap"
                                    >
                                      <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                                      <span>{LABELS.actions.cancel.en}</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="truncate text-base font-semibold text-slate-900 dark:text-slate-50">
                                      {member.name}
                                    </p>
                                    <p className="text-sm text-slate-600 tabular-nums dark:text-slate-400">
                                      <span className="font-mono font-semibold text-blue-700 dark:text-sky-300">
                                        {points} {LABELS.actions.pts.en}
                                      </span>
                                      <span className="mx-2" aria-hidden="true">
                                        ·
                                      </span>
                                      <span>
                                        {completedCount} {LABELS.completionSection.tasksDone.en}
                                      </span>
                                    </p>
                                  </div>

                                  {isAdmin && (
                                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => startEditingMember(member)}
                                        className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-sky-400 sm:min-h-[40px] whitespace-nowrap"
                                      >
                                        <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span>{LABELS.actions.edit.en}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setPendingDeleteMember(member)}
                                        className="glass-button-secondary inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:border-red-300 hover:bg-red-50/90 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:border-red-500/45 dark:hover:bg-red-950/60 dark:hover:text-red-300 dark:focus-visible:outline-sky-400 sm:min-h-[40px] whitespace-nowrap"
                                      >
                                        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                        <span>{LABELS.actions.remove.en}</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        open={pendingDeleteTeam !== null}
        title={
          pendingDeleteTeam
            ? `Delete "${pendingDeleteTeam.name}"?`
            : 'Delete team?'
        }
        description={
          pendingDeleteTeam
            ? `Deleting "${pendingDeleteTeam.name}" will also remove ${
                data.members.filter((m) => m.teamId === pendingDeleteTeam.id).length
              } member(s) in this team and their completed task records.`
            : ''
        }
        confirmLabel={LABELS.teamsSection.deleteTeam.en}
        cancelLabel={LABELS.actions.cancel.en}
        onConfirm={() => {
          if (pendingDeleteTeam) {
            onDeleteTeam(pendingDeleteTeam.id);
          }
          setPendingDeleteTeam(null);
        }}
        onCancel={() => setPendingDeleteTeam(null)}
      />

      <ConfirmModal
        open={pendingDeleteMember !== null}
        title={
          pendingDeleteMember
            ? `Remove "${pendingDeleteMember.name}"?`
            : 'Remove member?'
        }
        description={
          pendingDeleteMember
            ? `This will remove ${pendingDeleteMember.name} and their task points from the leaderboards.`
            : ''
        }
        confirmLabel={LABELS.actions.remove.en}
        cancelLabel={LABELS.actions.cancel.en}
        onConfirm={() => {
          if (pendingDeleteMember) {
            onDeleteMember(pendingDeleteMember.id);
          }
          setPendingDeleteMember(null);
        }}
        onCancel={() => setPendingDeleteMember(null)}
      />
    </div>
  );
}
