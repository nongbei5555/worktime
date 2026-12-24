
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma.js";
import {
  AuthError,
  registerUser,
  loginUser,
} from "../services/auth.service.js";

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

// สมัครสมาชิก
export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const user = await registerUser(req.body);

    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

// เข้าสู่ระบบ
export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const user = await loginUser(req.body);

    // สร้าง Session ใหม่เพื่อป้องกัน Session Fixation
    await regenerateSession(req);
    req.session.userId = user.id;
    await saveSession(req);

    res.json({ user });
  } catch (error) {
    next(error);
  }
}

// ออกจากระบบ
export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  req.session.destroy((error) => {
    if (error) {
      next(error);
      return;
    }

    res.clearCookie("connect.sid", {
      path: "/",
    });

    res.json({
      message: "ออกจากระบบสำเร็จ",
    });
  });
}

// ตรวจสอบสถานะ Login
export async function me(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.session.userId) {
      res.status(401).json({
        message: "กรุณาเข้าสู่ระบบ",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: {
        id: req.session.userId,
      },
      select: {
        id: true,
        email: true,
        phone: true,
        name: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    if (!user) {
      req.session.destroy(() => {});
      res.status(401).json({
        message: "ไม่พบบัญชีผู้ใช้",
      });
      return;
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
}
