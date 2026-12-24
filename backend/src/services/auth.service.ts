
import argon2 from "argon2";
import { prisma } from "../config/prisma.js";
import type { RegisterInput, LoginInput } from "../schemas/auth.schema.js";

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}

// สมัครสมาชิก
export async function registerUser(data: RegisterInput) {
  const email = data.email?.trim().toLowerCase() || null;
  const phone = data.phone?.trim() || null;

  if (!email && !phone) {
    throw new AuthError("กรุณากรอกอีเมลหรือเบอร์โทรศัพท์", 400);
  }

  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        ...(email ? [{ email }] : []),
        ...(phone ? [{ phone }] : []),
      ],
    },
  });

  if (existingUser) {
    throw new AuthError("อีเมลหรือเบอร์โทรศัพท์นี้ถูกใช้งานแล้ว", 409);
  }

  const passwordHash = await argon2.hash(data.password, {
    type: argon2.argon2id,
  });

  const user = await prisma.user.create({
    data: {
      email,
      phone,
      passwordHash,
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

  return user;
}

// เข้าสู่ระบบ
export async function loginUser(data: LoginInput) {
  const identifier = data.identifier.trim();
  const isEmail = identifier.includes("@");

  const user = await prisma.user.findFirst({
    where: isEmail
      ? { email: identifier.toLowerCase() }
      : { phone: identifier },
  });

  if (!user || !user.passwordHash) {
    throw new AuthError("อีเมล เบอร์โทรศัพท์ หรือรหัสผ่านไม่ถูกต้อง", 401);
  }

  const passwordValid = await argon2.verify(
    user.passwordHash,
    data.password,
  );

  if (!passwordValid) {
    throw new AuthError("อีเมล เบอร์โทรศัพท์ หรือรหัสผ่านไม่ถูกต้อง", 401);
  }

  return {
    id: user.id,
    email: user.email,
    phone: user.phone,
    name: user.name,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  };
}
