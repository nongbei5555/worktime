
import { z } from "zod";

export const registerSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email("รูปแบบอีเมลไม่ถูกต้อง")
      .optional()
      .or(z.literal("")),

    phone: z
      .string()
      .trim()
      .regex(/^[0-9]{9,10}$/, "เบอร์โทรศัพท์ต้องมี 9-10 หลัก")
      .optional()
      .or(z.literal("")),

    password: z
      .string()
      .min(8, "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร")
      .max(128, "รหัสผ่านยาวเกินไป"),
  })
  .refine(
    (data) => Boolean(data.email || data.phone),
    {
      message: "กรุณากรอกอีเมลหรือเบอร์โทรศัพท์",
      path: ["email"],
    },
  );

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "กรุณากรอกอีเมลหรือเบอร์โทรศัพท์"),
  password: z.string().min(1, "กรุณากรอกรหัสผ่าน"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
