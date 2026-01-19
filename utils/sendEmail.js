// backend/utils/sendEmail.js

const nodemailer = require("nodemailer");

/**
 * Sends an email using Nodemailer.
 *
 * @param {object} options - Email options.
 * @param {string} options.to - Recipient email address.
 * @param {string} options.subject - Email subject line.
 * @param {string} options.text - Plain text body (optional).
 * @param {string} options.html - HTML body (optional).
 */
const sendEmail = async (options) => {
  const transporter = nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE,
    auth: {
      user: process.env.EMAIL_USERNAME,
      pass: process.env.EMAIL_PASSWORD,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: options.to,
    subject: options.subject,
    html: options.text,
  };

  // 3. Send the email
  await transporter.sendMail(mailOptions);
  console.log(`Email sent successfully to: ${options.to}`);
};

module.exports = sendEmail;
