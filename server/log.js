import { pool } from "./db.js";

export async function logAction({ userId, action, targetUserId = null, slotId = null }) {
  await pool.query(
    "INSERT INTO audit_log (user_id, action, target_user_id, slot_id) VALUES ($1, $2, $3, $4)",
    [userId ?? null, action, targetUserId, slotId]
  );
}
