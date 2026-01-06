import bcrypt from "bcrypt";
import { pool } from "./db.js";

export async function login(req, res) {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: "missing_credentials" });
  }

  const { rows } = await pool.query(
    "SELECT id, username, password_hash, role, is_active FROM users WHERE username = $1",
    [username]
  );

  const user = rows[0];
  if (!user || !user.is_active) {
    return res.status(401).json({ error: "invalid_login" });
  }

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ error: "invalid_login" });
  }

  res.cookie(
    "session",
    JSON.stringify({ userId: user.id, role: user.role }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: false
    }
  );

  return res.json({ ok: true, user: { id: user.id, username: user.username, role: user.role } });
}

export function logout(req, res) {
  res.clearCookie("session");
  res.json({ ok: true });
}

export function me(req, res) {
  const raw = req.cookies?.session;
  if (!raw) return res.json({ user: null });

  try {
    const s = JSON.parse(raw);
    return res.json({ user: s });
  } catch {
    return res.json({ user: null });
  }
}
