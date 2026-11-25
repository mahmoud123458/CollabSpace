import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Crown,
  Trash2,
  Edit,
  UserPlus,
  FolderKanban,
  CheckCircle2,
  X,
  ExternalLink,
  Shield,
} from 'lucide-react';
import { api } from '../../services/api';
import { Team, TeamMember, TeamRoleOption, User } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';

export const TeamsPage: React.FC = () => {
  const { isPM, isAdmin } = useAuth();
  const { success, error } = useToast();

  const [teams, setTeams] = useState<Team[]>([]);
  const [roleOptions, setRoleOptions] = useState<TeamRoleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Selected team for details drawer
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);

  // Create Team Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [savingTeam, setSavingTeam] = useState(false);
  const [teamForm, setTeamForm] = useState({
    name: '',
    description: '',
  });

  // Assign Member Modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [assignForm, setAssignForm] = useState({
    user_id: 0,
    role_in_team: 'Member',
  });

  const fetchTeams = async () => {
    try {
      setLoading(true);
      const res = await api.getTeams({ search, per_page: 50 });
      if (res?.data) {
        setTeams(Array.isArray(res.data) ? res.data : res.data.items || res.data.data || []);
      }
    } catch (err: any) {
      error(err.message || 'Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, [search]);

  useEffect(() => {
    api.getTeamRoles().then(res => {
      if (res?.data?.roles) {
        setRoleOptions(res.data.roles);
      }
    }).catch(() => {});
  }, []);

  const handleOpenTeamDetails = async (team: Team) => {
    try {
      const res = await api.getTeamDetails(team.id);
      if (res?.data) {
        setSelectedTeam(res.data);
      } else {
        setSelectedTeam(team);
      }
    } catch {
      setSelectedTeam(team);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamForm.name.trim()) return;

    try {
      setSavingTeam(true);
      await api.createTeam(teamForm);
      success('Team created successfully!');
      setCreateModalOpen(false);
      setTeamForm({ name: '', description: '' });
      fetchTeams();
    } catch (err: any) {
      error(err.message || 'Failed to create team');
    } finally {
      setSavingTeam(false);
    }
  };

  const handleOpenAssignMember = async () => {
    try {
      const res = await api.getUsers({ per_page: 100 });
      if (res?.data) {
        const list = Array.isArray(res.data) ? res.data : res.data.data || [];
        setAllUsers(list);
        if (list.length > 0) {
          setAssignForm({ user_id: list[0].id, role_in_team: 'Member' });
        }
      }
      setAssignModalOpen(true);
    } catch {
      setAssignModalOpen(true);
    }
  };

  const handleAssignMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !assignForm.user_id) return;

    try {
      await api.assignTeamMembers(selectedTeam.id, [
        { user_id: assignForm.user_id, role_in_team: assignForm.role_in_team },
      ]);
      success('Member assigned to team!');
      setAssignModalOpen(false);
      handleOpenTeamDetails(selectedTeam);
      fetchTeams();
    } catch (err: any) {
      error(err.message || 'Failed to assign member');
    }
  };

  const handleRemoveMember = async (userId: number) => {
    if (!selectedTeam || !confirm('Remove member from this team?')) return;
    try {
      await api.removeTeamMember(selectedTeam.id, userId);
      success('Member removed');
      handleOpenTeamDetails(selectedTeam);
      fetchTeams();
    } catch (err: any) {
      error(err.message || 'Failed to remove member');
    }
  };

  const handleDeleteTeam = async (teamId: number) => {
    if (!confirm('Are you sure you want to delete this team?')) return;
    try {
      await api.deleteTeam(teamId);
      success('Team deleted successfully');
      setSelectedTeam(null);
      fetchTeams();
    } catch (err: any) {
      error(err.message || 'Failed to delete team');
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-7 h-7 text-brand-600" />
            <span>Workspace Teams & Roster</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Organize engineering squads, leadership roles, and cross-functional team delivery
          </p>
        </div>

        {isPM && (
          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all flex items-center gap-2 self-start sm:self-auto hover:scale-105"
          >
            <Plus className="w-4 h-4" />
            <span>New Team</span>
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search teams by name or description..."
          className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-brand-500 shadow-sm"
        />
      </div>

      {/* Teams Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-56 bg-slate-200 dark:bg-slate-800 rounded-3xl animate-pulse" />
          ))}
        </div>
      ) : teams.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <Users className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="font-bold text-base text-slate-700 dark:text-slate-300">No teams found</h3>
          <p className="text-xs text-slate-400 mt-1">Create a team to group workspace members.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {teams.map(team => (
            <div
              key={team.id}
              className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-600 text-white flex items-center justify-center font-extrabold text-sm shadow-md shadow-brand-500/20">
                    {team.name.charAt(0)}
                  </div>
                  {isAdmin && (
                    <button
                      onClick={() => handleDeleteTeam(team.id)}
                      className="p-1.5 rounded-lg text-slate-300 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete Team"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <h3 className="font-extrabold text-base text-slate-900 dark:text-white line-clamp-1">
                  {team.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 min-h-[32px]">
                  {team.description || 'Specialized delivery squad for core initiatives.'}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <div className="flex items-center gap-4 text-slate-500 font-semibold">
                  <span>{team.members_count ?? team.members?.length ?? 0} members</span>
                  <span>{team.projects_count ?? 0} projects</span>
                </div>

                <button
                  onClick={() => handleOpenTeamDetails(team)}
                  className="font-bold text-brand-600 dark:text-brand-400 hover:underline"
                >
                  View Roster →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Team Details Drawer */}
      {selectedTeam && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-300">
            {/* Drawer Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">
                  {selectedTeam.name}
                </h3>
                <p className="text-xs text-slate-400">Team Directory & Assigned Roles</p>
              </div>
              <button
                onClick={() => setSelectedTeam(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Description & Add Member Trigger */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                {selectedTeam.members?.length || 0} active members
              </span>
              {isPM && (
                <button
                  onClick={handleOpenAssignMember}
                  className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Assign Member</span>
                </button>
              )}
            </div>

            {/* Members List */}
            <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100 dark:divide-slate-800">
              {(!selectedTeam.members || selectedTeam.members.length === 0) ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  No members assigned to this team yet.
                </div>
              ) : (
                selectedTeam.members.map(m => (
                  <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative">
                        <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 font-bold text-xs flex items-center justify-center overflow-hidden">
                          {m.avatar_url ? (
                            <img src={m.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            m.name.charAt(0)
                          )}
                        </div>
                        {m.is_leader && (
                          <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 text-amber-950 flex items-center justify-center">
                            <Crown className="w-2 h-2" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 dark:text-white truncate">{m.name}</p>
                        <p className="text-[11px] text-brand-600 dark:text-brand-400 font-medium truncate">{m.role_in_team}</p>
                      </div>
                    </div>

                    {isPM && (
                      <button
                        onClick={() => handleRemoveMember(m.user_id || m.id)}
                        className="p-1 text-slate-300 hover:text-rose-600 transition-colors"
                        title="Remove Member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Team Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-4">
              Create New Team
            </h3>

            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Team Name *
                </label>
                <input
                  type="text"
                  required
                  value={teamForm.name}
                  onChange={e => setTeamForm({ ...teamForm, name: e.target.value })}
                  placeholder="e.g. Frontend Core, AI Research Squad"
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={teamForm.description}
                  onChange={e => setTeamForm({ ...teamForm, description: e.target.value })}
                  placeholder="Objectives and squad scope..."
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-brand-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTeam}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-md disabled:opacity-50"
                >
                  {savingTeam ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Member Modal */}
      {assignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95">
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-4">
              Assign Member to {selectedTeam?.name}
            </h3>

            <form onSubmit={handleAssignMemberSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  User *
                </label>
                <select
                  required
                  value={assignForm.user_id}
                  onChange={e => setAssignForm({ ...assignForm, user_id: Number(e.target.value) })}
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-brand-500"
                >
                  {allUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Role in Team *
                </label>
                <select
                  required
                  value={assignForm.role_in_team}
                  onChange={e => setAssignForm({ ...assignForm, role_in_team: e.target.value })}
                  className="w-full p-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-brand-500"
                >
                  {roleOptions.map(r => (
                    <option key={r.value} value={r.value}>
                      {r.value} {r.is_leader ? '(Leader)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAssignModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-md"
                >
                  Add Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
