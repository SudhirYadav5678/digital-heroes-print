import { Router } from "express";
import { requireRole } from "../middleware/auth.middleware";
import * as usersController from "./users.controller";

export const usersRouter = Router();

usersRouter.use(requireRole("ADMIN"));

usersRouter.get("/users", usersController.getUsers);
usersRouter.patch("/users/:id", usersController.patchUser);
usersRouter.get("/auth-events", usersController.getAuthEvents);