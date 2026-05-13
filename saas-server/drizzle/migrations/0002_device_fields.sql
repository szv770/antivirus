ALTER TABLE devices
  ADD COLUMN IF NOT EXISTS provisioning_link_code VARCHAR(100),
  ADD COLUMN IF NOT EXISTS provisioning_link_expires_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS previous_heartbeat_ip VARCHAR(45);
