// ============================================================
//  WanderHub — Email Utility (Nodemailer)
//  File    : utils/sendEmail.js
//  Purpose : Single transport + branded HTML templates for every
//            transactional email (OTP, welcome, booking emails).
//
//  Env     : EMAIL_USER  — Gmail address
//            EMAIL_PASS  — Gmail App Password (not account password)
//
//  Dev note: If EMAIL_USER/EMAIL_PASS are missing, emails are
//            printed to the server console instead of failing,
//            so the app remains fully testable without SMTP.
// ============================================================

import nodemailer from "nodemailer";

// ── Transport (lazy singleton) ────────────────────────────────
let transporter = null;

const getTransporter = () => {
    if (transporter) return transporter;
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) return null;

    transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });
    return transporter;
};

// ── Branded HTML shell ────────────────────────────────────────
// Rose accent matches the frontend brand (#FF385C).
const wrapHtml = (title, bodyHtml) => `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width" /></head>
<body style="margin:0;padding:0;background:#f7f7f7;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7f7;padding:32px 0;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.06);">
        <!-- Header -->
        <tr>
          <td style="background:#FF385C;padding:24px 40px;">
            <span style="font-size:22px;font-weight:800;color:#ffffff;letter-spacing:-0.5px;">
              Wander<span style="opacity:0.85;">Hub</span>
            </span>
          </td>
        </tr>
        <!-- Body -->
        <tr>
          <td style="padding:36px 40px;">
            <h1 style="margin:0 0 16px;font-size:20px;color:#222222;">${title}</h1>
            ${bodyHtml}
          </td>
        </tr>
        <!-- Footer -->
        <tr>
          <td style="padding:20px 40px;background:#fafafa;border-top:1px solid #eeeeee;">
            <p style="margin:0;font-size:12px;color:#999999;line-height:1.6;">
              You're receiving this email because of activity on your WanderHub account.<br/>
              © ${new Date().getFullYear()} WanderHub · Explore the world, your way.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// ── Core sender ───────────────────────────────────────────────
/**
 * sendEmail({ to, subject, title, html, text })
 * Falls back to console logging when SMTP is not configured or
 * sending fails — never throws into the request cycle.
 * @returns {Promise<boolean>} true if handed to SMTP successfully
 */
export const sendEmail = async ({ to, subject, title, html, text = "" }) => {
    const tx = getTransporter();
    const fullHtml = wrapHtml(title || subject, html);

    if (!tx) {
        console.log("\n📧  [DEV EMAIL — SMTP not configured]");
        console.log(`    To      : ${to}`);
        console.log(`    Subject : ${subject}`);
        console.log(`    Text    : ${text}\n`);
        return true;
    }

    try {
        await tx.sendMail({
            from: `"WanderHub" <${process.env.EMAIL_USER}>`,
            to,
            subject,
            text,
            html: fullHtml,
        });
        console.log(`📧  Email sent → ${to} (${subject})`);
        return true;
    } catch (err) {
        // Log-and-continue: a mail outage must never break bookings/auth
        console.error(`📧  Email FAILED → ${to}: ${err.message}`);
        console.log(`    [Fallback] Subject: ${subject} | Text: ${text}`);
        return false;
    }
};

// ============================================================
//  Template senders
// ============================================================

// ── 1. OTP Verification ───────────────────────────────────────
export const sendOtpEmail = (to, name, otp) =>
    sendEmail({
        to,
        subject: `${otp} is your WanderHub verification code`,
        title: "Verify your email address",
        text: `Hi ${name}, your WanderHub verification code is ${otp}. It expires in 10 minutes.`,
        html: `
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 24px;">
        Hi <strong>${name}</strong>, welcome aboard! Enter the code below to verify
        your email address. The code expires in <strong>10 minutes</strong>.
      </p>
      <div style="text-align:center;margin:0 0 24px;">
        <span style="display:inline-block;background:#fff1f2;border:2px dashed #FF385C;border-radius:12px;
                     padding:16px 32px;font-size:32px;font-weight:800;letter-spacing:12px;color:#FF385C;">
          ${otp}
        </span>
      </div>
      <p style="font-size:13px;color:#888;line-height:1.6;margin:0;">
        Didn't create a WanderHub account? You can safely ignore this email.
      </p>`,
    });

// ── 2. Welcome (after successful verification) ────────────────
export const sendWelcomeEmail = (to, name) =>
    sendEmail({
        to,
        subject: "Welcome to WanderHub ✈️",
        title: `Welcome, ${name}!`,
        text: `Hi ${name}, your WanderHub account is verified. Start exploring destinations and book your dream trip!`,
        html: `
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 20px;">
        Your email is verified and your account is ready. Here's what you can do next:
      </p>
      <ul style="font-size:14px;color:#555;line-height:2;margin:0 0 24px;padding-left:20px;">
        <li>🌍 Browse hand-picked <strong>destinations</strong> across the globe</li>
        <li>🧳 Compare <strong>tour packages</strong> with hotels included</li>
        <li>❤️ Save favourites to your <strong>wishlist</strong></li>
        <li>📅 Book trips and track them in your <strong>dashboard</strong></li>
      </ul>
      <div style="text-align:center;">
        <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/packages"
           style="display:inline-block;background:#FF385C;color:#fff;text-decoration:none;
                  padding:13px 32px;border-radius:10px;font-weight:700;font-size:14px;">
          Explore Packages
        </a>
      </div>`,
    });

// ── 3. Booking Confirmation ───────────────────────────────────
export const sendBookingConfirmationEmail = (to, name, booking) => {
    const fmt = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
    const dateStr = new Date(booking.travelDate).toLocaleDateString("en-IN", {
        weekday: "short", day: "numeric", month: "long", year: "numeric",
    });

    const row = (label, value) => `
      <tr>
        <td style="padding:8px 0;font-size:13px;color:#888;">${label}</td>
        <td style="padding:8px 0;font-size:13px;color:#222;font-weight:600;text-align:right;">${value}</td>
      </tr>`;

    return sendEmail({
        to,
        subject: `Booking Confirmed — ${booking.bookingRef} 🎉`,
        title: "Your trip is booked!",
        text: `Hi ${name}, your booking ${booking.bookingRef} for "${booking.packageTitle}" on ${dateStr} is confirmed. Total: ${fmt(booking.totalPrice)}.`,
        html: `
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 24px;">
        Hi <strong>${name}</strong>, pack your bags — your booking is confirmed!
        Keep this reference handy: <strong style="color:#FF385C;">${booking.bookingRef}</strong>
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
             style="background:#fafafa;border:1px solid #eee;border-radius:12px;padding:8px 20px;margin:0 0 24px;">
        ${row("Package", booking.packageTitle)}
        ${booking.hotelName ? row("Hotel", booking.hotelName) : ""}
        ${row("Travel Date", dateStr)}
        ${row("Travellers", `${booking.adults} adult${booking.adults > 1 ? "s" : ""}${booking.children ? ` · ${booking.children} child${booking.children > 1 ? "ren" : ""}` : ""}`)}
        <tr><td colspan="2" style="border-top:1px solid #e5e5e5;padding-top:10px;"></td></tr>
        ${row("Total Paid", `<span style="color:#FF385C;font-size:16px;">${fmt(booking.totalPrice)}</span>`)}
      </table>
      <p style="font-size:13px;color:#888;line-height:1.6;margin:0;">
        View or manage this booking anytime from your
        <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/dashboard?tab=bookings"
           style="color:#FF385C;font-weight:600;">dashboard</a>.
      </p>`,
    });
};

// ── 4. Booking Cancellation ───────────────────────────────────
export const sendBookingCancellationEmail = (to, name, booking) =>
    sendEmail({
        to,
        subject: `Booking Cancelled — ${booking.bookingRef}`,
        title: "Booking cancelled",
        text: `Hi ${name}, your booking ${booking.bookingRef} for "${booking.packageTitle}" has been cancelled.`,
        html: `
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 20px;">
        Hi <strong>${name}</strong>, your booking
        <strong>${booking.bookingRef}</strong> for
        <strong>"${booking.packageTitle}"</strong> has been cancelled.
      </p>
      <p style="font-size:14px;color:#555;line-height:1.7;margin:0 0 24px;">
        If this was a mistake or you'd like to rebook, we'd love to have you back.
      </p>
      <div style="text-align:center;">
        <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/packages"
           style="display:inline-block;background:#FF385C;color:#fff;text-decoration:none;
                  padding:13px 32px;border-radius:10px;font-weight:700;font-size:14px;">
          Browse Packages
        </a>
      </div>`,
    });

export default sendEmail;
