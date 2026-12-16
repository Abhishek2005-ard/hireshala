import { escapeHtml } from "../../utils/html.util.js";

export const otpTemplate = (otp, expiryMinutes = 5) => ({
  subject: "Your HireShala OTP",
  html: `
    <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
      <h2 style="margin-bottom: 12px;">Verify your email</h2>
      <p>Use the OTP below to continue with HireShala.</p>
      <p style="font-size: 28px; font-weight: 700; letter-spacing: 4px; margin: 24px 0;">${escapeHtml(otp)}</p>
      <p>This OTP will expire in ${escapeHtml(expiryMinutes)} minutes. If you did not request it, you can safely ignore this email.</p>
    </div>
  `,
  text: `Your HireShala OTP is ${otp}. It will expire in ${expiryMinutes} minutes.`,
});

export default otpTemplate;
