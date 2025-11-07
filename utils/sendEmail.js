const nodemailer = require("nodemailer");

/**
 * Sends an email with both HTML and text versions
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject line
 * @param {string} htmlContent - The HTML content of the email
 */
const sendEmail = async (to, subject, htmlContent) => {
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const textVersion = htmlContent
      .replace(/<[^>]+>/g, "") 
      .replace(/\s+/g, " ") 
      .trim();

    const mailOptions = {
      from: `"Zest Dry Cleaners" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      text: textVersion,
      html: htmlContent, 
    };

    await transporter.sendMail(mailOptions);
    console.log(` Email sent successfully to ${to}`);
  } catch (error) {
    console.error("Email sending failed:", error);
    throw new Error("Failed to send email");
  }
};

module.exports = sendEmail;
