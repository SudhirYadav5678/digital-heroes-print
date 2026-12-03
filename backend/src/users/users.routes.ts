import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware.js";
import * as usersController from "./users.controller.js";

export const usersRouter = Router();

usersRouter.use(requireRole("ADMIN"));

usersRouter.get("/users", usersController.getUsers);
usersRouter.patch("/users/:id", usersController.patchUser);
usersRouter.get("/auth-events", usersController.getAuthEvents);