const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
};

const sendEmail = async ({ to, subject, text, html }) => {
  const client = getTransporter();
  if (!client) {
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[Email Fallback] To: ${to} | Subject: ${subject}\n${text}`);
    }
    return { delivered: false, preview: true };
  }

  const info = await client.sendMail({
    from: process.env.EMAIL_FROM || 'noreply@hiresphere.local',
    to,
    subject,
    text,
    html,
  });
  return { delivered: true, messageId: info.messageId };
};

module.exports = { sendEmail };
