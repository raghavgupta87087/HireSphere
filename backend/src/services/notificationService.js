const Notification = require('../models/Notification');
const { emitToUser } = require('./socket');
const { sendEmail } = require('../utils/email');

const createNotification = async ({
  recipient,
  type = 'system',
  title,
  message,
  link = '',
  metadata = {},
  emailTo = null,
}) => {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    link,
    metadata,
  });

  emitToUser(recipient, 'notification:new', notification);

  if (emailTo) {
    sendEmail({
      to: emailTo,
      subject: `HireSphere: ${title}`,
      text: message,
    }).catch(() => {});
  }

  return notification;
};

module.exports = { createNotification };
