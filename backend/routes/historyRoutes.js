
import express from "express";

import {
  getTicketHistory,
} from "../controllers/historyController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get(
  "/:id",
  protect,
  authorizeRoles("admin", "agent"),
  getTicketHistory
);

export default router;

