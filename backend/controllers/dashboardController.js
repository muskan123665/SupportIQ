
import Ticket from "../models/Ticket.js";

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalTickets,
      openTickets,
      inProgressTickets,
      resolvedTickets,
      highPriorityTickets,
      categoryStats,
      priorityStats,
      statusStats,
      recentTickets,
    ] = await Promise.all([
      Ticket.countDocuments(),

      Ticket.countDocuments({ status: "Open" }),

      Ticket.countDocuments({ status: "In Progress" }),

      Ticket.countDocuments({ status: "Resolved" }),

      Ticket.countDocuments({ priority: "High" }),

      Ticket.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      Ticket.aggregate([
        {
          $group: {
            _id: "$priority",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      Ticket.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      Ticket.find()
        .populate("createdBy", "name email")
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    return res.status(200).json({
      success: true,

      stats: {
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        highPriorityTickets,
      },

      charts: {
        categoryStats,
        priorityStats,
        statusStats,
      },

      recentTickets,
    });
  } catch (error) {
    console.error("Dashboard stats error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve dashboard statistics",
    });
  }
};
