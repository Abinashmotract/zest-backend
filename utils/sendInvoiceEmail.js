const nodemailer = require("nodemailer");
const { getSecret } = require("../config/secrets");

async function sendInvoiceEmail(to, invoiceUrl) {
  try {
    const EMAIL_USER = await getSecret("EMAIL_USER");
    const EMAIL_PASS = await getSecret("EMAIL_PASS");

    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: EMAIL_USER,
      to,
      subject: "Your Zest Dry Cleaners Invoice",
      html: `
        <p>Thank you for your payment!</p>
        <p>You can download your invoice below:</p>
        <a href="${invoiceUrl}" target="_blank">Download Invoice</a>
      `,
    };

    await transporter.sendMail(mailOptions);
    console.log("Invoice email sent successfully");
  } catch (error) {
    console.error("Error sending invoice email:", error.message);
  }
}

module.exports = sendInvoiceEmail;
