const Notification = require('../models/notification.model');
const { sendEmail } = require('../services/email.service');

const send = async (req, res, next) => {
  try {
    const { user_id, type, subject, body, email, metadata } = req.body;

    const notification = await Notification.create({ user_id, type, subject, body, metadata });

    if (type === 'email' && email) {
      try {
        await sendEmail({ to: email, subject, html: body });
        notification.status = 'sent';
      } catch (err) {
        notification.status = 'failed';
        notification.error = err.message;
      }
      await notification.save();
    }

    res.status(201).json({ status: 'success', data: { notification } });
  } catch (err) { next(err); }
};

const listForUser = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user_id: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ status: 'success', data: { notifications } });
  } catch (err) { next(err); }
};

module.exports = { send, listForUser };
