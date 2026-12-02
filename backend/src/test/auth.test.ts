import { describe, expect, it } from "vitest";
import {
    generateOtp,
    hashOtp,
    verifyOtpHash,
} from "../auth/otp.utils";

describe("email OTP utilities", () => {
    it("generates a six-digit code", () => {
        expect(generateOtp()).toMatch(/^\d{6}$/);
    });

    it("verifies only the matching code against its hash", () => {
        const code = "123456";
        const hash = hashOtp(code);

        expect(hash).not.toContain(code);
        expect(verifyOtpHash(code, hash)).toBe(true);
        expect(verifyOtpHash("654321", hash)).toBe(false);
    });
});