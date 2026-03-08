import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiUsers,
  FiTrash2,
  FiMail,
  FiClock,
  FiAlertCircle,
  FiPlus,
  FiX,
  FiChevronDown,
} from "react-icons/fi";
import {
  getUsers,
  deleteUser,
  getTeams,
  createTeam,
  deleteTeam,
  assignUserTeam,
} from "../services/api";
import { useAuth } from "../context/AuthContext";

const ROLE_STYLES = {
  Admin: "bg-indigo-500/20 text-indigo-300 border border-indigo-500/40",
  Developer: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40",
};

const TEAM_COLORS = [
  "bg-violet-500/20 text-violet-300 border-violet-500/40",
  "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
  "bg-amber-500/20 text-amber-300 border-amber-500/40",
  "bg-rose-500/20 text-rose-300 border-rose-500/40",
  "bg-teal-500/20 text-teal-300 border-teal-500/40",
];

function teamColorClass(teamId) {
  if (!teamId) return "bg-slate-500/20 text-slate-400 border-slate-500/40";
  return TEAM_COLORS[(teamId - 1) % TEAM_COLORS.length];
}

function UserRowSkeleton() {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-4 sm:p-5 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-slate-700/60 shrink-0" />
          <div className="space-y-2 flex-1 min-w-0">
            <div className="h-4 bg-slate-700/60 rounded w-48" />
            <div className="h-3 bg-slate-700/60 rounded w-32" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-7 w-20 bg-slate-700/60 rounded-lg" />
          <div className="h-8 w-32 bg-slate-700/60 rounded-xl" />
          <div className="h-8 w-8 bg-slate-700/60 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(null);
  const [teamLoading, setTeamLoading] = useState(null);
  const [newTeamName, setNewTeamName] = useState("");
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [confirmDeleteTeam, setConfirmDeleteTeam] = useState(null);

  useEffect(() => {
    loadAll();
  }, []);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, teamsRes] = await Promise.all([getUsers(), getTeams()]);
      setUsers(usersRes.data);
      setTeams(teamsRes.data);
    } catch {
      setError("Failed to load data.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateTeam(e) {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    setCreatingTeam(true);
    try {
      const res = await createTeam(newTeamName.trim());
      setTeams((prev) => [...prev, res.data]);
      setNewTeamName("");
    } catch (err) {
      alert(err.response?.data?.error ?? "Failed to create team.");
    } finally {
      setCreatingTeam(false);
    }
  }

  async function handleDeleteTeam(team) {
    try {
      await deleteTeam(team.id);
      setTeams((prev) => prev.filter((t) => t.id !== team.id));
      // Clear team assignment for affected users locally
      setUsers((prev) =>
        prev.map((u) =>
          u.teamId === team.id ? { ...u, teamId: null, teamName: null } : u,
        ),
      );
      setConfirmDeleteTeam(null);
    } catch (err) {
      alert(err.response?.data?.error ?? "Failed to delete team.");
    }
  }

  async function handleAssignTeam(userId, teamId) {
    setTeamLoading(userId);
    try {
      const res = await assignUserTeam(
        userId,
        teamId === "" ? null : Number(teamId),
      );
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)));
    } catch (err) {
      alert(err.response?.data?.error ?? "Failed to assign team.");
    } finally {
      setTeamLoading(null);
    }
  }

  async function handleDelete(userId) {
    setDeleteLoading(userId);
    try {
      await deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setConfirmDelete(null);
    } catch (err) {
      alert(err.response?.data?.error ?? "Failed to delete user.");
    } finally {
      setDeleteLoading(null);
    }
  }

  function formatDate(iso) {
    return new Date(iso).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  const isMe = (email) => email === me?.email;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <div className="p-2 bg-indigo-500/20 rounded-xl">
            <FiUsers className="text-indigo-400" size={20} />
          </div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <span className="text-xs font-semibold bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 px-2 py-0.5 rounded-full uppercase tracking-wide">
            Admin Only
          </span>
        </div>
        <p className="text-slate-400 text-sm ml-1">
          Manage teams and assign developers. Each developer can only see
          services from their team members (or just their own if they have no
          team).
        </p>
      </div>

      {/* Teams section */}
      <section className="bg-slate-800 border border-slate-700 rounded-2xl p-5">
        <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
          Teams
          <span className="text-xs text-slate-500 font-normal">
            ({teams.length} total)
          </span>
        </h2>

        {/* Existing teams */}
        {teams.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {teams.map((t) => (
              <div
                key={t.id}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-sm font-medium ${teamColorClass(t.id)}`}
              >
                <span>{t.name}</span>
                <span className="text-xs opacity-60">
                  &middot;&nbsp;{t.memberCount} member
                  {t.memberCount !== 1 ? "s" : ""}
                </span>
                <button
                  onClick={() => setConfirmDeleteTeam(t)}
                  className="opacity-50 hover:opacity-100 transition-opacity ml-1"
                  title="Delete team"
                >
                  <FiX size={13} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Create team form */}
        <form onSubmit={handleCreateTeam} className="flex gap-2">
          <input
            type="text"
            value={newTeamName}
            onChange={(e) => setNewTeamName(e.target.value)}
            placeholder="New team name"
            maxLength={50}
            className="flex-1 bg-slate-700 border border-slate-600 rounded-xl px-4 py-2 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
          />
          <button
            type="submit"
            disabled={creatingTeam || !newTeamName.trim()}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-600/40 text-white rounded-xl text-sm font-semibold transition-colors"
          >
            <FiPlus size={14} />
            {creatingTeam ? "Creating..." : "Create"}
          </button>
        </form>
      </section>

      {/* Stats bar */}
      {!loading && !error && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Total Users", value: users.length, color: "text-white" },
            {
              label: "In a Team",
              value: users.filter((u) => u.teamId).length,
              color: "text-emerald-400",
            },
            {
              label: "No Team",
              value: users.filter((u) => !u.teamId && u.role !== "Admin")
                .length,
              color: "text-amber-400",
            },
          ].map(({ label, value, color }) => (
            <div
              key={label}
              className="bg-slate-800 border border-slate-700 rounded-2xl p-4 text-center"
            >
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      )}

      {/* User list */}
      <section>
        <h2 className="text-white font-semibold mb-3">
          Users{" "}
          <span className="text-xs text-slate-500 font-normal">
            ({users.length})
          </span>
        </h2>

        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <UserRowSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-center">
            <FiAlertCircle className="text-red-400 mx-auto mb-2" size={24} />
            <p className="text-red-400 font-medium">{error}</p>
            <button
              onClick={loadAll}
              className="mt-3 text-sm text-slate-400 hover:text-white transition-colors underline"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {users.map((u) => (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.18 }}
                  className={`bg-slate-800 border rounded-2xl p-4 sm:p-5 ${
                    isMe(u.email) ? "border-indigo-500/50" : "border-slate-700"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                    {/* Avatar + info */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-300 font-bold shrink-0 text-sm">
                        {u.email[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-white font-medium text-sm truncate">
                            {u.email}
                          </p>
                          {isMe(u.email) && (
                            <span className="text-xs bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 px-1.5 py-0.5 rounded-full">
                              You
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${ROLE_STYLES[u.role]}`}
                          >
                            {u.role}
                          </span>
                          {u.teamName ? (
                            <span
                              className={`text-xs font-medium px-2 py-0.5 rounded-md border ${teamColorClass(u.teamId)}`}
                            >
                              {u.teamName}
                            </span>
                          ) : u.role !== "Admin" ? (
                            <span className="text-xs text-slate-500">
                              No team
                            </span>
                          ) : null}
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <FiClock size={11} />
                            {formatDate(u.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    {!isMe(u.email) && u.role !== "Admin" && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Team selector */}
                        <div className="relative">
                          <select
                            value={u.teamId ?? ""}
                            disabled={teamLoading === u.id}
                            onChange={(e) =>
                              handleAssignTeam(u.id, e.target.value)
                            }
                            className="bg-slate-700 border border-slate-600 rounded-xl pl-3 pr-8 py-1.5 text-white text-xs focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50 cursor-pointer appearance-none"
                          >
                            <option value="">No team</option>
                            {teams.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                          <FiChevronDown
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                            size={12}
                          />
                        </div>

                        {/* Delete */}
                        <button
                          onClick={() => setConfirmDelete(u)}
                          className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
                          title="Delete user"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Delete user modal */}
      <AnimatePresence>
        {confirmDelete && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setConfirmDelete(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-500/20 rounded-xl">
                  <FiTrash2 className="text-red-400" size={18} />
                </div>
                <h2 className="text-white font-semibold text-lg">
                  Delete User
                </h2>
              </div>
              <p className="text-slate-400 text-sm mb-1">
                Are you sure you want to delete:
              </p>
              <p className="text-white font-medium text-sm mb-5 flex items-center gap-2">
                <FiMail size={14} className="text-slate-400" />
                {confirmDelete.email}
              </p>
              <p className="text-xs text-red-400/80 mb-5">
                This permanently removes their account and all their services.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDelete(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDelete(confirmDelete.id)}
                  disabled={deleteLoading === confirmDelete.id}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-500 disabled:bg-red-600/50 text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  {deleteLoading === confirmDelete.id
                    ? "Deleting..."
                    : "Delete"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete team modal */}
      <AnimatePresence>
        {confirmDeleteTeam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setConfirmDeleteTeam(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-800 border border-slate-700 rounded-2xl p-6 w-full max-w-sm shadow-2xl"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-500/20 rounded-xl">
                  <FiTrash2 className="text-red-400" size={18} />
                </div>
                <h2 className="text-white font-semibold text-lg">
                  Delete Team
                </h2>
              </div>
              <p className="text-slate-400 text-sm mb-1">Delete team:</p>
              <p className="text-white font-semibold text-base mb-2">
                {confirmDeleteTeam.name}
              </p>
              <p className="text-xs text-slate-400 mb-5">
                Members will remain but will be unassigned from this team.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDeleteTeam(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteTeam(confirmDeleteTeam)}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  Delete Team
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
