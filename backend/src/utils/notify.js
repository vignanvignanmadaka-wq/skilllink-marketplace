const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendMail } = require('../config/mail');

async function notifyUser({ userId, type = 'request', title, message, link = '', sendEmail = false, emailSubject }) {
  try {
    let emailSent = false;
    let emailInfo = '';

    if (sendEmail) {
      const recipient = await User.findById(userId).select('name email');
      if (recipient && recipient.email) {
        const res = await sendMail({
          to: recipient.email,
          subject: emailSubject || `[SkillLink] ${title}`,
          text: `Hi ${recipient.name},\n\n${message}\n\nRegards,\nSkillLink Team`,
          html: `
            <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
              <h2 style="color: #1d4ed8; margin-top: 0;">SkillLink Notification</h2>
              <p>Hi <strong>${recipient.name}</strong>,</p>
              <p style="font-size: 15px; color: #334155;">${message}</p>
              <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
              <p style="font-size: 12px; color: #64748b;">SkillLink — Skilled Workforce Marketplace</p>
            </div>
          `,
        });
        emailSent = Boolean(res.sent);
        emailInfo = res.messageId || res.mode || '';
      }
    }

    const notification = await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
      emailSent,
      emailInfo,
    });

    return notification;
  } catch (err) {
    console.error('Notification error:', err.message);
    return null;
  }
}

module.exports = { notifyUser };
