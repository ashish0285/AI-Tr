const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.SMTP_PORT) || 2525,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendEmail = async ({ to, subject, html, text }) => {
  return transporter.sendMail({
    from: process.env.SMTP_FROM || 'noreply@ecommerce.com',
    to,
    subject,
    html,
    text,
  });
};

const templates = {
  orderConfirmation: (order) => ({
    subject: `Order Confirmed - #${order.id}`,
    html: `<h2>Thank you for your order!</h2><p>Order <strong>#${order.id}</strong> has been confirmed.</p><p>Total: $${order.total_amount}</p>`,
  }),
  orderShipped: (order) => ({
    subject: `Your order #${order.id} has shipped`,
    html: `<h2>Your order is on its way!</h2><p>Tracking number: <strong>${order.tracking_number}</strong></p>`,
  }),
  passwordReset: (resetUrl) => ({
    subject: 'Password Reset Request',
    html: `<h2>Password Reset</h2><p>Click <a href="${resetUrl}">here</a> to reset your password. This link expires in 1 hour.</p>`,
  }),
};

module.exports = { sendEmail, templates };
