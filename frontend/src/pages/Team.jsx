
import { useEffect, useState } from "react";
import {
  Users,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  UserX,
  AlertCircle,
  Mail,
  Copy,
  Send,
  CheckCircle,
  Link as LinkIcon,
} from "lucide-react";

import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const Team = () => {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Admin invitation states
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [invitationLink, setInvitationLink] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/users");
      setUsers(response.data.users || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load team members."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Generate Admin Invitation
  const handleInviteAdmin = async (e) => {
    e.preventDefault();

    setInviteError("");
    setInviteSuccess("");
    setInvitationLink("");
    setCopied(false);

    if (!inviteEmail.trim()) {
      setInviteError("Please enter an email address.");
      return;
    }

    try {
      setInviteLoading(true);

      const response = await API.post("/users/invite-admin", {
        email: inviteEmail.trim(),
      });

      setInvitationLink(response.data.invitationLink);
      setInviteSuccess(
        `Invitation link generated successfully for ${response.data.email}.`
      );

      setInviteEmail("");
    } catch (err) {
      setInviteError(
        err.response?.data?.message ||
          "Failed to generate Admin invitation."
      );
    } finally {
      setInviteLoading(false);
    }
  };

  // Copy invitation link
  const handleCopyInvitation = async () => {
    try {
      await navigator.clipboard.writeText(invitationLink);
      setCopied(true);
    } catch {
      setInviteError(
        "Unable to copy automatically. Please select and copy the link manually."
      );
    }
  };

  const updateRole = async (userId, role) => {
    try {
      setUpdatingId(userId);
      setError("");
      setSuccess("");

      await API.patch(`/users/${userId}/role`, { role });

      setSuccess("User role updated successfully.");
      await fetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update user role."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const toggleUserStatus = async (member) => {
    const nextStatus = !member.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${member.name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(member._id);
      setError("");
      setSuccess("");

      await API.patch(`/users/${member._id}/status`, {
        isActive: nextStatus,
      });

      setSuccess(
        `User ${nextStatus ? "activated" : "deactivated"} successfully.`
      );

      await fetchUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to update account status."
      );
    } finally {
      setUpdatingId("");
    }
  };

  const activeCount = users.filter((member) => member.isActive).length;
  const adminCount = users.filter(
    (member) => member.role === "admin"
  ).length;
  const agentCount = users.filter(
    (member) => member.role === "agent"
  ).length;

  return (
    <div className="team-page">
      <div className="page-header">
        <div>
          <h1>Team Management</h1>
          <p>Manage team members, roles and account access.</p>
        </div>

        <button
          className="btn btn-secondary"
          onClick={fetchUsers}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* ADMIN INVITATION SECTION */}
      <div className="admin-invite-card">
        <div className="admin-invite-heading">
          <div className="admin-invite-icon">
            <ShieldCheck size={24} />
          </div>

          <div>
            <h2>Invite New Administrator</h2>
            <p>
              Generate a secure invitation link for a new Admin.
              The link expires after 24 hours.
            </p>
          </div>
        </div>

        <form
          className="admin-invite-form"
          onSubmit={handleInviteAdmin}
        >
          <div className="admin-invite-input">
            <Mail size={19} />

            <input
              type="email"
              placeholder="Enter administrator email address"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="admin-invite-button"
            disabled={inviteLoading}
          >
            <Send size={17} />
            {inviteLoading ? "Generating..." : "Generate Invitation"}
          </button>
        </form>

        {inviteError && (
          <div className="team-message team-error">
            <AlertCircle size={18} />
            {inviteError}
          </div>
        )}

        {inviteSuccess && (
          <div className="invite-success-message">
            <CheckCircle size={18} />
            {inviteSuccess}
          </div>
        )}

        {invitationLink && (
          <div className="invitation-link-section">
            <label>
              <LinkIcon size={16} />
              Generated Invitation Link
            </label>

            <div className="invitation-link-row">
              <input
                type="text"
                value={invitationLink}
                readOnly
                onFocus={(e) => e.target.select()}
              />

              <button
                type="button"
                onClick={handleCopyInvitation}
                className="invitation-copy-button"
              >
                {copied ? (
                  <>
                    <CheckCircle size={16} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy size={16} />
                    Copy Link
                  </>
                )}
              </button>
            </div>

            <p>
              Share this link securely with the invited person.
              They can use it to create their Admin account.
            </p>
          </div>
        )}
      </div>

      {/* TEAM STATISTICS */}
      <div className="team-stats">
        <div className="team-stat-card">
          <Users size={22} />
          <div>
            <h3>{users.length}</h3>
            <p>Total Members</p>
          </div>
        </div>

        <div className="team-stat-card">
          <UserCheck size={22} />
          <div>
            <h3>{activeCount}</h3>
            <p>Active Members</p>
          </div>
        </div>

        <div className="team-stat-card">
          <ShieldCheck size={22} />
          <div>
            <h3>{adminCount}</h3>
            <p>Administrators</p>
          </div>
        </div>

        <div className="team-stat-card">
          <Users size={22} />
          <div>
            <h3>{agentCount}</h3>
            <p>Support Agents</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="team-message team-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="team-message team-success">
          {success}
        </div>
      )}

      {/* TEAM TABLE */}
      <div className="team-table-card">
        <div className="team-table-heading">
          <h2>All Team Members</h2>
          <span>{users.length} members</span>
        </div>

        {loading ? (
          <div className="team-empty">Loading team members...</div>
        ) : users.length === 0 ? (
          <div className="team-empty">No team members found.</div>
        ) : (
          <div className="team-table-wrapper">
            <table className="team-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Account Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {users.map((member) => {
                  const isCurrentUser =
                    member._id === currentUser?._id;

                  return (
                    <tr key={member._id}>
                      <td>
                        <div className="team-member-name">
                          <div className="team-avatar">
                            {member.name?.charAt(0)?.toUpperCase() || "U"}
                          </div>

                          <div>
                            <strong>{member.name}</strong>
                            {isCurrentUser && <small>You</small>}
                          </div>
                        </div>
                      </td>

                      <td>{member.email}</td>

                      <td>
                        <span
                          className={`team-role ${
                            member.role === "admin"
                              ? "team-role-admin"
                              : "team-role-agent"
                          }`}
                        >
                          {member.role === "admin"
                            ? "Admin"
                            : "Support Agent"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`team-status ${
                            member.isActive
                              ? "team-status-active"
                              : "team-status-inactive"
                          }`}
                        >
                          {member.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="team-actions">
                          <select
                            value={member.role}
                            disabled={
                              isCurrentUser ||
                              updatingId === member._id
                            }
                            onChange={(e) =>
                              updateRole(member._id, e.target.value)
                            }
                            aria-label={`Change role for ${member.name}`}
                          >
                            <option value="agent">Support Agent</option>
                            <option value="admin">Admin</option>
                          </select>

                          <button
                            className={`team-status-button ${
                              member.isActive
                                ? "team-deactivate"
                                : "team-activate"
                            }`}
                            disabled={
                              isCurrentUser ||
                              updatingId === member._id
                            }
                            onClick={() => toggleUserStatus(member)}
                            title={
                              member.isActive
                                ? "Deactivate account"
                                : "Activate account"
                            }
                          >
                            {member.isActive ? (
                              <>
                                <UserX size={15} />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck size={15} />
                                Activate
                              </>
                            )}
                          </button>

                          {updatingId === member._id && (
                            <small>Updating...</small>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Team;
