CREATE TABLE slots (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  capacity INT NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE slot_members (
  id SERIAL PRIMARY KEY,
  slot_id INT NOT NULL REFERENCES slots(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TIMESTAMP NOT NULL DEFAULT NOW(),
  left_at TIMESTAMP NULL
);

CREATE INDEX idx_slot_members_active ON slot_members(slot_id) WHERE left_at IS NULL;
CREATE INDEX idx_slot_members_user_active ON slot_members(user_id) WHERE left_at IS NULL;
