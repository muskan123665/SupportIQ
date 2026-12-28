
import mongoose from "mongoose";
import User from "../models/User.js";

// Get all registered users (Admin only)
export const getAllUsers = async (req, res) => {
  try {
    const { role, isActive } = req.query;

    const query = {};

    if (role) {
      if (!["admin", "agent"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role filter",
        });
      }

      query.role = role;
    }

    if (isActive !== undefined) {
      if (!["true", "false"].includes(isActive)) {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }

      query.isActive = isActive === "true";
    }

    const users = await User.find(query)
      .select("name email role isActive createdAt updatedAt")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      totalUsers: users.length,
      users,
    });
  } catch (error) {
    console.error("Get users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve users",
    });
  }
};

// Get all support agents (Admin only)
export const getAllAgents = async (req, res) => {
  try {
    const agents = await User.find({ role: "agent" })
      .select("name email role isActive createdAt")
      .sort({ name: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      totalAgents: agents.length,
      activeAgents: agents.filter((agent) => agent.isActive).length,
      agents,
    });
  } catch (error) {
    console.error("Get agents error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve support agents",
    });
  }
};

// Update a user's role (Admin only)
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (!["admin", "agent"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Role must be admin or agent",
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own role",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.role === role) {
      return res.status(400).json({
        success: false,
        message: `User already has the ${role} role`,
      });
    }

    // Do not demote the last active admin
    if (user.role === "admin" && user.isActive && role === "agent") {
      const activeAdminCount = await User.countDocuments({
        role: "admin",
        isActive: true,
      });

      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot demote the last active admin",
        });
      }
    }

    const oldRole = user.role;

    user.role = role;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "User role updated successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        oldRole,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user role error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update user role",
    });
  }
};

// Activate or deactivate a user (Admin only)
export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own account status",
      });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user.isActive === isActive) {
      return res.status(400).json({
        success: false,
        message: `User is already ${isActive ? "active" : "inactive"}`,
      });
    }

    // Do not deactivate the last active admin
    if (user.role === "admin" && user.isActive && !isActive) {
      const activeAdminCount = await User.countDocuments({
        role: "admin",
        isActive: true,
      });

      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot deactivate the last active admin",
        });
      }
    }

    user.isActive = isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User ${isActive ? "activated" : "deactivated"} successfully`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("Update user status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update user status",
    });
  }
};
