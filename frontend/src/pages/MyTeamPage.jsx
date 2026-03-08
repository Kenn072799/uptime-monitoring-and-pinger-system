import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FiUsers,
  FiSearch,
  FiUserPlus,
  FiUserMinus,
  FiPlus,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import {
  getMyTeam,
  findUserByEmail,
  addTeamMember,
  removeTeamMember,
  createTeam,
} from "../services/api";

const ROLE_STYLES = {
  Admin: "bg-violet-500/20 text-violet-300 border border-violet-500/30",
  Developer: "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30",
};

export default function MyTeamPage() {
  const { user } = useAuth();
  const [team, setTeam] = useState(undefined); // undefined = loading, null = no team
  const [loading, setLoading] = useState(true);

  // Create team state
  const [teamName, setTeamName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  // Search member state
  const [searchEmail, setSearchEmail] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [searchError, setSearchError] = useState("");

  const [addingId, setAddingId] = useState(null);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    getMyTeam()
      .then((res) => setTeam(res.data))
      .catch(() => setTeam(null))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreateTeam(e) {
    e.preventDefault();
    if (!teamName.trim()) return;
    setCreating(true);
    setCreateError("");
    try {
      await createTeam(teamName.trim());
      const detail = await getMyTeam();
      setTeam(detail.data);
      setTeamName("");
    } catch (err) {
      setCreateError(err.response?.data?.error || "Failed to create team.");
    } finally {
      setCreating(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!searchEmail.trim()) return;
    setSearching(true);
    setSearchResult(null);
    setSearchError("");
    try {
      const res = await findUserByEmail(searchEmail.trim());
      setSearchResult(res.data);
    } catch (err) {
      setSearchError(err.response?.data?.error || "User not found.");
    } finally {
      setSearching(false);
    }
  }

  async function handleAddMember(userId) {
    setAddingId(userId);
    try {
      await addTeamMember(team.id, userId);
      const detail = await getMyTeam();
      setTeam(detail.data);
      setSearchResult(null);
      setSearchEmail("");
      setSearchError("");
    } catch (err) {
      setSearchError(err.response?.data?.error || "Failed to add member.");
    } finally {
      setAddingId(null);
    }
  }

  async function handleRemoveMember(memberId, memberEmail) {
    const isSelf = memberEmail === user?.email;
    const msg = isSelf
      ? "Leave this team? You can create or join another team later."
      : `Remove ${memberEmail} from the team?`;
    if (!confirm(msg)) return;

    setRemovingId(memberId);
    try {
      await removeTeamMember(team.id, memberId);
      if (isSelf) {
        setTeam(null);
      } else {
        const detail = await getMyTeam();
        setTeam(detail.data);
      }
    } catch (err) {
      alert(err.response?.data?.error || "Failed to remove member.");
    } finally {
      setRemovingId(null);
    }
  }

  if (loading) return <LoadingSkeleton />;

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <FiUsers className="text-indigo-400" />
          My Team
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          {team
            ? `${team.name} · ${team.members.length} member${team.members.length !== 1 ? "s" : ""}`
            : "Create a team to collaborate with other developers."}
        </p>
      </motion.div>

      {!team ? (
        /* ── No team: create form ── */
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-800 border border-slate-700 rounded-2xl p-8 text-center max-w-md mx-auto"
        >
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
            <FiUsers size={24} className="text-indigo-400" />
          </div>
          <h2 className="text-white font-semibold text-lg mb-1">
            You&apos;re Not in a Team
          </h2>
          <p className="text-slate-400 text-sm mb-6">
            Create your own team to share services and collaborate with other
            developers.
          </p>
          <form onSubmit={handleCreateTeam} className="space-y-3 text-left">
            <div>
              <label className="block text-xs font-medium text-slate-400 uppercase tracking-wide mb-1.5">
                Team Name
              </label>
              <input
                type="text"
                placeholder="e.g. My Dev Team"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            {createError && (
              <p className="text-red-400 text-sm">{createError}</p>
            )}
            <button
              type="submit"
              disabled={creating || !teamName.trim()}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl text-white font-medium text-sm transition-colors"
            >
              <FiPlus size={15} />
              {creating ? "Creating..." : "Create Team"}
            </button>
          </form>
        </motion.div>
      ) : (
        /* ── Has team: manage members ── */
        <div className="space-y-4">
          {/* Add member search */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="bg-slate-800 border border-slate-700 rounded-2xl p-6"
          >
            <h2 className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3">
              Add Member
            </h2>
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="email"
                placeholder="Search by email address..."
                value={searchEmail}
                onChange={(e) => {
                  setSearchEmail(e.target.value);
                  setSearchResult(null);
                  setSearchError("");
                }}
                className="flex-1 bg-slate-700 border border-slate-600 rounded-xl px-4 py-2.5 text-white placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={searching || !searchEmail.trim()}
                className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl text-white text-sm font-medium transition-colors shrink-0"
              >
                <FiSearch size={14} />
                {searching ? "Searching..." : "Search"}
              </button>
            </form>

            {searchError && (
              <p className="mt-2 text-sm text-red-400">{searchError}</p>
            )}

            {searchResult && (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 flex items-center justify-between bg-slate-700/50 border border-slate-600/50 rounded-xl px-4 py-3"
              >
                <div>
                  <p className="text-white text-sm font-medium">
                    {searchResult.email}
                  </p>
                  <p className="text-slate-400 text-xs mt-0.5">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded text-xs ${ROLE_STYLES[searchResult.role]}`}
                    >
                      {searchResult.role}
                    </span>
                    {searchResult.teamId ? (
                      <span className="ml-2 text-slate-500">
                        Already in &quot;{searchResult.teamName}&quot;
                      </span>
                    ) : (
                      <span className="ml-2 text-green-400">Available</span>
                    )}
                  </p>
                </div>
                {!searchResult.teamId ? (
                  <button
                    onClick={() => handleAddMember(searchResult.id)}
                    disabled={addingId === searchResult.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg text-white text-sm transition-colors shrink-0"
                  >
                    <FiUserPlus size={13} />
                    {addingId === searchResult.id ? "Adding..." : "Add"}
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 shrink-0">
                    In a team
                  </span>
                )}
              </motion.div>
            )}
          </motion.div>

          {/* Members list */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-slate-800 border border-slate-700 rounded-2xl p-6"
          >
            <h2 className="text-xs font-medium text-slate-400 uppercase tracking-wide mb-3">
              Members ({team.members.length})
            </h2>

            {team.members.length === 0 ? (
              <p className="text-slate-500 text-sm">
                No members yet. Search by email above to add collaborators.
              </p>
            ) : (
              <div className="space-y-2">
                {team.members.map((member) => {
                  const isSelf = member.email === user?.email;
                  return (
                    <div
                      key={member.id}
                      className="flex items-center justify-between bg-slate-700/40 rounded-xl px-4 py-3 gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-indigo-600/30 flex items-center justify-center text-indigo-300 text-xs font-bold shrink-0">
                          {member.email[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="text-white text-sm font-medium truncate">
                            {member.email}
                            {isSelf && (
                              <span className="ml-2 text-xs text-slate-500">
                                (you)
                              </span>
                            )}
                          </p>
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded ${
                              ROLE_STYLES[member.role] ||
                              "bg-slate-600 text-slate-300"
                            }`}
                          >
                            {member.role}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          handleRemoveMember(member.id, member.email)
                        }
                        disabled={removingId === member.id}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition-colors disabled:opacity-50 shrink-0 ${
                          isSelf
                            ? "text-orange-400 hover:text-orange-300 hover:bg-orange-400/10"
                            : "text-red-400 hover:text-red-300 hover:bg-red-400/10"
                        }`}
                      >
                        <FiUserMinus size={12} />
                        {removingId === member.id
                          ? "..."
                          : isSelf
                            ? "Leave"
                            : "Remove"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto">
      <div className="h-8 w-40 bg-slate-700 rounded-xl animate-pulse mb-2" />
      <div className="h-4 w-64 bg-slate-700 rounded-lg animate-pulse mb-6" />
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 h-36 animate-pulse" />
    </div>
  );
}
