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
import { getMemberPoints } from '../storage';
import { Member, Team, TrackerData } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { TeamCrest } from './TeamCrest';

interface TeamsMembersViewProps {
  data: TrackerData;
  showHindi: boolean;
  isAdmin: boolean;
  onAddTeam: (name: string, mentorName?: string) => void;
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
          <section className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-4 sm:p-6">
            <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
              {formatBi(LABELS.teamsSection.addTeam, showHindi)}
            </h2>
            <form onSubmit={handleTeamSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-team-name"
                    className="block text-sm font-medium text-[#8A97B2]"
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
                    className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-team-mentor"
                    className="block text-sm font-medium text-[#8A97B2]"
                  >
                    {formatBi(LABELS.teamsSection.mentorName, showHindi)}
                  </label>
                  <input
                    id="new-team-mentor"
                    type="text"
                    value={teamMentorName}
                    onChange={(e) => setTeamMentorName(e.target.value)}
                    placeholder={LABELS.teamsSection.mentorPlaceholder.en}
                    className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none"
                  />
                </div>
              </div>
              {teamError && (
                <p className="text-sm text-[#F87171]" role="alert">
                  {teamError}
                </p>
              )}
              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:w-auto whitespace-nowrap"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{LABELS.teamsSection.addTeam.en}</span>
              </button>
            </form>
          </section>

          {/* Add Member Card */}
          <section className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-4 sm:p-6">
            <h2 className="font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
              {formatBi(LABELS.membersSection.addMember, showHindi)}
            </h2>
            {data.teams.length === 0 ? (
              <p className="mt-4 text-sm text-[#8A97B2]">
                {formatBi(LABELS.membersSection.needTeamFirst, showHindi)}
              </p>
            ) : (
              <form onSubmit={handleMemberSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="new-member-name"
                      className="block text-sm font-medium text-[#8A97B2]"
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
                      className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="new-member-team"
                      className="block text-sm font-medium text-[#8A97B2]"
                    >
                      {formatBi(LABELS.membersSection.selectTeam, showHindi)}
                    </label>
                    <select
                      id="new-member-team"
                      value={effectiveTeamId}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      className="mt-1.5 block min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-base text-[#F2F5FA] focus:border-[#C6F432] focus:outline-none"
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
                  <p className="text-sm text-[#F87171]" role="alert">
                    {memberError}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#C6F432] px-5 py-2.5 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:w-auto whitespace-nowrap"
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
          <h2 className="font-[var(--font-display)] text-3xl font-bold tracking-wide text-[#F2F5FA]">
            {formatBi(LABELS.tabs.teams, showHindi)}
          </h2>
          <p className="font-mono text-sm text-[#8A97B2] tabular-nums">
            {data.teams.length} {data.teams.length === 1 ? 'team' : 'teams'}
            <span className="mx-2" aria-hidden="true">
              ·
            </span>
            {data.members.length} {data.members.length === 1 ? 'member' : 'members'}
          </p>
        </div>

        {data.teams.length === 0 ? (
          <div className="rounded-[8px] border border-[#1F2D4A] bg-[#111C33] p-6 text-left">
            <p className="text-base text-[#8A97B2]">
              {formatBi(LABELS.teamsSection.noTeams, showHindi)}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={onLoadSample}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap"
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
                    data.awardedPoints
                  ),
                0
              );

              const activeTeamPanel = teamActiveTab[team.id] ?? 'members';
              const hasMentor = Boolean(team.mentorName?.trim());
              const isEditingThisMentor = isAdmin && editingMentorTeamId === team.id;

              return (
                <div
                  key={team.id}
                  className="overflow-hidden rounded-[8px] border border-[#1F2D4A] bg-[#111C33]"
                >
                  {/* Team Header Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F2D4A] bg-[#0E182B] px-4 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <TeamCrest name={team.name} size="md" />
                      <div className="min-w-0">
                        <h3 className="truncate font-[var(--font-display)] text-2xl font-bold tracking-wide text-[#F2F5FA]">
                          {team.name}
                        </h3>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-[#8A97B2] tabular-nums">
                          <span>
                            {teamMembers.length}{' '}
                            {teamMembers.length === 1 ? 'member' : 'members'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono font-semibold text-[#C6F432]">
                            {teamPoints} {LABELS.actions.pts.en}
                          </span>
                          {hasMentor && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate text-[#F2F5FA]">
                                Mentor: {team.mentorName?.trim()}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setPendingDeleteTeam(team)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-medium text-[#8A97B2] hover:border-[#DC2626] hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{LABELS.teamsSection.deleteTeam.en}</span>
                      </button>
                    )}
                  </div>

                  {/* Per-Team Tabs: Members | Mentor */}
                  <div
                    role="tablist"
                    aria-label={`${team.name} sections`}
                    className="flex border-b border-[#1F2D4A] bg-[#0E182B]/60 px-4 sm:px-5"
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
                      className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold whitespace-nowrap ${
                        activeTeamPanel === 'members'
                          ? 'border-[#C6F432] text-[#C6F432]'
                          : 'border-transparent text-[#8A97B2] hover:text-[#F2F5FA]'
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
                      className={`inline-flex min-h-[42px] items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold whitespace-nowrap ${
                        activeTeamPanel === 'mentor'
                          ? 'border-[#C6F432] text-[#C6F432]'
                          : 'border-transparent text-[#8A97B2] hover:text-[#F2F5FA]'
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
                  {activeTeamPanel === 'mentor' ? (
                    <div className="bg-[#111C33] p-4 sm:p-5">
                      {isEditingThisMentor ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label
                                htmlFor={`edit-mentor-name-${team.id}`}
                                className="block text-xs font-medium text-[#8A97B2]"
                              >
                                {formatBi(LABELS.teamsSection.mentorName, showHindi)}
                              </label>
                              <input
                                id={`edit-mentor-name-${team.id}`}
                                type="text"
                                value={editMentorName}
                                onChange={(e) => setEditMentorName(e.target.value)}
                                placeholder={LABELS.teamsSection.mentorPlaceholder.en}
                                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none sm:text-sm"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor={`edit-mentor-note-${team.id}`}
                                className="block text-xs font-medium text-[#8A97B2]"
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
                                className="mt-1 min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-base text-[#F2F5FA] placeholder:text-[#8A97B2]/60 focus:border-[#C6F432] focus:outline-none sm:text-sm"
                              />
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => saveMentorEdit(team.id)}
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] whitespace-nowrap"
                            >
                              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{LABELS.actions.save.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMentorTeamId(null)}
                              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] whitespace-nowrap"
                            >
                              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{LABELS.actions.cancel.en}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#1F2D4A] bg-[#0B1426]">
                              <GraduationCap
                                className={`h-5 w-5 ${
                                  hasMentor ? 'text-[#C6F432]' : 'text-[#8A97B2]'
                                }`}
                                aria-hidden="true"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold tracking-wider text-[#8A97B2]">
                                {formatBi(LABELS.teamsSection.mentorName, showHindi)}
                              </p>
                              {hasMentor ? (
                                <>
                                  <p className="mt-0.5 text-lg font-semibold text-[#F2F5FA]">
                                    {team.mentorName?.trim()}
                                  </p>
                                  {team.mentorNote?.trim() && (
                                    <p className="mt-0.5 text-sm text-[#8A97B2]">
                                      {team.mentorNote.trim()}
                                    </p>
                                  )}
                                </>
                              ) : (
                                <p className="mt-0.5 text-sm text-[#8A97B2]">
                                  {formatBi(LABELS.teamsSection.noMentor, showHindi)}
                                </p>
                              )}
                            </div>
                          </div>

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => startEditingMentor(team)}
                              className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#C6F432] hover:text-[#C6F432] sm:w-auto whitespace-nowrap shrink-0"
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
                    <div className="px-4 py-5 text-sm text-[#8A97B2] sm:px-5">
                      {formatBi(LABELS.membersSection.noMembers, showHindi)}
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#1F2D4A]">
                      {teamMembers.map((member) => {
                        const points = getMemberPoints(
                          member.id,
                          data.tasks,
                          data.completions,
                          data.awardedPoints
                        );
                        const completedCount = (data.completions[member.id] ?? []).length;
                        const isEditing = isAdmin && editingMemberId === member.id;

                        return (
                          <li key={member.id} className="bg-[#111C33] px-4 py-3.5 sm:px-5">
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
                                    className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-sm text-[#F2F5FA] focus:border-[#C6F432] focus:outline-none"
                                  />
                                  <select
                                    value={editTeamId}
                                    onChange={(e) => setEditTeamId(e.target.value)}
                                    aria-label="Edit member team"
                                    className="min-h-[44px] w-full rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3 py-2 text-sm text-[#F2F5FA] focus:border-[#C6F432] focus:outline-none"
                                  >
                                    {data.teams.map((t) => (
                                      <option key={t.id} value={t.id}>
                                        {t.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                {editError && (
                                  <p className="text-sm text-[#F87171]" role="alert">
                                    {editError}
                                  </p>
                                )}
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => saveMemberEdit(member.id)}
                                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#C6F432] px-4 py-2 text-sm font-semibold text-[#0B1426] hover:bg-[#B6E424] whitespace-nowrap"
                                  >
                                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>{LABELS.actions.save.en}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={cancelMemberEdit}
                                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-4 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] whitespace-nowrap"
                                  >
                                    <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                                    <span>{LABELS.actions.cancel.en}</span>
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="truncate text-base font-semibold text-[#F2F5FA]">
                                    {member.name}
                                  </p>
                                  <p className="text-sm text-[#8A97B2] tabular-nums">
                                    <span className="font-mono font-semibold text-[#C6F432]">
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
                                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-medium text-[#F2F5FA] hover:border-[#8A97B2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:min-h-[40px] whitespace-nowrap"
                                    >
                                      <Pencil className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                      <span>{LABELS.actions.edit.en}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingDeleteMember(member)}
                                      className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] border border-[#1F2D4A] bg-[#0B1426] px-3.5 py-2 text-sm font-medium text-[#8A97B2] hover:border-[#DC2626] hover:text-[#F87171] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C6F432] sm:min-h-[40px] whitespace-nowrap"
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
