import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import "dotenv/config";

import { pool } from "./db.js";
import { login, logout, me } from "./auth.js";
import { requireAuth, requireRole } from "./middleware.js";
import { createUser, listUsers, updateUser } from "./admin.js";
import { listSlots, joinSlot, leaveSlot } from "./slots.js";
import { listLogs } from "./logs.js";



const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
  })
);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.get("/db-test", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true });
});

/* auth */
app.post("/auth/login", login);
app.post("/auth/logout", logout);
app.get("/auth/me", me);

/* protected */
app.get("/protected", requireAuth, (req, res) => {
  res.json({ ok: true, session: req.session });
});

app.get("/admin-only", requireAuth, requireRole(["admin"]), (req, res) => {
  res.json({ ok: true });
});

/* admin users */
app.post("/admin/users", requireAuth, requireRole(["admin", "leader"]), createUser);
app.get("/admin/users", requireAuth, requireRole(["admin", "leader"]), listUsers);
app.patch("/admin/users/:id", requireAuth, requireRole(["admin", "leader"]), updateUser);

/* slots */
app.get("/slots", requireAuth, listSlots);
app.post("/slots/:id/join", requireAuth, joinSlot);
app.post("/slots/:id/leave", requireAuth, leaveSlot);

/* logs */
app.get("/logs", requireAuth, listLogs);


const port = Number(process.env.PORT || 3001);
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
