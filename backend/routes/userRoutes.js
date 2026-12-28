
import express from "express";

import {
  getAllUsers,
  getAllAgents,
  updateUserRole,
  updateUserStatus,
} from "../controllers/userController.js";

import {
  createAdminInvitation,
  acceptAdminInvitation,
} from "../controllers/adminInvitationController.js";

import {
  protect,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// PUBLIC ROUTE
// Accept invitation using a valid invitation token
router.post(
  "/accept-admin-invite",
  acceptAdminInvitation
);

// All routes below require an authenticated Admin
router.use(protect);
router.use(authorizeRoles("admin"));

// Create Admin invitation
router.post(
  "/invite-admin",
  createAdminInvitation
);

// Get all users
router.get("/", getAllUsers);

// Get all support agents
router.get("/agents", getAllAgents);

// Update user role
router.patch("/:id/role", updateUserRole);

// Activate or deactivate user
router.patch("/:id/status", updateUserStatus);

export default router;
