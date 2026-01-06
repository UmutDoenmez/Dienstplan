import { pool } from "./db.js";
import { logAction } from "./log.js";

export async function listSlots(req, res) {
  const { rows } = await pool.query(`
    SELECT
      s.id,
      s.name,
      s.capacity,
      s.sort_order,
      COALESCE(
        json_agg(
          json_build_object(
            'user_id', u.id,
            'username', u.username
          )
        ) FILTER (WHERE sm.left_at IS NULL AND u.id IS NOT NULL),
        '[]'
      ) AS members
    FROM slots s
    LEFT JOIN slot_members sm ON sm.slot_id = s.id AND sm.left_at IS NULL
    LEFT JOIN users u ON u.id = sm.user_id
    GROUP BY s.id
    ORDER BY s.sort_order ASC
  `);

  res.json({ slots: rows });
}

export async function joinSlot(req, res) {
  const slotId = Number(req.params.id);
  const userId = req.session.userId;

  if (!slotId) {
    return res.status(400).json({ error: "invalid_slot" });
  }

  const { rows: slotRows } = await pool.query(
    "SELECT capacity FROM slots WHERE id = $1",
    [slotId]
  );

  const slot = slotRows[0];
  if (!slot) {
    return res.status(404).json({ error: "not_found" });
  }

  const { rowCount: count } = await pool.query(
    "SELECT 1 FROM slot_members WHERE slot_id = $1 AND left_at IS NULL",
    [slotId]
  );

  if (count >= slot.capacity) {
    return res.status(409).json({ error: "slot_full" });
  }

  const { rowCount: already } = await pool.query(
    "SELECT 1 FROM slot_members WHERE slot_id = $1 AND user_id = $2 AND left_at IS NULL",
    [slotId, userId]
  );

  if (already) {
    return res.status(409).json({ error: "already_joined" });
  }

  await pool.query(
    "INSERT INTO slot_members (slot_id, user_id) VALUES ($1, $2)",
    [slotId, userId]
  );

  // AUDIT LOG: slot join
  await logAction({
    userId,
    action: "slot_join",
    slotId
  });

  res.json({ ok: true });
}

export async function leaveSlot(req, res) {
  const slotId = Number(req.params.id);
  const userId = req.session.userId;

  if (!slotId) {
    return res.status(400).json({ error: "invalid_slot" });
  }

  const { rowCount } = await pool.query(
    "UPDATE slot_members SET left_at = NOW() WHERE slot_id = $1 AND user_id = $2 AND left_at IS NULL",
    [slotId, userId]
  );

  if (!rowCount) {
    return res.status(404).json({ error: "not_in_slot" });
  }

  // AUDIT LOG: slot leave
  await logAction({
    userId,
    action: "slot_leave",
    slotId
  });

  res.json({ ok: true });
}
