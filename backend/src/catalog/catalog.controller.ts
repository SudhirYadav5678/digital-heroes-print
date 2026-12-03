import { asyncHandler } from "../middleware/async-handler.js";
import type { NextFunction, Request, Response } from "express";
import * as catalogService from "./catalog.service.js";

//getcatalogs
export async function getCatalog(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const division = req.query.division
      ? String(req.query.division)
      : undefined;
    const result = await catalogService.getCatalog(division);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function getDivisions(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const divisions = await catalogService.getDivisions();
    return res.json({ divisions });
  } catch (err) {
    return next(err);
  }
}

export async function getProduct(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const product = await catalogService.getProductByIdOrSlug(
      String(req.params.slug),
    );
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
}

export async function createProduct(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const product = await catalogService.createParameterProduct(req.body);
    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }
}

export async function patchProduct(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const product = await catalogService.updateParameterProduct(
      String(req.params.id),
      req.body,
    );
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
}

export const getAdminProducts = asyncHandler(async (_req, res) => {
  res.json({ products: await catalogService.getAdminProducts() });
});
export const createDivision = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json({ division: await catalogService.createDivision(req.body) });
});
