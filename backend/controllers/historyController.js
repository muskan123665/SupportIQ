
import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";

const allowedCategories = [
  "Payment",
  "Technical",
  "Delivery",
  "Refund",
  "Product",
  "Account",
  "Other",
];

const allowedPriorities = ["Low", "Medium", "High"];

// Get complete activity history of a ticket
export const getTicketHistory = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id)
      .select("subject history createdAt")
      .populate("history.changedBy", "name email role")
      .lean();

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const history = [...(ticket.history || [])].sort(
      (a, b) => new Date(b.changedAt) - new Date(a.changedAt)
    );

    return res.status(200).json({
      success: true,
      ticketId: ticket._id,
      subject: ticket.subject,
      totalActivities: history.length,
      history,
    });
  } catch (error) {
    console.error("Get ticket history error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve ticket history",
    });
  }
};

// Update ticket category and priority with history tracking
export const updateTicketClassification = async (req, res) => {
  try {
    const { id } = req.params;
    const { category, priority } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    if (category === undefined && priority === undefined) {
      return res.status(400).json({
        success: false,
        message: "Provide category or priority to update",
      });
    }

    if (
      category !== undefined &&
      !allowedCategories.includes(category)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket category",
      });
    }

    if (
      priority !== undefined &&
      !allowedPriorities.includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket priority",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const changes = [];

    if (category !== undefined && ticket.category !== category) {
      changes.push({
        action: "Ticket category updated",
        oldValue: ticket.category,
        newValue: category,
        changedBy: req.user._id,
      });

      ticket.category = category;
    }

    if (priority !== undefined && ticket.priority !== priority) {
      changes.push({
        action: "Ticket priority updated",
        oldValue: ticket.priority,
        newValue: priority,
        changedBy: req.user._id,
      });

      ticket.priority = priority;
    }

    if (changes.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No changes detected",
      });
    }

    ticket.history.push(...changes);

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket classification updated successfully",
      ticket: {
        _id: ticket._id,
        category: ticket.category,
        priority: ticket.priority,
      },
      changes,
    });
  } catch (error) {
    console.error("Update classification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update ticket classification",
    });
  }
};
