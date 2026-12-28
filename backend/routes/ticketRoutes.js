
import express from "express";

import {
  createTicket,
  getAllTickets,
  getTicketById,
  updateTicket,
  updateTicketStatus,
  assignTicket,
  deleteTicket,
} from "../controllers/ticketController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";
import {
  updateTicketClassification,
} from "../controllers/historyController.js";
const router = express.Router();

// Create and get all tickets
router.route("/")
  .post(protect, authorizeRoles("admin", "agent"), createTicket)
  .get(protect, authorizeRoles("admin", "agent"), getAllTickets);


  router.patch(
  "/:id/classification",
  protect,
  authorizeRoles("admin", "agent"),
  updateTicketClassification
);
// Get, update and delete a specific ticket
router.route("/:id")
  .get(protect, authorizeRoles("admin", "agent"), getTicketById)
  .put(protect, authorizeRoles("admin", "agent"), updateTicket)
  .delete(protect, authorizeRoles("admin"), deleteTicket);

// Change ticket status
router.patch(
  "/:id/status",
  protect,
  authorizeRoles("admin", "agent"),
  updateTicketStatus
);

// Assign ticket to an agent
router.patch(
  "/:id/assign",
  protect,
  authorizeRoles("admin"),
  assignTicket
);

export default router;
