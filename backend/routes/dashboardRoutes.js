
import express from "express";

import { getDashboardStats } from "../controllers/dashboardController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Get dashboard statistics
router.get(
  "/stats",
  protect,
  authorizeRoles("admin", "agent"),
  getDashboardStats
);

export default router;
