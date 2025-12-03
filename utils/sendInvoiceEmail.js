
const nodemailer = require("nodemailer");
const { getSecrets } = require("../utils/awsSecrets");

let JWT_SECRET, JWT_REFRESH_SECRET, EMAIL_USER, EMAIL_PASS;

(async () => {
  try {
    const secrets = await getSecrets();

    JWT_SECRET = secrets.JWT_SECRET;
    JWT_REFRESH_SECRET = secrets.JWT_REFRESH_SECRET;
    EMAIL_USER = secrets.EMAIL_USER;
    EMAIL_PASS = secrets.EMAIL_PASS;
  } catch (err) {
  }
})();


const transporter = nodemailer.createTransport({
  service: "Gmail",
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

async function sendInvoiceEmail(to, invoiceUrl) {
  const mailOptions = {
    from: EMAIL_USER,
    to,
    subject: "Your Zest Dry Cleaners Invoice",
    html: `
      <p>Thank you for your payment!</p>
      <p>You can download your invoice below:</p>
      <a href="${"http://34.206.193.218:7979/"}${invoiceUrl}" target="_blank">Download Invoice</a>
    `,
  };

  await transporter.sendMail(mailOptions);
}

module.exports = sendInvoiceEmail;
