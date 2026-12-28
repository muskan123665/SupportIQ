
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import API from "../services/api";

const CreateTicket = () => {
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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (
      !form.subject.trim() ||
      !form.description.trim() ||
      !form.customerName.trim() ||
      !form.customerEmail.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await API.post("/tickets", form);

      if (response.data.success) {
        navigate("/tickets");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to create ticket."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ticket-form-page">
      <div className="ticket-form-heading">
        <div>
          <Link to="/tickets" className="back-link">
            <ArrowLeft size={17} /> Back to Tickets
          </Link>
          <h1>Create New Ticket</h1>
          <p>Add a new customer support request.</p>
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
              placeholder="Enter customer name"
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
              placeholder="Enter customer email"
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
            placeholder="Enter ticket subject"
            required
          />
        </div>

        <div className="form-group">
          <label>Description *</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Describe the customer's issue..."
            rows="6"
            required
          />
        </div>

        <div className="form-grid">
          <div className="form-group">
            <label>Category</label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
            >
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
            <select
              name="priority"
              value={form.priority}
              onChange={handleChange}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>

          <div className="form-group">
            <label>Sentiment</label>
            <select
              name="sentiment"
              value={form.sentiment}
              onChange={handleChange}
            >
              <option>Positive</option>
              <option>Neutral</option>
              <option>Negative</option>
            </select>
          </div>
        </div>

        <div className="form-actions">
          <Link to="/tickets" className="cancel-button">
            Cancel
          </Link>

          <button
            type="submit"
            className="submit-button"
            disabled={loading}
          >
            <Save size={17} />
            {loading ? "Creating..." : "Create Ticket"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateTicket;
