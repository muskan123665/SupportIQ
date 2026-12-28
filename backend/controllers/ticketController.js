
import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";
import User from "../models/User.js";

// CREATE TICKET
export const createTicket = async (req, res) => {
  try {
    const {
      subject,
      description,
      customerName,
      customerEmail,
    } = req.body;

    if (
      !subject ||
      !description ||
      !customerName ||
      !customerEmail
    ) {
      return res.status(400).json({
        success: false,
        message: "All ticket fields are required",
      });
    }

    if (
      typeof subject !== "string" ||
      typeof description !== "string" ||
      typeof customerName !== "string" ||
      typeof customerEmail !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket field types",
      });
    }

    if (
      !subject.trim() ||
      !description.trim() ||
      !customerName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Ticket fields cannot be empty",
      });
    }

    const email = customerEmail.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer email",
      });
    }

    const ticket = await Ticket.create({
      subject: subject.trim(),
      description: description.trim(),
      customerName: customerName.trim(),
      customerEmail: email,
      createdBy: req.user._id,
      history: [{
        action: "Ticket created",
        oldValue: null,
        newValue: "Open",
        changedBy: req.user._id,
      }],
    });

    return res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      ticket,
    });
  } catch (error) {
    console.error("Create ticket error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create ticket",
    });
  }
};

// GET ALL TICKETS WITH SEARCH, FILTERS AND PAGINATION

export const getAllTickets = async (req, res) => {
  try {
    const {
      status,
      priority,
      category,
      sentiment,
      assignedTo,
      search,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = req.query;

    // Validate pagination
    const currentPage = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(currentPage) ||
      currentPage < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit. Limit must be between 1 and 100.",
      });
    }

    // Validate sorting
    const allowedSortFields = [
      "createdAt",
      "updatedAt",
      "subject",
      "priority",
      "status",
    ];

    if (!allowedSortFields.includes(sortBy)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort field",
      });
    }

    if (!["asc", "desc"].includes(sortOrder)) {
      return res.status(400).json({
        success: false,
        message: "Sort order must be asc or desc",
      });
    }

    // Validate filter values
    const allowedStatuses = ["Open", "In Progress", "Resolved"];
    const allowedPriorities = ["Low", "Medium", "High"];
    const allowedCategories = [
      "Payment",
      "Technical",
      "Delivery",
      "Refund",
      "Product",
      "Account",
      "Other",
    ];
    const allowedSentiments = ["Positive", "Neutral", "Negative"];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status filter",
      });
    }

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({
        success: false,
        message: "Invalid priority filter",
      });
    }

    if (category && !allowedCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid category filter",
      });
    }

    if (sentiment && !allowedSentiments.includes(sentiment)) {
      return res.status(400).json({
        success: false,
        message: "Invalid sentiment filter",
      });
    }

    if (assignedTo && !mongoose.isValidObjectId(assignedTo)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assigned agent ID",
      });
    }

    if (search && search.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Search query cannot exceed 100 characters",
      });
    }

    // Build MongoDB query
    const query = {};

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    if (sentiment) query.sentiment = sentiment;
    if (assignedTo) query.assignedTo = assignedTo;

    // Search subject, description and customer name
    if (search && search.trim()) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const searchRegex = new RegExp(escapedSearch, "i");

      query.$or = [
        { subject: searchRegex },
        { description: searchRegex },
        { customerName: searchRegex },
      ];
    }

    // Sorting
    const sortOptions = {
      [sortBy]: sortOrder === "asc" ? 1 : -1,
    };

    // Fetch tickets and total count
    const [tickets, totalTickets] = await Promise.all([
      Ticket.find(query)
        .populate("createdBy", "name email")
        .populate("assignedTo", "name email")
        .sort(sortOptions)
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize)
        .lean(),

      Ticket.countDocuments(query),
    ]);

    const totalPages = Math.ceil(totalTickets / pageSize);

    return res.status(200).json({
      success: true,
      totalTickets,
      currentPage,
      pageSize,
      totalPages,
      hasNextPage: currentPage < totalPages,
      hasPreviousPage: currentPage > 1,
      appliedFilters: {
        status: status || null,
        priority: priority || null,
        category: category || null,
        sentiment: sentiment || null,
        assignedTo: assignedTo || null,
        search: search || null,
        sortBy,
        sortOrder,
      },
      tickets,
    });
  } catch (error) {
    console.error("Get tickets error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve tickets",
    });
  }
};


// GET SINGLE TICKET
export const getTicketById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .populate("history.changedBy", "name email");

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    return res.status(200).json({
      success: true,
      ticket,
    });
  } catch (error) {
    console.error("Get ticket error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve ticket",
    });
  }
};

// UPDATE TICKET DETAILS
export const updateTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const allowedFields = [
      "subject",
      "description",
      "customerName",
      "customerEmail",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (
          typeof req.body[field] !== "string" ||
          !req.body[field].trim()
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} must be a non-empty string`,
          });
        }

        updates[field] = req.body[field].trim();
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    if (updates.customerEmail) {
      updates.customerEmail = updates.customerEmail.toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.customerEmail)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer email",
        });
      }
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const changedFields = Object.keys(updates);

    changedFields.forEach((field) => {
      ticket[field] = updates[field];
    });

    ticket.history.push({
      action: "Ticket details updated",
      oldValue: changedFields.join(", "),
      newValue: changedFields.join(", "),
      changedBy: req.user._id,
    });

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket updated successfully",
      ticket,
    });
  } catch (error) {
    console.error("Update ticket error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update ticket",
    });
  }
};

// CHANGE TICKET STATUS
export const updateTicketStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const allowedStatuses = ["Open", "In Progress", "Resolved"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket status",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (ticket.status === status) {
      return res.status(200).json({
        success: true,
        message: "Ticket already has this status",
        ticket,
      });
    }

    const oldStatus = ticket.status;

    ticket.status = status;

    ticket.history.push({
      action: "Status changed",
      oldValue: oldStatus,
      newValue: status,
      changedBy: req.user._id,
    });

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket status updated successfully",
      ticket,
    });
  } catch (error) {
    console.error("Status update error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update ticket status",
    });
  }
};

// ASSIGN TICKET TO AGENT (ADMIN ONLY)
export const assignTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { assignedTo } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    if (!mongoose.isValidObjectId(assignedTo)) {
      return res.status(400).json({
        success: false,
        message: "Valid agent ID is required",
      });
    }

    const [ticket, agent] = await Promise.all([
      Ticket.findById(id),
      User.findById(assignedTo),
    ]);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    if (!agent || !agent.isActive || agent.role !== "agent") {
      return res.status(400).json({
        success: false,
        message: "Active support agent not found",
      });
    }

    const oldAgent = ticket.assignedTo
      ? ticket.assignedTo.toString()
      : "Unassigned";

    ticket.assignedTo = agent._id;

    ticket.history.push({
      action: "Agent assigned",
      oldValue: oldAgent,
      newValue: agent._id.toString(),
      changedBy: req.user._id,
    });

    await ticket.save();
    await ticket.populate("assignedTo", "name email");

    return res.status(200).json({
      success: true,
      message: "Ticket assigned successfully",
      ticket,
    });
  } catch (error) {
    console.error("Assign ticket error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to assign ticket",
    });
  }
};

// DELETE TICKET (ADMIN ONLY)
export const deleteTicket = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    await ticket.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Ticket deleted successfully",
    });
  } catch (error) {
    console.error("Delete ticket error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete ticket",
    });
  }
};
