
import crypto from "crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";
import AdminInvitation from "../models/AdminInvitation.js";

// CREATE ADMIN INVITATION
export const createAdminInvitation = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check whether user already exists
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // Invalidate previous unused invitations for this email
    await AdminInvitation.deleteMany({
      email: normalizedEmail,
      usedAt: null,
    });

    // Generate a secure random token
    const rawToken = crypto.randomBytes(32).toString("hex");

    // Store only its hash
    const tokenHash = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await AdminInvitation.create({
      email: normalizedEmail,
      tokenHash,
      invitedBy: req.user._id,
      expiresAt,
    });

    // Generate invitation URL
    const frontendUrl = (
      process.env.CLIENT_URL || "http://localhost:5173"
    ).replace(/\/+$/, "");

    const invitationLink =
      `${frontendUrl}/accept-admin-invite?token=${rawToken}`;

    return res.status(201).json({
      success: true,
      message: "Admin invitation created successfully.",
      invitationLink,
      email: normalizedEmail,
      expiresAt,
    });
  } catch (error) {
    console.error("Create invitation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create admin invitation.",
    });
  }
};

// ACCEPT ADMIN INVITATION
export const acceptAdminInvitation = async (req, res) => {
  try {
    const { token, name, password } = req.body;

    if (!token || !name || !password) {
      return res.status(400).json({
        success: false,
        message: "Token, name and password are required.",
      });
    }

    if (name.trim().length < 2 || name.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: "Name must contain between 2 and 50 characters.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters.",
      });
    }

    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid invitation token.",
      });
    }

    // Hash the received token
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find valid invitation
    const invitation = await AdminInvitation.findOne({
      tokenHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!invitation) {
      return res.status(400).json({
        success: false,
        message: "Invitation is invalid, expired or already used.",
      });
    }

    // Ensure invited email is not already registered
    const existingUser = await User.findOne({
      email: invitation.email,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    // Atomically claim the invitation to prevent reuse
    const claimedInvitation = await AdminInvitation.findOneAndUpdate(
      {
        _id: invitation._id,
        usedAt: null,
        expiresAt: { $gt: new Date() },
      },
      {
        $set: { usedAt: new Date() },
      },
      { new: true }
    );

    if (!claimedInvitation) {
      return res.status(400).json({
        success: false,
        message: "This invitation has already been used or expired.",
      });
    }

    try {
      // Role is assigned by the backend, never by the browser
      const user = await User.create({
        name: name.trim(),
        email: invitation.email,
        password: hashedPassword,
        role: "admin",
        isActive: true,
      });

      return res.status(201).json({
        success: true,
        message: "Admin account created successfully. You can now log in.",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (creationError) {
      // Restore invitation if account creation failed
      await AdminInvitation.updateOne(
        {
          _id: claimedInvitation._id,
          usedAt: claimedInvitation.usedAt,
        },
        {
          $set: { usedAt: null },
        }
      );

      throw creationError;
    }
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Accept invitation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create admin account.",
    });
  }
};
