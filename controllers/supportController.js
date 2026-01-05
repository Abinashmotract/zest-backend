const SupportTicket = require("../models/supportTicket");
const AdminId = "YWF5YW5pbmZvdGVjaEBnbWFpbC5jb20=";
const mongoose = require("mongoose");


exports.createTicket = async (req, res) => {
  try {
    const role = req.role;
    const user = req.user;

    if (!["user", "employee"].includes(role)) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const existingTicket = await SupportTicket.findOne({
      createdByType: role,
      createdById: user._id,
      status: "open",
    }).select("-messages");

    if (existingTicket) {
      return res.status(200).json({
        success: true,
        message: "Open ticket already exists",
        ticket: existingTicket,
      });
    }

    const ticket = await SupportTicket.create({
      createdByType: role,
      createdById: user._id,
      subject: req.body.subject || "Support Request",
      status: "open",
      messages: [],
    });

    res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      ticket,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const role = req.role;
    const user = req.user;
    const { ticketId, message } = req.body;

    if (!["user", "employee"].includes(role)) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const ticket = await SupportTicket.findById(ticketId);
    if (!ticket || ticket.status === "closed") {
      return res.status(400).json({ message: "Ticket closed or not found" });
    }

    const newMessage = {
      senderType: role,
      senderId: user._id,
      message,
      isRead: false,
      sentAt: new Date(),
    };

    ticket.messages.push(newMessage);
    await ticket.save();

    const io = req.app.get("io");
    if (io) {
      io.emit("new-message", {
        ticketId,
        message: newMessage,
      });
    }

    res.status(201).json({
      success: true,
      message: "Message sent",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMyTickets = async (req, res) => {
  try {
    const role = req.role;
    const user = req.user;

    if (!["user", "employee"].includes(role)) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const tickets = await SupportTicket.aggregate([
      {
        $match: {
          createdByType: role,
          createdById: user._id,
        },
      },
      { $sort: { updatedAt: -1 } },

      {
        $lookup: {
          from: "users",
          localField: "createdById",
          foreignField: "_id",
          as: "userDetails",
        },
      },
      {
        $lookup: {
          from: "employees",
          localField: "createdById",
          foreignField: "_id",
          as: "employeeDetails",
        },
      },
      {
        $addFields: {
          createdBy: {
            $cond: [
              { $eq: ["$createdByType", "user"] },
              {
                fullName: { $arrayElemAt: ["$userDetails.fullName", 0] },
                email: { $arrayElemAt: ["$userDetails.email", 0] },
              },
              {
                fullName: { $arrayElemAt: ["$employeeDetails.fullName", 0] },
                email: { $arrayElemAt: ["$employeeDetails.email", 0] },
              },
            ],
          },
        },
      },
      {
        $project: {
          messages: 0,
          userDetails: 0,
          employeeDetails: 0,
        },
      },
    ]);

    res.json({ success: true, tickets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


exports.getAllTickets = async (req, res) => {
  try {
    if (req.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const tickets = await SupportTicket.aggregate([
      { $sort: { updatedAt: -1 } },

      {
        $lookup: {
          from: "users",
          localField: "createdById",
          foreignField: "_id",
          as: "userDetails",
        },
      },

      {
        $lookup: {
          from: "employees",
          localField: "createdById",
          foreignField: "_id",
          as: "employeeDetails",
        },
      },

      {
        $addFields: {
          createdBy: {
            $cond: [
              { $eq: ["$createdByType", "user"] },
              {
                fullName: { $arrayElemAt: ["$userDetails.fullName", 0] },
                email: { $arrayElemAt: ["$userDetails.email", 0] },
              },
              {
                fullName: { $arrayElemAt: ["$employeeDetails.fullName", 0] },
                email: { $arrayElemAt: ["$employeeDetails.email", 0] },
              },
            ],
          },
        },
      },

      {
        $project: {
          messages: 0,
          userDetails: 0,
          employeeDetails: 0,
        },
      },
    ]);

    res.json({ success: true, tickets });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


exports.adminReply = async (req, res) => {
  try {
    if (req.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const { ticketId, message } = req.body;

    const ticket = await SupportTicket.findById(ticketId);
    if (!ticket || ticket.status === "closed") {
      return res.status(400).json({ message: "Ticket closed or not found" });
    }

    ticket.messages.push({
      senderType: "admin",
      senderId: AdminId,
      message,
      isRead: false,
      sentAt: new Date(),
    });

    await ticket.save();

    res.status(201).json({
      success: true,
      message: "Reply sent",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.closeTicket = async (req, res) => {
  try {
    if (req.role !== "admin") {
      return res.status(403).json({ message: "Admin only" });
    }

    const { ticketId } = req.body;

    const ticket = await SupportTicket.findByIdAndUpdate(
      ticketId,
      {
        status: "closed",
        closedBy: "admin",
        closedAt: new Date(),
      },
      { new: true }
    );

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // 🔔 SOCKET EMIT (ticket closed)
    const io = req.app.get("io");
    if (io) {
      io.emit("ticket-closed", {
        ticketId,
        status: "closed",
        closedAt: ticket.closedAt,
      });
    }

    res.json({
      success: true,
      message: "Ticket closed successfully",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { ticketId } = req.params;

    const ticket = await SupportTicket.findById(ticketId)
      .select("messages status");

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.json({
      success: true,
      status: ticket.status,
      messages: ticket.messages,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
