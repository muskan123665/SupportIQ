
import express from "express";

import {
  analyzeTicket,
  getTicketAnalysis,
  generateTicketReply,
} from "../controllers/aiController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Phase 7
router.post(
  "/analyze/:id",
  protect,
  authorizeRoles("admin", "agent"),
  analyzeTicket
);

router.get(
  "/analysis/:id",
  protect,
  authorizeRoles("admin", "agent"),
  getTicketAnalysis
);

// Phase 8
router.post(
  "/reply/:id",
  protect,
  authorizeRoles("admin", "agent"),
  generateTicketReply
);

export default router;
