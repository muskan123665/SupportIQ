
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity as ActivityIcon,
  Clock,
  User,
  FileText,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import API from "../services/api";

const Activity = () => {
  const [tickets, setTickets] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState("");
  const [history, setHistory] = useState([]);
  const [subject, setSubject] = useState("");
  const [totalActivities, setTotalActivities] = useState(0);

  const [loadingTickets, setLoadingTickets] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");

  // Load tickets for the selector
  const fetchTickets = async () => {
    try {
      setLoadingTickets(true);
      setError("");

      const response = await API.get("/tickets", {
        params: {
          page: 1,
          limit: 100,
          sortBy: "updatedAt",
          order: "desc",
        },
      });

      const ticketList = response.data.tickets || [];
      setTickets(ticketList);

      if (ticketList.length > 0) {
        setSelectedTicketId((currentId) => currentId || ticketList[0]._id);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load tickets."
      );
    } finally {
      setLoadingTickets(false);
    }
  };

  // Load history for the selected ticket
  const fetchHistory = async (ticketId) => {
    if (!ticketId) return;

    try {
      setLoadingHistory(true);
      setError("");

      const response = await API.get(`/history/${ticketId}`);

      setHistory(response.data.history || []);
      setSubject(response.data.subject || "");
      setTotalActivities(response.data.totalActivities || 0);
    } catch (err) {
      setHistory([]);
      setSubject("");
      setTotalActivities(0);
      setError(
        err.response?.data?.message || "Failed to load activity history."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  useEffect(() => {
    if (selectedTicketId) {
      fetchHistory(selectedTicketId);
    }
  }, [selectedTicketId]);

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getUserName = (changedBy) => {
    if (!changedBy) return "Unknown user";
    return changedBy.name || changedBy.email || "Unknown user";
  };

  const getValue = (value) => {
    if (value === null || value === undefined || value === "") {
      return "—";
    }

    return String(value);
  };

  return (
    <div className="activity-page">
      <div className="page-header">
        <div>
          <h1>Activity History</h1>
          <p>Track all changes and activities performed on tickets.</p>
        </div>

        <button
          className="btn btn-secondary"
          onClick={() => {
            fetchTickets();
            if (selectedTicketId) fetchHistory(selectedTicketId);
          }}
          disabled={loadingTickets || loadingHistory}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="activity-selector-card">
        <label htmlFor="activity-ticket">Select Ticket</label>

        {loadingTickets ? (
          <p>Loading tickets...</p>
        ) : tickets.length === 0 ? (
          <p>No tickets available.</p>
        ) : (
          <select
            id="activity-ticket"
            value={selectedTicketId}
            onChange={(e) => setSelectedTicketId(e.target.value)}
          >
            {tickets.map((ticket) => (
              <option key={ticket._id} value={ticket._id}>
                {ticket.subject}
              </option>
            ))}
          </select>
        )}

        {subject && (
          <p className="selected-ticket-subject">
            Viewing history for: <strong>{subject}</strong>
          </p>
        )}
      </div>

      {error && (
        <div className="activity-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {selectedTicketId && !loadingHistory && !error && (
        <div className="activity-summary-card">
          <div className="activity-summary-icon">
            <ActivityIcon size={24} />
          </div>

          <div>
            <h3>{totalActivities}</h3>
            <p>Total Activities</p>
          </div>
        </div>
      )}

      {loadingHistory ? (
        <div className="activity-empty">
          <p>Loading activity history...</p>
        </div>
      ) : selectedTicketId && !error && history.length === 0 ? (
        <div className="activity-empty">
          <ActivityIcon size={36} />
          <h3>No Activities Found</h3>
          <p>This ticket does not have any recorded activities yet.</p>
        </div>
      ) : (
        !loadingHistory &&
        history.length > 0 && (
          <div className="activity-timeline-card">
            <h2>Activity Timeline</h2>

            <div className="activity-timeline">
              {history.map((item, index) => (
                <div className="activity-item" key={item._id || index}>
                  <div className="activity-timeline-marker">
                    <ActivityIcon size={16} />
                  </div>

                  <div className="activity-item-content">
                    <div className="activity-item-header">
                      <h3>{item.action || "Ticket activity"}</h3>
                      <span>
                        <Clock size={14} />
                        {formatDate(item.changedAt)}
                      </span>
                    </div>

                    {(item.oldValue !== null ||
                      item.newValue !== null) && (
                      <div className="activity-change">
                        <div>
                          <span>Previous value</span>
                          <strong>{getValue(item.oldValue)}</strong>
                        </div>

                        <div>
                          <span>New value</span>
                          <strong>{getValue(item.newValue)}</strong>
                        </div>
                      </div>
                    )}

                    <div className="activity-user">
                      <User size={14} />
                      <span>{getUserName(item.changedBy)}</span>

                      {item.changedBy?.role && (
                        <span className="activity-role">
                          {item.changedBy.role}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <Link
              to={`/tickets/${selectedTicketId}`}
              className="activity-ticket-link"
            >
              <FileText size={16} />
              View Ticket Details
            </Link>
          </div>
        )
      )}
    </div>
  );
};

export default Activity;
