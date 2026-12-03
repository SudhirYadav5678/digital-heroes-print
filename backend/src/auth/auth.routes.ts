import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth.middleware.js";
import * as authController from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", authController.register);
authRouter.post("/register/verify-otp", authController.verifyRegistrationOtp);
authRouter.post("/login", authController.login);
authRouter.post("/login/verify-otp", authController.verifyLoginOtp);
authRouter.post("/otp/resend", authController.resendOtp);
authRouter.post("/logout", authController.logout);
authRouter.get("/me", optionalAuth, authController.me);
authRouter.patch("/me", requireAuth, authController.updateMe);