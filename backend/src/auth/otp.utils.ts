import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

export const OTP_EXPIRY_MS = 10 * 60 * 1000;
export const OTP_RESEND_INTERVAL_MS = 60 * 1000;
export const OTP_SEND_WINDOW_MS = 60 * 60 * 1000;
export const OTP_MAX_SENDS_PER_WINDOW = 5;
export const OTP_MAX_ATTEMPTS = 5;

export function generateOtp() {
    return String(randomInt(100_000, 1_000_000));
}

export function hashOtp(otp: string) {
    return createHmac("sha256", env.JWT_SECRET).update(otp).digest("hex");
}

export function verifyOtpHash(otp: string, expectedHash: string) {
    const actual = Buffer.from(hashOtp(otp), "hex");
    const expected = Buffer.from(expectedHash, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
}
