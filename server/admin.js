import bcrypt from "bcrypt";
import { pool } from "./db.js";
import { logAction } from "./log.js";

export async function createUser(req, res) {
  const { username, password, role } = req.body || {};

  if (!username || !password || !role) {
    return res.status(400).json({ error: "missing_fields" });
  }

  if (!["admin", "leader", "member"].includes(role)) {
    return res.status(400).json({ error: "invalid_role" });
  }

  // leader darf keinen admin erstellen
  if (req.session.role === "leader" && role === "admin") {
    return res.status(403).json({ error: "forbidden" });
  }

  if (String(password).length < 10) {
    return res.status(400).json({ error: "password_too_short" });
  }

  const password_hash = await bcrypt.hash(password, 12);

  try {
    const { rows } = await pool.query(
      "INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role, is_active",
      [username, password_hash, role]
    );

    // AUDIT LOG: user created
    await logAction({
      userId: req.session.userId,
      action: "user_create",
      targetUserId: rows[0].id
    });

    return res.status(201).json({ ok: true, user: rows[0] });
  } catch (e) {
    if (String(e?.message || "").includes("duplicate key")) {
      return res.status(409).json({ error: "username_taken" });
    }
    throw e;
  }
}

export async function listUsers(req, res) {
  const { rows } = await pool.query(
    "SELECT id, username, role, is_active, created_at FROM users ORDER BY id ASC"
  );
  res.json({ users: rows });
}

export async function updateUser(req, res) {
  const id = Number(req.params.id);
  const { password, role, is_active } = req.body || {};

  if (!id) return res.status(400).json({ error: "invalid_id" });

  // leader darf keine admin user ändern
  if (req.session.role === "leader") {
    const { rows } = await pool.query("SELECT role FROM users WHERE id = $1", [id]);
    const target = rows[0];
    if (!target) return res.status(404).json({ error: "not_found" });
    if (target.role === "admin") return res.status(403).json({ error: "forbidden" });
    if (role === "admin") return res.status(403).json({ error: "forbidden" });
  }

  const updates = [];
  const values = [];
  let idx = 1;

  if (role !== undefined) {
    if (!["admin", "leader", "member"].includes(role)) {
      return res.status(400).json({ error: "invalid_role" });
    }
    updates.push(`role = $${idx++}`);
    values.push(role);
  }

  if (is_active !== undefined) {
    updates.push(`is_active = $${idx++}`);
    values.push(Boolean(is_active));
  }

  if (password !== undefined) {
    if (String(password).length < 10) {
      return res.status(400).json({ error: "password_too_short" });
    }
    const hash = await bcrypt.hash(password, 12);
    updates.push(`password_hash = $${idx++}`);
    values.push(hash);
  }

  if (updates.length === 0) {
    return res.status(400).json({ error: "no_changes" });
  }

  // Admin darf sich nicht selbst deaktivieren
  if (Number(req.session.userId) === id && is_active === false) {
    return res.status(400).json({ error: "cannot_deactivate_self" });
  }

  values.push(id);

  const q = `
    UPDATE users
    SET ${updates.join(", ")}
    WHERE id = $${idx}
    RETURNING id, username, role, is_active
  `;

  const { rows } = await pool.query(q, values);
  if (!rows[0]) return res.status(404).json({ error: "not_found" });

  // AUDIT LOG: role change
  if (role !== undefined) {
    await logAction({
      userId: req.session.userId,
      action: "user_role_change",
      targetUserId: id
    });
  }

  // AUDIT LOG: activate or deactivate
  if (is_active !== undefined) {
    await logAction({
      userId: req.session.userId,
      action: is_active ? "user_activate" : "user_deactivate",
      targetUserId: id
    });
  }

  // AUDIT LOG: password reset
  if (password !== undefined) {
    await logAction({
      userId: req.session.userId,
      action: "user_password_reset",
      targetUserId: id
    });
  }

  res.json({ ok: true, user: rows[0] });
}
