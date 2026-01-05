const express = require("express");
const router = express.Router();

const supportController = require("../controllers/supportController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/create-ticket", verifyToken(['user', 'employee']), supportController.createTicket);
router.post("/send-message", verifyToken(['user','employee']), supportController.sendMessage);
router.get("/my-tickets", verifyToken(['user','employee']), supportController.getMyTickets);
router.get("/getAllTickets", verifyToken(['admin']), supportController.getAllTickets);
router.post("/admin/sendMessage", verifyToken(["admin"]), supportController.adminReply);
router.patch("/closeTicket", verifyToken(['admin']), supportController.closeTicket);
router.get("/ticketMessages/:ticketId", verifyToken(['user','employee','admin']), supportController.getMessages);


module.exports = router;

