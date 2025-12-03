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


/**
 * Sends an email with both HTML and plain text versions
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject line
 * @param {string} htmlContent - HTML body content
 */
const sendEmail = async (to, subject, htmlContent) => {
  try {
    if (!to || typeof to !== "string") {
      console.warn("Skipping email: Invalid recipient address.");
      return;
    }
    if (!subject || typeof subject !== "string") {
      console.warn("Skipping email: Missing subject.");
      return;
    }
    if (!htmlContent || typeof htmlContent !== "string") {
      console.warn("Skipping email: Missing HTML content.");
      return;
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });

    const textVersion =
      htmlContent
        ?.replace(/<[^>]+>/g, "") 
        ?.replace(/\s+/g, " ")
        ?.trim() || "No content available.";

    const mailOptions = {
      from: `"Zest Dry Cleaners" <${EMAIL_USER}>`,
      to,
      subject,
      text: textVersion,
      html: htmlContent,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to ${to}`);
  } catch (error) {
    console.error("Email sending failed:", error.message);
    throw new Error("Failed to send email");
  }
};

module.exports = sendEmail;
