
import { Router } from "express";
import type { RequestHandler } from "express";
import {
  registerSchema,
  loginSchema,
} from "../schemas/auth.schema.js";
import {
  register,
  login,
  logout,
  me,
} from "../controllers/auth.controller.js";

const router = Router();

// ตรวจสอบข้อมูลสมัครสมาชิก
const validateRegister: RequestHandler = (req, res, next) => {
  const result = registerSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      message: "ข้อมูลสมัครสมาชิกไม่ถูกต้อง",
      errors: result.error.flatten().fieldErrors,
    });
    return;
  }

  req.body = result.data;
  next();
};

// ตรวจสอบข้อมูลเข้าสู่ระบบ
const validateLogin: RequestHandler = (req, res, next) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    res.status(400).json({
      message: "ข้อมูลเข้าสู่ระบบไม่ถูกต้อง",
      errors: result.error.flatten().fieldErrors,
    });
    return;
  }

  req.body = result.data;
  next();
};

// สมัครสมาชิก
router.post("/register", validateRegister, register);

// เข้าสู่ระบบ
router.post("/login", validateLogin, login);

// ออกจากระบบ
router.post("/logout", logout);

// ตรวจสอบผู้ใช้ที่เข้าสู่ระบบ
router.get("/me", me);

export default router;
