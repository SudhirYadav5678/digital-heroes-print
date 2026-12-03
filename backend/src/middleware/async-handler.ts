import type { RequestHandler, Response } from "express";
import type { AuthenticatedRequest } from "./auth.middleware.js";

type Controller = (
  req: AuthenticatedRequest,
  res: Response,
) => unknown | Promise<unknown>;

export function asyncHandler(controller: Controller): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(controller(req as AuthenticatedRequest, res)).catch(next);
  };
}
