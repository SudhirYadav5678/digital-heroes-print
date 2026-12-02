import { asyncHandler } from "../middleware/async-handler";
import * as service from "./orders.service";
import { orderDto } from "./orders.mapper";

export const listOrders = asyncHandler(async (req, res) => {
  res.json({ orders: await service.listOrders(req.user!) });
});

export const createOrder = asyncHandler(async (req, res) => {
  res
    .status(201)
    .json({ order: orderDto(await service.createOrder(req.user!, req.body)) });
});

export const getOrder = asyncHandler(async (req, res) => {
  res.json({ order: await service.getOrder(String(req.params.id), req.user!) });
});

export const reorder = asyncHandler(async (req, res) => {
  res.status(201).json({
    order: orderDto(await service.reorder(String(req.params.id), req.user!)),
  });
});
