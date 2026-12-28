
import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import API from "../services/api";

const EditTicket = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    subject: "",
    description: "",
    customerName: "",
    customerEmail: "",
    category: "Other",
    priority: "Medium",
    sentiment: "Neutral",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const response = await API.get(`/tickets/${id}`);

        const ticket = response.data.ticket;

        setForm({
          subject: ticket.subject || "",
          description: ticket.description || "",
          customerName: ticket.customerName || "",
          customerEmail: ticket.customerEmail || "",
          category: ticket.category || "Other",
          priority: ticket.priority || "Medium",
          sentiment: ticket.sentiment || "Neutral",
        });
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load ticket."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTicket();
  }, [id]);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      setSaving(true);

      await API.put(`/tickets/${id}`, form);

      navigate(`/tickets/${id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update ticket."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="ticket-message">Loading ticket...</p>;
  }

  return (
    <div className="ticket-form-page">
      <div className="ticket-form-heading">
        <div>
          <Link to={`/tickets/${id}`} className="back-link">
            <ArrowLeft size={17} /> Back to Ticket
          </Link>
          <h1>Edit Ticket</h1>
          <p>Update customer and ticket information.</p>
        </div>
      </div>

      <form className="ticket-form-card" onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <h3>Customer Information</h3>

        <div className="form-grid">
          <div className="form-group">
            <label>Customer Name *</label>
            <input
              name="customerName"
              value={form.customerName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Customer Email *</label>
            <input
              type="email"
              name="customerEmail"
              value={form.customerEmail}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <h3>Ticket Information</h3>

        <div className="form-group">
          <label>Subject *</label>
          <input
            name="subject"
            value={form.subject}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description *</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            rows="6"
            required
          />
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>Category</label>
            <select name="category" value={form.category} onChange={handleChange}>
              <option>Other</option>
              <option>Payment</option>
              <option>Technical</option>
              <option>Delivery</option>
              <option>Refund</option>
              <option>Product</option>
              <option>Account</option>
            </select>
          </div>

          <div className="form-group">
            <label>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>

          <div className="form-group">
            <label>Sentiment</label>
            <select name="sentiment" value={form.sentiment} onChange={handleChange}>
              <option>Positive</option>
              <option>Neutral</option>
              <option>Negative</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <Link to={`/tickets/${id}`} className="cancel-button">
            Cancel
          </Link>

          <button
            type="submit"
            className="submit-button"
            disabled={saving}
          >
            <Save size={17} />
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EditTicket;
