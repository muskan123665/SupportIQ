
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Filter,
} from "lucide-react";

import API from "../services/api";
import { useAuth } from "../context/AuthContext";

const Tickets = () => {
  const { user } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    search: "",
    status: "",
    priority: "",
    category: "",
    sentiment: "",
    sortBy: "createdAt",
    order: "desc",
  });

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalTickets: 0,
    totalPages: 1,
  });

  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: 10,
        sortBy: filters.sortBy,
        order: filters.order,
      };

      Object.entries(filters).forEach(([key, value]) => {
        if (value && key !== "sortBy" && key !== "order") {
          params[key] = value;
        }
      });

      const response = await API.get("/tickets", { params });

      setTickets(response.data.tickets || []);

      setPagination({
        totalTickets: response.data.totalTickets || 0,
        totalPages: response.data.totalPages || 1,
      });
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load tickets."
      );
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleFilterChange = (e) => {
    setFilters((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));

    setPage(1);
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this ticket?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/tickets/${id}`);
      fetchTickets();
    } catch (err) {
      alert(
        err.response?.data?.message || "Unable to delete ticket."
      );
    }
  };

  const clearFilters = () => {
    setFilters({
      search: "",
      status: "",
      priority: "",
      category: "",
      sentiment: "",
      sortBy: "createdAt",
      order: "desc",
    });

    setPage(1);
  };

  return (
    <div className="tickets-page">
      <div className="tickets-heading">
        <div>
          <h1>All Tickets</h1>
          <p>Manage and monitor customer support requests.</p>
        </div>

        <Link to="/tickets/create" className="primary-button">
          + Create Ticket
        </Link>
      </div>

      {/* SEARCH */}

      <div className="ticket-filter-card">
        <div className="ticket-search">
          <Search size={19} />

          <input
            type="text"
            name="search"
            placeholder="Search subject, description or customer..."
            value={filters.search}
            onChange={handleFilterChange}
          />
        </div>

        <div className="filters-heading">
          <Filter size={17} />
          <strong>Filters and Sorting</strong>
        </div>

        <div className="filters-grid">
          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            name="priority"
            value={filters.priority}
            onChange={handleFilterChange}
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>

          <select
            name="category"
            value={filters.category}
            onChange={handleFilterChange}
          >
            <option value="">All Categories</option>
            <option value="Payment">Payment</option>
            <option value="Technical">Technical</option>
            <option value="Delivery">Delivery</option>
            <option value="Refund">Refund</option>
            <option value="Product">Product</option>
            <option value="Account">Account</option>
            <option value="Other">Other</option>
          </select>

          <select
            name="sentiment"
            value={filters.sentiment}
            onChange={handleFilterChange}
          >
            <option value="">All Sentiments</option>
            <option value="Positive">Positive</option>
            <option value="Neutral">Neutral</option>
            <option value="Negative">Negative</option>
          </select>

          <select
            name="sortBy"
            value={filters.sortBy}
            onChange={handleFilterChange}
          >
            <option value="createdAt">Created Date</option>
            <option value="updatedAt">Updated Date</option>
            <option value="subject">Subject</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
          </select>

          <select
            name="order"
            value={filters.order}
            onChange={handleFilterChange}
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>

        <button
          className="clear-filter-button"
          onClick={clearFilters}
        >
          Clear Filters
        </button>
      </div>

      {/* TICKET TABLE */}

      <div className="tickets-table-card">
        <div className="tickets-table-heading">
          <h3>Support Tickets</h3>

          <button
            className="refresh-button"
            onClick={fetchTickets}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="ticket-message">Loading tickets...</p>
        ) : error ? (
          <div className="ticket-message ticket-error">
            {error}
            <button onClick={fetchTickets}>Retry</button>
          </div>
        ) : tickets.length === 0 ? (
          <p className="ticket-message">No tickets found.</p>
        ) : (
          <div className="table-wrapper">
            <table className="tickets-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Customer</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Sentiment</th>
                  <th>Status</th>
                  <th>Assigned Agent</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket._id}>
                    <td>{ticket.subject}</td>

                    <td>{ticket.customerName}</td>

                    <td>{ticket.category}</td>

                    <td>
                      <span
                        className={`priority-badge ${ticket.priority?.toLowerCase()}`}
                      >
                        {ticket.priority}
                      </span>
                    </td>

                    <td>{ticket.sentiment}</td>

                    <td>
                      <span
                        className={`status-badge ${ticket.status
                          ?.toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {ticket.status}
                      </span>
                    </td>

                    <td>
                      {ticket.assignedTo?.name || "Unassigned"}
                    </td>

                    <td>
                      <div className="ticket-actions">
                        <Link
                          to={`/tickets/${ticket._id}`}
                          className="icon-action view-action"
                          title="View Ticket"
                        >
                          <Eye size={17} />
                        </Link>

                        {user?.role === "admin" && (
                          <button
                            className="icon-action delete-action"
                            title="Delete Ticket"
                            onClick={() => handleDelete(ticket._id)}
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}

        <div className="pagination">
          <span>
            Total Tickets: {pagination.totalTickets}
          </span>

          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((previous) => previous - 1)}
            >
              <ChevronLeft size={17} />
              Previous
            </button>

            <span>
              Page {page} of {pagination.totalPages}
            </span>

            <button
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((previous) => previous + 1)}
            >
              Next
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tickets;
