const nodemailer = require("nodemailer");
const { getSecret } = require("../config/secrets");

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

    const EMAIL_USER = await getSecret("EMAIL_USER");
    const EMAIL_PASS = await getSecret("EMAIL_PASS");

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: EMAIL_USER,
        pass: EMAIL_PASS,
      },
    });

    const textVersion =
      htmlContent
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim() || "No content available.";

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
