import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AppError } from "../middleware/error.middleware.js";

export async function sendEmailOtp(email: string, otp: string) {
    if (
        !env.SMTP_HOST ||
        !env.SMTP_USER ||
        !env.SMTP_PASSWORD ||
        !env.SMTP_FROM
    ) {
        throw new AppError("Email verification is not configured.", 503);
    }

    const transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: {
            user: env.SMTP_USER,
            pass: env.SMTP_PASSWORD,
        },
    });

    try {
        await transporter.sendMail({
            from: env.SMTP_FROM,
            to: email,
            subject: "Your Digital Heroes verification code",
            text: `Your verification code is ${otp}. It expires in 10 minutes.`,
            html: `<p>Your Digital Heroes verification code is:</p><p style="font-size:24px;font-weight:bold;letter-spacing:4px">${otp}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`,
        });
    } catch (error) {
        console.error("[Email OTP] Delivery failed", error);
        throw new AppError("Unable to send verification email.", 503);
    }
}
