const nodemailer = require("nodemailer");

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
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const textVersion =
      htmlContent
        ?.replace(/<[^>]+>/g, "") 
        ?.replace(/\s+/g, " ")
        ?.trim() || "No content available.";

    const mailOptions = {
      from: `"Zest Dry Cleaners" <${process.env.EMAIL_USER}>`,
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
