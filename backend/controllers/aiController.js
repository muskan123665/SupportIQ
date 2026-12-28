
import mongoose from "mongoose";
import Ticket from "../models/Ticket.js";

import {
  analyzeTicketWithAI,
  generateReplyWithAI,
} from "../services/aiService.js";

// PHASE 7: Analyze ticket
export const analyzeTicket = async (req, res) => {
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

    const analysis = await analyzeTicketWithAI(ticket);

    ticket.category = analysis.category;
    ticket.priority = analysis.priority;
    ticket.sentiment = analysis.sentiment;

    ticket.aiAnalysis.summary = analysis.summary;
    ticket.aiAnalysis.suggestedReply = analysis.suggestedReply;
    ticket.aiAnalysis.analyzedAt = new Date();

    ticket.history.push({
      action: "AI ticket analysis completed",
      oldValue: null,
      newValue: `Category: ${analysis.category}, Priority: ${analysis.priority}, Sentiment: ${analysis.sentiment}`,
      changedBy: req.user._id,
    });

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "Ticket analyzed successfully",
      analysis,
      ticket,
    });
  } catch (error) {
    console.error("AI analysis error:", error.message);

    return res.status(500).json({
      success: false,
      message: "AI ticket analysis failed. Please try again.",
    });
  }
};

// PHASE 7: Get saved ticket analysis
export const getTicketAnalysis = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const ticket = await Ticket.findById(id).select(
      "subject category priority sentiment aiAnalysis"
    );

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    return res.status(200).json({
      success: true,
      analysis: {
        category: ticket.category,
        priority: ticket.priority,
        sentiment: ticket.sentiment,
        ...ticket.aiAnalysis.toObject(),
      },
    });
  } catch (error) {
    console.error("Get AI analysis error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve AI analysis",
    });
  }
};

// PHASE 8: Generate a fresh suggested reply
export const generateTicketReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { tone = "Professional", additionalInstructions = "" } =
      req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ticket ID",
      });
    }

    const allowedTones = [
      "Professional",
      "Friendly",
      "Empathetic",
      "Formal",
      "Concise",
    ];

    if (!allowedTones.includes(tone)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reply tone",
        allowedTones,
      });
    }

    if (
      typeof additionalInstructions !== "string" ||
      additionalInstructions.length > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Additional instructions must be text up to 500 characters",
      });
    }

    const ticket = await Ticket.findById(id);

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    const generatedReply = await generateReplyWithAI(
      ticket,
      tone,
      additionalInstructions.trim()
    );

    const oldReply = ticket.aiAnalysis.suggestedReply || "";

    ticket.aiAnalysis.suggestedReply = generatedReply;

    ticket.history.push({
      action: "AI suggested reply generated",
      oldValue: oldReply || null,
      newValue: `New suggested reply generated using ${tone} tone`,
      changedBy: req.user._id,
    });

    await ticket.save();

    return res.status(200).json({
      success: true,
      message: "AI reply generated successfully",
      tone,
      generatedReply,
      ticketId: ticket._id,
    });
  } catch (error) {
    console.error("AI reply generation error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to generate AI reply. Please try again.",
    });
  }
};
