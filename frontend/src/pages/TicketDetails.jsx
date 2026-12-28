
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Edit,
  Trash2,
  RefreshCw,
  User,
  Mail,
  Calendar,
  Tag,
  AlertCircle,
  BrainCircuit,
  Copy,
  Sparkles,
  Send,
} from "lucide-react";

import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const TicketDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  const [reply, setReply] = useState("");
  const [generatingReply, setGeneratingReply] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get(`/tickets/${id}`);
      setTicket(response.data.ticket);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load ticket."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  const fetchAnalysis = useCallback(async () => {
    try {
      const response = await API.get(`/ai/analysis/${id}`);

      const result = response.data.analysis;

      if (result?.summary || result?.suggestedReply) {
        setAnalysis(result);
      } else {
        setAnalysis(null);
      }
    } catch (err) {
      setAnalysis(null);
    }
  }, [id]);

  useEffect(() => {
    fetchTicket();
    fetchAnalysis();
  }, [fetchTicket, fetchAnalysis]);

  const handleStatusChange = async (e) => {
    const newStatus = e.target.value;

    try {
      setUpdating(true);

      await API.patch(`/tickets/${id}/status`, {
        status: newStatus,
      });

      await fetchTicket();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to update status."
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this ticket?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/tickets/${id}`);
      navigate("/tickets");
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete ticket."
      );
    }
  };

  const handleAnalyze = async () => {
    try {
      setAnalyzing(true);
      setAnalysisError("");

      const response = await API.post(`/ai/analyze/${id}`);

      const result = response.data.analysis;

      setAnalysis(result || null);
      setReply(result?.suggestedReply || "");
    } catch (err) {
      setAnalysisError(
        err.response?.data?.message || "AI analysis failed."
      );
    } finally {
      setAnalyzing(false);
    }
  };


const handleGenerateReply = async () => {
  try {
    setGeneratingReply(true);
    setReplyError("");

    const response = await API.post(`/ai/reply/${id}`);

    const generatedReply = response.data.generatedReply;

    if (!generatedReply) {
      throw new Error("AI did not return a generated reply.");
    }

    setReply(generatedReply);

  } catch (err) {
    setReplyError(
      err.response?.data?.message ||
      err.message ||
      "Failed to generate reply."
    );
  } finally {
    setGeneratingReply(false);
  }
};


  const handleCopyReply = async () => {
    if (!reply.trim()) return;

    try {
      await navigator.clipboard.writeText(reply);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setReplyError("Unable to copy reply.");
    }
  };

  if (loading) {
    return <p className="ticket-message">Loading ticket details...</p>;
  }

  if (error || !ticket) {
    return (
      <div className="ticket-details-error">
        <p>{error || "Ticket not found."}</p>
        <button onClick={fetchTicket}>Try Again</button>
        <Link to="/tickets">Back to Tickets</Link>
      </div>
    );
  }

  return (
    <div className="ticket-details-page">
      <div className="details-heading">
        <div>
          <Link to="/tickets" className="back-link">
            <ArrowLeft size={17} /> Back to Tickets
          </Link>

          <h1>Ticket Details</h1>
          <p>View and manage this customer support request.</p>
        </div>

        <div className="details-actions">
          <Link
            to={`/tickets/${id}/edit`}
            className="edit-ticket-button"
          >
            <Edit size={16} /> Edit Ticket
          </Link>

          {user?.role === "admin" && (
            <button
              className="delete-ticket-button"
              onClick={handleDelete}
            >
              <Trash2 size={16} /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="ticket-details-grid">
        <div className="ticket-details-main">
          <div className="details-card">
            <div className="details-card-heading">
              <div>
                <span className="ticket-id">
                  Ticket ID: {ticket._id}
                </span>
                <h2>{ticket.subject}</h2>
              </div>

              <span className={`status-badge ${ticket.status?.toLowerCase().replace(" ", "-")}`}>
                {ticket.status}
              </span>
            </div>

            <div className="ticket-description">
              <h3>Description</h3>
              <p>{ticket.description}</p>
            </div>

            <div className="ticket-information-grid">
              <div>
                <Tag size={17} />
                <span>Category</span>
                <strong>{ticket.category}</strong>
              </div>

              <div>
                <AlertCircle size={17} />
                <span>Priority</span>
                <strong>{ticket.priority}</strong>
              </div>

              <div>
                <User size={17} />
                <span>Sentiment</span>
                <strong>{ticket.sentiment}</strong>
              </div>
            </div>
          </div>

          <div className="details-card">
            <h3>Ticket Status</h3>

            <div className="status-update-control">
              <select
                value={ticket.status}
                onChange={handleStatusChange}
                disabled={updating}
              >
                <option value="Open">Open</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>

              {updating && <span>Updating...</span>}
            </div>
          </div>

          {/* AI ANALYSIS */}

          <div className="details-card ai-card">
            <div className="ai-heading">
              <div>
                <h3>
                  <BrainCircuit size={21} />
                  AI Ticket Analysis
                </h3>
                <p>Understand customer issues using Gemini AI.</p>
              </div>

              <Sparkles size={25} />
            </div>

            <button
              className="ai-analyze-button"
              onClick={handleAnalyze}
              disabled={analyzing}
            >
              <BrainCircuit size={18} />
              {analyzing
                ? "Analyzing Ticket..."
                : analysis
                  ? "Analyze Again"
                  : "Analyze with AI"}
            </button>

            {analysisError && (
              <div className="form-error">{analysisError}</div>
            )}

            {analysis && (
              <div className="ai-analysis-result">
                <h4>AI Summary</h4>
                <p>{analysis.summary || "No summary available."}</p>

                {analysis.analyzedAt && (
                  <span className="analysis-date">
                    Analyzed:{" "}
                    {new Date(analysis.analyzedAt).toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* AI REPLY ASSISTANT */}

          <div className="details-card ai-card">
            <div className="ai-heading">
              <div>
                <h3>
                  <Sparkles size={21} />
                  AI Reply Assistant
                </h3>
                <p>Generate a professional response for your customer.</p>
              </div>
            </div>

            <button
              className="ai-reply-button"
              onClick={handleGenerateReply}
              disabled={generatingReply}
            >
              <Sparkles size={17} />
              {generatingReply
                ? "Generating Reply..."
                : "Generate AI Reply"}
            </button>

            {replyError && (
              <div className="form-error">{replyError}</div>
            )}

            <div className="form-group ai-reply-group">
              <label>Suggested Customer Reply</label>

              <textarea
                rows="7"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Your AI-generated reply will appear here. You can edit it before using it."
              />
            </div>

            <div className="ai-reply-actions">
              <button
                className="copy-reply-button"
                onClick={handleCopyReply}
                disabled={!reply.trim()}
              >
                <Copy size={16} />
                {copied ? "Copied!" : "Copy Reply"}
              </button>
            </div>

            <p className="ai-disclaimer">
              Review and edit AI-generated responses before sending them
              to customers. SupportIQ does not send replies automatically.
            </p>
          </div>
        </div>

        <div className="ticket-details-sidebar">
          <div className="details-card">
            <h3>Customer Information</h3>

            <div className="customer-detail">
              <User size={18} />
              <div>
                <span>Customer Name</span>
                <strong>{ticket.customerName}</strong>
              </div>
            </div>

            <div className="customer-detail">
              <Mail size={18} />
              <div>
                <span>Email Address</span>
                <strong>{ticket.customerEmail}</strong>
              </div>
            </div>
          </div>

          <div className="details-card">
            <h3>Ticket Information</h3>

            <div className="customer-detail">
              <Calendar size={18} />
              <div>
                <span>Created</span>
                <strong>
                  {ticket.createdAt
                    ? new Date(ticket.createdAt).toLocaleString()
                    : "Not available"}
                </strong>
              </div>
            </div>

            <div className="customer-detail">
              <RefreshCw size={18} />
              <div>
                <span>Last Updated</span>
                <strong>
                  {ticket.updatedAt
                    ? new Date(ticket.updatedAt).toLocaleString()
                    : "Not available"}
                </strong>
              </div>
            </div>

            <div className="customer-detail">
              <User size={18} />
              <div>
                <span>Assigned Agent</span>
                <strong>
                  {ticket.assignedTo?.name || "Unassigned"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TicketDetails;
