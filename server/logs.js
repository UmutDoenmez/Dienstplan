import { pool } from "./db.js";

export async function listLogs(req, res) {
  const limit = Math.min(Number(req.query.limit || 20), 100);

  const { rows } = await pool.query(
    `
    SELECT
      al.id,
      al.action,
      al.created_at,
      u.username AS actor_username,
      tu.username AS target_username,
      s.name AS slot_name
    FROM audit_log al
    LEFT JOIN users u ON u.id = al.user_id
    LEFT JOIN users tu ON tu.id = al.target_user_id
    LEFT JOIN slots s ON s.id = al.slot_id
    ORDER BY al.created_at DESC
    LIMIT $1
    `,
    [limit]
  );

  res.json({ logs: rows });
}
