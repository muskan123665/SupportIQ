
import { useEffect, useState } from "react";
import {
  Ticket,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import API from "../services/api";

const COLORS = [
  "#4f46e5",
  "#06b6d4",
  "#16a34a",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#64748b",
];

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/dashboard/stats");

      setDashboard(response.data);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load dashboard statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>
        <button onClick={fetchDashboard}>
          <RefreshCw size={16} /> Retry
        </button>
      </div>
    );
  }

  if (!dashboard) {
    return <p>No dashboard data available.</p>;
  }

  const stats = dashboard.stats || {};
  const charts = dashboard.charts || {};
  const recentTickets = dashboard.recentTickets || [];

  const statCards = [
    {
      title: "Total Tickets",
      value: stats.totalTickets ?? 0,
      icon: Ticket,
      color: "#4f46e5",
      background: "#eef2ff",
    },
    {
      title: "Open Tickets",
      value: stats.openTickets ?? 0,
      icon: Clock,
      color: "#d97706",
      background: "#fef3c7",
    },
    {
      title: "Resolved Tickets",
      value: stats.resolvedTickets ?? 0,
      icon: CheckCircle,
      color: "#16a34a",
      background: "#dcfce7",
    },
    {
      title: "High Priority",
      value: stats.highPriorityTickets ?? 0,
      icon: AlertTriangle,
      color: "#dc2626",
      background: "#fee2e2",
    },
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-heading">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Monitor your customer support performance.</p>
        </div>

        <button
          className="refresh-button"
          onClick={fetchDashboard}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {/* STATISTICS CARDS */}

      <div className="stats-grid">
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="stat-card" key={card.title}>
              <div>
                <p>{card.title}</p>
                <h2>{card.value}</h2>
              </div>

              <div
                className="stat-icon"
                style={{
                  color: card.color,
                  background: card.background,
                }}
              >
                <Icon size={24} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-extra-stat">
        <div className="stat-card">
          <div>
            <p>In Progress Tickets</p>
            <h2>{stats.inProgressTickets ?? 0}</h2>
          </div>
          <div className="stat-icon progress-icon">
            <Clock size={24} />
          </div>
        </div>
      </div>

      {/* CHARTS */}

      <div className="charts-grid">
        <div className="chart-card">
          <h3>Tickets by Category</h3>

          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={charts.categoryStats || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar
                dataKey="count"
                fill="#4f46e5"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Tickets by Priority</h3>

          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={charts.priorityStats || []}
                dataKey="count"
                nameKey="_id"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label
              >
                {(charts.priorityStats || []).map((item, index) => (
                  <Cell
                    key={item._id}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card status-chart">
          <h3>Tickets by Status</h3>

          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={charts.statusStats || []}
                dataKey="count"
                nameKey="_id"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label
              >
                {(charts.statusStats || []).map((item, index) => (
                  <Cell
                    key={item._id}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* RECENT TICKETS */}

      <div className="recent-tickets-card">
        <div className="section-heading">
          <h3>Recent Tickets</h3>
          <span>{recentTickets.length} recent records</span>
        </div>

        {recentTickets.length === 0 ? (
          <p className="empty-message">No tickets available yet.</p>
        ) : (
          <div className="table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Customer</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentTickets.map((ticket) => (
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
                    <td>
                      <span
                        className={`status-badge ${ticket.status
                          ?.toLowerCase()
                          .replace(" ", "-")}`}
                      >
                        {ticket.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
