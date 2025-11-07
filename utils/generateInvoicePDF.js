const fs = require("fs");
const PDFDocument = require("pdfkit");
const path = require("path");

async function generateInvoicePDF(order, user, payment) {
  return new Promise((resolve, reject) => {
    try {
      const invoiceDir = path.join(__dirname, "../invoices");
      if (!fs.existsSync(invoiceDir)) fs.mkdirSync(invoiceDir);

      const fileName = `invoice_${payment.invoiceNumber}.pdf`;
      const filePath = path.join(invoiceDir, fileName);

      const doc = new PDFDocument({ margin: 50 });
      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      doc
        .fontSize(22)
        .text("Zest Dry Cleaners", { align: "center" })
        .moveDown(0.5);
      doc
        .fontSize(12)
        .text("Invoice", { align: "center" })
        .moveDown(1);

      doc
        .fontSize(10)
        .text(`Invoice Number: ${payment.invoiceNumber}`)
        .text(`Transaction ID: ${payment.transactionId}`)
        .text(`Date: ${new Date().toLocaleDateString()}`)
        .moveDown();

      doc
        .fontSize(12)
        .text(`Billed To: ${user.fullName}`)
        .text(`Email: ${user.email}`)
        .moveDown();

      doc.fontSize(12).text("Order Summary").moveDown(0.5);

      const tableTop = doc.y;
      doc.text("Item", 50, tableTop);
      doc.text("Qty", 250, tableTop);
      doc.text("Rate", 300, tableTop);
      doc.text("Total", 400, tableTop);

      let position = tableTop + 20;

      order.items.forEach((item) => {
        doc.text(item.categoryId.toString(), 50, position);
        doc.text(item.quantity, 250, position);
        doc.text(`₹${item.pricePerPiece}`, 300, position);
        doc.text(`₹${item.totalPrice}`, 400, position);
        position += 20;
      });

      doc.moveDown(1.5);
      doc.fontSize(14).text(`Total Amount: ₹${order.totalAmount}`, { align: "right" });
      doc.moveDown(2);

      doc.fontSize(10).text("Thank you for choosing Zest Dry Cleaners!", {
        align: "center",
      });

      doc.end();

      writeStream.on("finish", () => {
        resolve(filePath);
      });
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = generateInvoicePDF;
