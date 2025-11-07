
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendInvoiceEmail(to, invoiceUrl) {
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to,
    subject: "Your Zest Dry Cleaners Invoice",
    html: `
      <p>Thank you for your payment!</p>
      <p>You can download your invoice below:</p>
      <a href="${process.env.BASE_URL}${invoiceUrl}" target="_blank">Download Invoice</a>
    `,
  };

  await transporter.sendMail(mailOptions);
}

module.exports = sendInvoiceEmail;
