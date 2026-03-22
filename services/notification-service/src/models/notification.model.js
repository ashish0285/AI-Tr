const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user_id: { type: Number, required: true, index: true },
  type: { type: String, enum: ['email', 'in_app'], required: true },
  subject: { type: String, required: true },
  body: { type: String, required: true },
  status: { type: String, enum: ['pending', 'sent', 'failed'], default: 'pending' },
  error: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
