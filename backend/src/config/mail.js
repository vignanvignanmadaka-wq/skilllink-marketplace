const nodemailer = require('nodemailer');

let transporter = null;
let isSmtpConfigured = false;

function getTransporter() {
  if (transporter) return transporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    isSmtpConfigured = true;
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
      },
    });
  } else {
    isSmtpConfigured = false;
    transporter = nodemailer.createTransport({
      jsonTransport: true,
    });
  }

  return transporter;
}

async function sendMail({ to, subject, html, text }) {
  try {
    const mailer = getTransporter();
    const from = process.env.EMAIL_FROM || 'SkillLink Marketplace <no-reply@skilllink.local>';
    const info = await mailer.sendMail({
      from,
      to,
      subject,
      text: text || subject,
      html: html || `<p>${text || subject}</p>`,
    });

    return {
      sent: true,
      mode: isSmtpConfigured ? 'smtp' : 'json_transport',
      messageId: info.messageId,
      envelope: info.envelope,
    };
  } catch (err) {
    console.error('Nodemailer send error:', err.message);
    return { sent: false, error: err.message };
  }
}

module.exports = { sendMail };
