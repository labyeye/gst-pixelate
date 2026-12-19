const nodemailer = require("nodemailer");

function createTransport() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const FROM = `"${process.env.FROM_NAME || "NestGST"}" <${process.env.FROM_EMAIL || process.env.SMTP_USER}>`;

async function sendMail(to, subject, html) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`[EMAIL SKIP – no SMTP config] To: ${to} | Subject: ${subject}`);
    return;
  }
  const transport = createTransport();
  await transport.sendMail({ from: FROM, to, subject, html });
}

exports.sendWelcomeEmail = async (to, ownerName, companyName, gstType = "NON_GST") => {
  const loginUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const html = `
    <div style="font-family:'DM Sans',Arial,sans-serif;max-width:520px;margin:0 auto;border:2px solid #000;box-shadow:4px 4px 0 #0a0a0a;padding:28px;background:#fff">
      <h2 style="color:#024BAB;margin-top:0">Welcome to NestGST, ${ownerName}!</h2>
      <p>Your workspace <strong>${companyName}</strong> is now live in <strong>${gstType.replace(/_/g, " ")}</strong> mode with a <strong>14-day free trial</strong>.</p>
      <div style="background:#EFF5FF;border:2px solid #000;padding:14px;margin:18px 0;font-size:13px">
        <div style="margin-bottom:6px"><strong>What you can do right away:</strong></div>
        <div>• Create 1-tap Fast POS bills &amp; 80mm thermal receipts</div>
        <div>• Track customer Khata (udhaar) &amp; daily Cash/UPI shift close</div>
        <div>• Manage Stock, Recipes (BOM), Purchase Orders &amp; Expenses</div>
        <div>• Switch between Non-GST, Composition &amp; Regular GST anytime</div>
      </div>
      <a href="${loginUrl}/pos" style="display:inline-block;background:#024BAB;color:#fff;padding:12px 22px;text-decoration:none;border:2px solid #000;font-size:14px">
        Open NestGST Dashboard →
      </a>
      <hr style="border:1px solid #eee;margin:24px 0"/>
      <p style="color:#666;font-size:12px;margin:0">NestGST by Pixelate Nest · Kalahanu Tech Studios LLP</p>
    </div>`;
  await sendMail(to, `Welcome to NestGST — ${companyName} is ready!`, html);
};

exports.sendOTPEmail = async (to, otp, companyName) => {
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;border:2px solid #000;padding:32px">
      <h2 style="color:#024BAB;margin-top:0">Verify your NestGST account</h2>
      <p>Hi <strong>${companyName}</strong>,</p>
      <p>Your email verification code is:</p>
      <div style="background:#EFF5FF;border:2px solid #024BAB;padding:20px;text-align:center;margin:24px 0">
        <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#024BAB">${otp}</span>
      </div>
      <p style="color:#666;font-size:13px">This code expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
      <hr style="border:1px solid #eee;margin:24px 0"/>
      <p style="color:#999;font-size:12px">NestGST – GST Billing & Inventory ERP</p>
    </div>`;
  await sendMail(to, "Your NestGST verification code", html);
};

exports.sendInviteEmail = async (to, inviteeName, companyName, tempPassword, role) => {
  const loginUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;border:2px solid #000;padding:32px">
      <h2 style="color:#024BAB;margin-top:0">You're invited to NestGST</h2>
      <p>Hi <strong>${inviteeName}</strong>,</p>
      <p><strong>${companyName}</strong> has invited you to join their NestGST workspace as <strong>${role.replace(/_/g, " ")}</strong>.</p>
      <p>Your temporary login credentials:</p>
      <div style="background:#EFF5FF;border:2px solid #024BAB;padding:16px;margin:20px 0">
        <p style="margin:4px 0"><strong>Email:</strong> ${to}</p>
        <p style="margin:4px 0"><strong>Password:</strong> <code style="background:#fff;border:1px solid #ccc;padding:2px 6px">${tempPassword}</code></p>
      </div>
      <a href="${loginUrl}/login" style="display:inline-block;background:#024BAB;color:#fff;padding:12px 24px;text-decoration:none;font-weight:700;border:2px solid #000">
        Login to NestGST
      </a>
      <p style="color:#e55;font-size:13px;margin-top:20px">Please change your password after first login.</p>
      <hr style="border:1px solid #eee;margin:24px 0"/>
      <p style="color:#999;font-size:12px">NestGST – GST Billing & Inventory ERP</p>
    </div>`;
  await sendMail(to, `You've been invited to ${companyName} on NestGST`, html);
};

exports.sendPasswordResetEmail = async (to, otp) => {
  const html = `
    <div style="font-family:sans-serif;max-width:480px;margin:0 auto;border:2px solid #000;padding:32px">
      <h2 style="color:#FA731C;margin-top:0">Password Reset Request</h2>
      <p>Your password reset OTP is:</p>
      <div style="background:#FFF7F0;border:2px solid #FA731C;padding:20px;text-align:center;margin:24px 0">
        <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#FA731C">${otp}</span>
      </div>
      <p style="color:#666;font-size:13px">Expires in <strong>10 minutes</strong>. If you didn't request this, ignore this email.</p>
    </div>`;
  await sendMail(to, "NestGST – Password Reset OTP", html);
};
