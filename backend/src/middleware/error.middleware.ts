
import type { Request, Response, NextFunction } from "express";
import { Prisma } from "../generated/prisma/client.js";
import { AuthError } from "../services/auth.service.js";

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  console.error(error);

  if (res.headersSent) {
    return;
  }

  if (error instanceof AuthError) {
    res.status(error.statusCode).json({
      message: error.message,
    });
    return;
  }

  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    res.status(409).json({
      message: "ไม่ผ่านจ้า ถูกใช้งานแล้ว",
    });
    return;
  }

  res.status(500).json({
    message: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์",
  });
}
