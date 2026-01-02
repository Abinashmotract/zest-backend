const express = require("express");
const router = express.Router();
const faqController = require("../controllers/faqController");
const verifyToken = require("../middleware/verifyAuthToken");

router.post("/add",verifyToken(['admin']),faqController.createFAQ);
router.get("/getAll",verifyToken(['admin','user']), faqController.getAllFAQs);
router.get("/getById/:id",verifyToken(['admin','user']), faqController.getFAQById);
router.put("/update/:id",verifyToken(['admin']), faqController.updateFAQ);
router.delete("/delete/:id", verifyToken(['admin']),faqController.deleteFAQ);

module.exports = router;
