// =========================================
// StudyKit — config/email.js
// Handles all transactional emails
// =========================================
const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// ---- Base email template ----
function baseTemplate(content) {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <style>
    body { margin:0; padding:0; background:#0d1b2a; font-family:'Helvetica Neue',Arial,sans-serif; }
    .wrapper { max-width:600px; margin:0 auto; padding:40px 20px; }
    .card { background:#152840; border-radius:20px; padding:40px; border:1px solid rgba(255,255,255,0.07); }
    .logo { font-size:28px; font-weight:900; color:#f5c842; margin-bottom:30px; text-align:center; }
    .logo span { color:#f0f4ff; }
    h1 { color:#f0f4ff; font-size:24px; font-weight:700; margin-bottom:12px; }
    p  { color:#8ca0bb; font-size:15px; line-height:1.7; margin-bottom:16px; }
    .highlight { color:#f0f4ff; font-weight:600; }
    .btn {
      display:inline-block; background:#f5c842; color:#0d1b2a;
      padding:14px 32px; border-radius:100px; font-weight:700;
      font-size:15px; text-decoration:none; margin:20px 0;
    }
    .divider { height:1px; background:rgba(255,255,255,0.07); margin:24px 0; }
    .order-box { background:rgba(255,255,255,0.04); border-radius:12px; padding:20px; margin:20px 0; }
    .order-row { display:flex; justify-content:space-between; padding:8px 0; font-size:14px; border-bottom:1px solid rgba(255,255,255,0.05); }
    .order-row:last-child { border-bottom:none; }
    .ok { color:#6ee7b7; }
    .footer { text-align:center; color:#8ca0bb; font-size:13px; margin-top:30px; }
    .footer a { color:#f5c842; text-decoration:none; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="logo">Study<span>Kit</span></div>
      ${content}
    </div>
    <div class="footer">
      <p>© 2026 StudyKit. All rights reserved.<br/>
      <a href="${process.env.FRONTEND_URL}">Visit Store</a> •
      <a href="mailto:hello@studykit.com">Contact Support</a></p>
    </div>
  </div>
</body>
</html>`;
}

// =========================================
// WELCOME EMAIL
// =========================================
exports.sendWelcomeEmail = async (email, name) => {
  const content = `
    <h1>Welcome to StudyKit, ${name.split(' ')[0]}! 🎓</h1>
    <p>You're all set to study smarter. Here's what you can do now:</p>
    <ul style="color:#8ca0bb;line-height:2">
      <li>📅 Browse and buy study tools</li>
      <li>🔧 Use interactive study tools for free</li>
      <li>💾 Your data syncs across all your devices</li>
    </ul>
    <div style="text-align:center">
      <a href="${process.env.FRONTEND_URL}" class="btn">Browse Products →</a>
    </div>
    <div class="divider"></div>
    <p style="font-size:13px">Use code <span class="highlight">STUDYKIT10</span> for 10% off your first order!</p>
  `;
  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      email,
    subject: '🎓 Welcome to StudyKit!',
    html:    baseTemplate(content)
  });
};

// =========================================
// ORDER CONFIRMATION + DOWNLOAD LINK
// =========================================
exports.sendOrderConfirmation = async (order) => {
  const downloadUrl = `${process.env.FRONTEND_URL}/download.html?token=${order.download.token}`;
  const expiry      = new Date(order.download.expiry).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' });

  const content = `
    <h1>Your download is ready! ${order.product.icon || '🎉'}</h1>
    <p>Hi <span class="highlight">${order.customer.name.split(' ')[0]}</span>, thank you for your purchase. Your files are ready to download.</p>

    <div class="order-box">
      <div class="order-row"><span>Order ID</span><span class="highlight">${order.orderId}</span></div>
      <div class="order-row"><span>Product</span><span class="highlight">${order.product.name}</span></div>
      <div class="order-row"><span>Formats</span><span>${(order.product.formats || []).join(', ')}</span></div>
      <div class="order-row"><span>Amount Paid</span><span class="ok">$${order.payment.amountUSD?.toFixed(2)}</span></div>
      <div class="order-row"><span>Payment Method</span><span>${order.payment.method?.toUpperCase()}</span></div>
    </div>

    <div style="text-align:center">
      <a href="${downloadUrl}" class="btn">⬇ Download My Files</a>
    </div>

    <p style="font-size:13px;text-align:center">
      Link expires <span class="highlight">${expiry}</span> •
      ${order.download.maxCount} downloads remaining
    </p>

    <div class="divider"></div>
    <p style="font-size:13px">Can't click the button? Copy this link:<br/>
    <a href="${downloadUrl}" style="color:#f5c842;word-break:break-all">${downloadUrl}</a></p>
  `;

  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      order.customer.email,
    subject: `✅ Your ${order.product.name} is ready to download!`,
    html:    baseTemplate(content)
  });

  console.log(`📧 Order confirmation sent to ${order.customer.email}`);
};

// =========================================
// PASSWORD RESET EMAIL
// =========================================
exports.sendPasswordResetEmail = async (email, name, resetUrl) => {
  const content = `
    <h1>Reset your password</h1>
    <p>Hi <span class="highlight">${name.split(' ')[0]}</span>, you requested a password reset. Click the button below to set a new password.</p>
    <div style="text-align:center">
      <a href="${resetUrl}" class="btn">Reset Password →</a>
    </div>
    <p style="font-size:13px;text-align:center">This link expires in 10 minutes.</p>
    <div class="divider"></div>
    <p style="font-size:13px">If you didn't request this, ignore this email. Your password won't change.</p>
  `;
  await transporter.sendMail({
    from:    process.env.EMAIL_FROM,
    to:      email,
    subject: '🔒 Reset your StudyKit password',
    html:    baseTemplate(content)
  });
};

// =========================================
// TEST EMAIL CONNECTION
// =========================================
exports.testConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ Email service connected');
  } catch(e) {
    console.warn('⚠️ Email service not connected:', e.message);
  }
};