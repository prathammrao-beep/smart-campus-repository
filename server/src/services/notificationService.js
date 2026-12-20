const Notification = require('../models/Notification');
const User = require('../models/User');
const { emitToUser } = require('./socketService');

const createNotification = async ({
  recipient,
  type = 'system',
  title,
  message,
  relatedProject,
  relatedUser,
}) => {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedProject,
    relatedUser,
  });

  emitToUser(recipient, 'notification:new', notification);
  return notification;
};

const notifyAllAdmins = async ({ type, title, message, relatedProject, relatedUser }) => {
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  const notifications = await Promise.all(
    admins.map((admin) =>
      createNotification({
        recipient: admin._id,
        type,
        title,
        message,
        relatedProject,
        relatedUser,
      })
    )
  );
  return notifications;
};

module.exports = { createNotification, notifyAllAdmins };
