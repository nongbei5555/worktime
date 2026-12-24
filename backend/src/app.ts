
import express from "express";
import cors from "cors";
import { sessionMiddleware } from "./config/session.js";
import authRoutes from "./routes/auth.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

app.use(express.json());

app.use(sessionMiddleware);

// ตรวจสอบสถานะ Backend
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "WorkTime API is running",
  });
});

// ระบบบัญชีผู้ใช้
app.use("/api/auth", authRoutes);
app.use(errorHandler);

export default app;
